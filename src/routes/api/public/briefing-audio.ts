import { createFileRoute } from "@tanstack/react-router";
import { PERGUNTAS } from "@/lib/briefing";
import { banco, erro } from "@/lib/clientes.server";
import { transcrever } from "@/lib/transcricao.server";

// Recebe o áudio de uma resposta e devolve o texto. O áudio não é salvo.
// Exige um briefing aberto, para a rota não virar transcrição grátis para qualquer um.
const MAX = 8 * 1024 * 1024; // 5 min de voz ocupam 1 a 3 MB
const MIMES: Record<string, string> = {
  "audio/webm": "audio/webm",
  "audio/ogg": "audio/ogg",
  "audio/mp4": "audio/m4a", // Safari
  "audio/aac": "audio/aac",
};

export const Route = createFileRoute("/api/public/briefing-audio")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        const slug = url.searchParams.get("slug") ?? "";
        const pergunta = url.searchParams.get("pergunta");
        const mime = MIMES[(request.headers.get("content-type") ?? "").split(";")[0].trim()];
        if (!/^[a-z0-9-]{12,60}$/.test(slug) || !mime) return erro("Pedido inválido", 400);
        if (!PERGUNTAS.some((p) => p.id === pergunta && p.audio))
          return erro("Pedido inválido", 400);
        if (Number(request.headers.get("content-length") ?? 0) > MAX)
          return erro("Áudio longo demais", 413);

        const { data: b } = await banco()
          .from("briefings")
          .select("enviado_em")
          .eq("slug", slug)
          .maybeSingle();
        if (!b) return erro("Link não encontrado", 404);
        if (b.enviado_em) return erro("Este briefing já foi enviado", 409);

        const audio = new Uint8Array(await request.arrayBuffer());
        if (!audio.length || audio.length > MAX) return erro("Áudio vazio ou longo demais", 400);
        try {
          return Response.json({ texto: await transcrever(audio, mime) });
        } catch (e) {
          console.error("[briefing-audio]", e instanceof Error ? e.message : e);
          return erro("Não consegui transformar o áudio em texto agora", 502);
        }
      },
    },
  },
});
