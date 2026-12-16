import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { CHAVES, imagens, type Respostas } from "@/lib/briefing";
import {
  BUCKET,
  banco,
  cookieDeEntrada,
  cookieDeSaida,
  erro,
  logado,
  nomeDeArquivo,
  senhaCerta,
  senhaConfigurada,
  slugDoBriefing,
} from "@/lib/clientes.server";

// Portal de clientes (/clientes). Tudo aqui exige o cookie de sessão, menos o login.
const Opcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((v) => v || null);
const Campos = z.object({
  nome: z.string().trim().min(1).max(160),
  empresa: Opcional(160),
  whatsapp: Opcional(40),
  email: Opcional(160),
  instagram: Opcional(160),
  projeto: Opcional(200),
  valor: z.number().min(0).max(99_999_999).nullable(),
  prazo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  etapa: z.enum(["briefing", "andamento", "entregue"]),
  links: z
    .array(
      z.object({
        titulo: z.string().trim().min(1).max(120),
        url: z
          .string()
          .url()
          .max(2000)
          .regex(/^https?:\/\//i),
      }),
    )
    .max(60),
  anotacoes: Opcional(50_000),
});
const Id = z.string().uuid();

const Acao = z.discriminatedUnion("action", [
  z.object({ action: z.literal("sessao") }),
  z.object({ action: z.literal("entrar"), senha: z.string().max(200) }),
  z.object({ action: z.literal("sair") }),
  z.object({ action: z.literal("listar") }),
  z.object({ action: z.literal("criar"), campos: Campos.partial().required({ nome: true }) }),
  z.object({ action: z.literal("ver"), id: Id }),
  z.object({ action: z.literal("atualizar"), id: Id, campos: Campos.partial() }),
  z.object({ action: z.literal("excluir"), id: Id }),
  z.object({
    action: z.literal("arquivo_enviar"),
    id: Id,
    nome: z.string().min(1).max(200),
    tamanho: z
      .number()
      .int()
      .positive()
      .max(50 * 1024 * 1024),
  }),
  z.object({
    action: z.literal("arquivo_registrar"),
    id: Id,
    nome: z.string().min(1).max(200),
    caminho: z.string().max(300),
    tamanho: z.number().int().positive(),
    tipo: z.enum(["contrato", "comprovante", "outro"]),
  }),
  z.object({ action: z.literal("arquivo_abrir"), arquivo_id: Id }),
  z.object({ action: z.literal("arquivo_excluir"), arquivo_id: Id }),
  z.object({ action: z.literal("briefing_reabrir"), id: Id }),
]);

export const Route = createFileRoute("/api/public/clientes")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // JSON obrigatório: impede formulário de outro site de chamar a rota.
        if (!(request.headers.get("content-type") ?? "").startsWith("application/json")) {
          return erro("Pedido inválido", 400);
        }
        const lido = Acao.safeParse(await request.json().catch(() => null));
        if (!lido.success) return erro("Confira os campos preenchidos", 400);
        const p = lido.data;

        if (p.action === "entrar") {
          if (!senhaConfigurada()) return erro("PORTAL_SENHA", 503);
          if (!(await senhaCerta(p.senha))) {
            await new Promise((r) => setTimeout(r, 1000)); // freia tentativa em massa
            return erro("Senha incorreta", 401);
          }
          return Response.json(
            { ok: true },
            { headers: { "Set-Cookie": await cookieDeEntrada() } },
          );
        }
        if (p.action === "sair") {
          return Response.json({ ok: true }, { headers: { "Set-Cookie": cookieDeSaida() } });
        }
        if (!(await logado(request))) return erro("Entre de novo", 401);
        if (p.action === "sessao") return Response.json({ ok: true });

        const db = banco();
        const falhou = (e: { message: string }) => {
          console.error("[clientes]", p.action, e.message);
          return erro("Não deu certo agora. Tente de novo.", 500);
        };
        const ok = (corpo: unknown = { ok: true }) =>
          Response.json(corpo, { headers: { "Cache-Control": "no-store" } });

        switch (p.action) {
          case "listar": {
            const { data, error } = await db
              .from("clientes")
              .select("id, nome, empresa, projeto, prazo, etapa, criado_em, briefings(enviado_em)")
              .order("criado_em", { ascending: false });
            if (error) return falhou(error);
            return ok({
              clientes: (data ?? []).map(({ briefings, ...c }) => {
                // Relação 1:1: o PostgREST devolve objeto, mas o tipo diz lista.
                const b = (Array.isArray(briefings) ? briefings[0] : briefings) as
                  | { enviado_em: string | null }
                  | undefined;
                return { ...c, briefing_enviado_em: b?.enviado_em ?? null };
              }),
            });
          }

          case "criar": {
            const { data: c, error } = await db
              .from("clientes")
              .insert(p.campos)
              .select("id")
              .single();
            if (error) return falhou(error);
            const { error: e2 } = await db.from("briefings").insert({
              cliente_id: c.id,
              slug: slugDoBriefing(p.campos.empresa || p.campos.nome),
            });
            if (e2) {
              await db.from("clientes").delete().eq("id", c.id);
              return falhou(e2);
            }
            return ok({ id: c.id });
          }

          case "ver": {
            const [c, a, b] = await Promise.all([
              db.from("clientes").select("*").eq("id", p.id).maybeSingle(),
              db
                .from("cliente_arquivos")
                .select("id, tipo, nome, tamanho, criado_em")
                .eq("cliente_id", p.id)
                .order("criado_em", { ascending: false }),
              db
                .from("briefings")
                .select("slug, dados, respostas, enviado_em")
                .eq("cliente_id", p.id)
                .maybeSingle(),
            ]);
            const e = c.error ?? a.error ?? b.error;
            if (e) return falhou(e);
            if (!c.data) return erro("Cliente não encontrado", 404);

            // Antes do envio, as respostas não vêm: o portal só diz "aguardando".
            const enviado = !!b.data?.enviado_em;
            const respostas = (enviado ? b.data?.respostas : {}) as Respostas;
            const caminhos = Object.keys(CHAVES)
              .filter((k) => CHAVES[k] === "imagens")
              .flatMap((k) => imagens(respostas, k).map((i) => i.caminho));
            const urls: Record<string, string> = {};
            if (caminhos.length) {
              const { data } = await db.storage.from(BUCKET).createSignedUrls(caminhos, 3600);
              for (const u of data ?? []) if (u.path && u.signedUrl) urls[u.path] = u.signedUrl;
            }
            return ok({
              cliente: c.data,
              arquivos: a.data ?? [],
              briefing: b.data && {
                slug: b.data.slug,
                enviado_em: b.data.enviado_em,
                dados: enviado ? b.data.dados : {},
                respostas,
                urls,
              },
            });
          }

          case "atualizar": {
            if (!Object.keys(p.campos).length) return ok();
            const { error } = await db.from("clientes").update(p.campos).eq("id", p.id);
            return error ? falhou(error) : ok();
          }

          case "excluir": {
            const [a, b] = await Promise.all([
              db.from("cliente_arquivos").select("caminho").eq("cliente_id", p.id),
              db.from("briefings").select("id").eq("cliente_id", p.id).maybeSingle(),
            ]);
            const e = a.error ?? b.error;
            if (e) return falhou(e);
            const caminhos = (a.data ?? []).map((x) => x.caminho as string);
            if (b.data) {
              const pasta = `briefing/${b.data.id}`;
              const { data } = await db.storage.from(BUCKET).list(pasta, { limit: 1000 });
              caminhos.push(...(data ?? []).map((f) => `${pasta}/${f.name}`));
            }
            if (caminhos.length) {
              const { error: e2 } = await db.storage.from(BUCKET).remove(caminhos);
              if (e2) return falhou(e2);
            }
            const { error } = await db.from("clientes").delete().eq("id", p.id);
            return error ? falhou(error) : ok();
          }

          case "arquivo_enviar": {
            const caminho = `clientes/${p.id}/${nomeDeArquivo(p.nome)}`;
            const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(caminho);
            return error ? falhou(error) : ok({ url: data.signedUrl, caminho });
          }

          case "arquivo_registrar": {
            if (!p.caminho.startsWith(`clientes/${p.id}/`) || p.caminho.includes("..")) {
              return erro("Pedido inválido", 400);
            }
            const { error } = await db.from("cliente_arquivos").insert({
              cliente_id: p.id,
              nome: p.nome,
              caminho: p.caminho,
              tamanho: p.tamanho,
              tipo: p.tipo,
            });
            return error ? falhou(error) : ok();
          }

          case "arquivo_abrir":
          case "arquivo_excluir": {
            const { data: f, error } = await db
              .from("cliente_arquivos")
              .select("caminho")
              .eq("id", p.arquivo_id)
              .maybeSingle();
            if (error) return falhou(error);
            if (!f) return erro("Arquivo não encontrado", 404);
            if (p.action === "arquivo_abrir") {
              const { data, error: e } = await db.storage
                .from(BUCKET)
                .createSignedUrl(f.caminho, 300);
              return e ? falhou(e) : ok({ url: data.signedUrl });
            }
            const { error: e } = await db.storage.from(BUCKET).remove([f.caminho]);
            if (e) return falhou(e);
            const { error: e2 } = await db.from("cliente_arquivos").delete().eq("id", p.arquivo_id);
            return e2 ? falhou(e2) : ok();
          }

          case "briefing_reabrir": {
            const { error } = await db
              .from("briefings")
              .update({ enviado_em: null })
              .eq("cliente_id", p.id);
            return error ? falhou(error) : ok();
          }
        }
      },
    },
  },
});
