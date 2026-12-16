import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { CHAVES, imagens, type Respostas } from "@/lib/briefing";
import { BUCKET, banco, erro, nomeDeArquivo } from "@/lib/clientes.server";

// Briefing aberto pelo link da cliente. A chave é o slug (final aleatório);
// devolve só o briefing dela, nada do portal.
const Slug = z.string().regex(/^[a-z0-9-]{12,60}$/);
const Texto = z.string().max(20_000);
const Dados = z
  .object({
    nome: z.string().max(160),
    empresa: z.string().max(160),
    whatsapp: z.string().max(40),
    email: z.string().max(160),
    instagram: z.string().max(160),
  })
  .partial();

const Acao = z.discriminatedUnion("action", [
  z.object({ action: z.literal("abrir"), slug: Slug }),
  z.object({
    action: z.literal("salvar"),
    slug: Slug,
    respostas: z.record(z.unknown()).default({}),
    dados: Dados.default({}),
  }),
  z.object({ action: z.literal("enviar"), slug: Slug }),
  z.object({
    action: z.literal("imagem_enviar"),
    slug: Slug,
    nome: z.string().min(1).max(200),
    mime: z.enum(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]),
    tamanho: z
      .number()
      .int()
      .positive()
      .max(15 * 1024 * 1024),
  }),
  z.object({ action: z.literal("imagem_excluir"), slug: Slug, caminho: z.string().max(300) }),
]);

const FORMATOS = {
  texto: Texto,
  lista: z.array(z.string().max(80)).max(80),
  eixos: z.record(z.string().max(20), z.number().int().min(1).max(5)),
  imagens: z.array(z.object({ caminho: z.string().max(300), nome: z.string().max(200) })).max(12),
};

/** Só entram chaves conhecidas, no formato certo, e imagens da própria pasta. */
function validar(entrada: Record<string, unknown>, pasta: string): Respostas | null {
  const saida: Respostas = {};
  for (const [k, v] of Object.entries(entrada)) {
    const tipo = Object.hasOwn(CHAVES, k) ? CHAVES[k] : null;
    if (!tipo) return null;
    const r = FORMATOS[tipo].safeParse(v);
    if (!r.success) return null;
    if (tipo === "imagens") {
      const ok = (r.data as { caminho: string }[]).every((i) => daPasta(i.caminho, pasta));
      if (!ok) return null;
    }
    saida[k] = r.data as Respostas[string];
  }
  return saida;
}

const daPasta = (caminho: string, pasta: string) =>
  caminho.startsWith(pasta) && !caminho.includes("..");

export const Route = createFileRoute("/api/public/briefing")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const lido = Acao.safeParse(await request.json().catch(() => null));
        if (!lido.success) return erro("Pedido inválido", 400);
        const p = lido.data;
        const db = banco();

        const { data: b, error } = await db
          .from("briefings")
          .select("id, cliente_id, dados, respostas, enviado_em")
          .eq("slug", p.slug)
          .maybeSingle();
        if (error) {
          console.error("[briefing]", error.message);
          return erro("Não foi possível abrir agora", 500);
        }
        if (!b) return erro("Link não encontrado", 404);
        const pasta = `briefing/${b.id}/`;

        if (p.action === "abrir") {
          const { data: c } = await db
            .from("clientes")
            .select("nome, empresa, whatsapp, email, instagram")
            .eq("id", b.cliente_id)
            .maybeSingle();
          // O que você cadastrou no portal já vem preenchido; o que ela mudar vale mais.
          const doCadastro = Object.fromEntries(Object.entries(c ?? {}).filter(([, v]) => v));
          return Response.json(
            {
              dados: { ...doCadastro, ...b.dados },
              respostas: b.respostas,
              enviado_em: b.enviado_em,
            },
            { headers: { "Cache-Control": "no-store" } },
          );
        }

        if (b.enviado_em) return erro("Este briefing já foi enviado", 409);

        switch (p.action) {
          case "salvar": {
            const respostas = validar(p.respostas, pasta);
            if (!respostas) return erro("Resposta em formato inválido", 400);
            const { data: ok, error: e } = await db.rpc("briefing_salvar", {
              p_slug: p.slug,
              p_respostas: respostas,
              p_dados: p.dados,
            });
            if (e) {
              console.error("[briefing] salvar", e.message);
              return erro("Não foi possível salvar", 500);
            }
            return ok ? Response.json({ ok: true }) : erro("Este briefing já foi enviado", 409);
          }

          case "enviar": {
            const enviado_em = new Date().toISOString();
            const { error: e } = await db
              .from("briefings")
              .update({ enviado_em })
              .eq("id", b.id)
              .is("enviado_em", null);
            if (e) {
              console.error("[briefing] enviar", e.message);
              return erro("Não foi possível enviar", 500);
            }
            // Os contatos que ela conferiu atualizam o cadastro.
            const contatos = Object.fromEntries(
              Object.entries(Dados.parse(b.dados ?? {})).filter(([, v]) => v?.trim()),
            );
            if (Object.keys(contatos).length) {
              const { error: e2 } = await db
                .from("clientes")
                .update(contatos)
                .eq("id", b.cliente_id);
              if (e2) console.error("[briefing] contatos", e2.message);
            }
            return Response.json({ enviado_em });
          }

          case "imagem_enviar": {
            const total = Object.keys(CHAVES)
              .filter((k) => CHAVES[k] === "imagens")
              .reduce((n, k) => n + imagens(b.respostas as Respostas, k).length, 0);
            if (total >= 36) return erro("Limite de imagens atingido", 400);
            const caminho = `${pasta}${nomeDeArquivo(p.nome)}`;
            const { data, error: e } = await db.storage.from(BUCKET).createSignedUploadUrl(caminho);
            if (e) {
              console.error("[briefing] imagem", e.message);
              return erro("Não foi possível enviar a imagem", 500);
            }
            return Response.json({ url: data.signedUrl, caminho });
          }

          case "imagem_excluir": {
            if (!daPasta(p.caminho, pasta)) return erro("Pedido inválido", 400);
            await db.storage.from(BUCKET).remove([p.caminho]);
            return Response.json({ ok: true });
          }
        }
      },
    },
  },
});
