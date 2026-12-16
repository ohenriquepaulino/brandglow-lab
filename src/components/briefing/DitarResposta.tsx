import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";

// Microfone discreto do campo: grava, envia e o texto entra na resposta.
// O áudio só existe na memória da página até virar texto.

const LIMITE_SEG = 300;
const FORMATOS = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

type Estado =
  | { t: "parado" }
  | { t: "abrindo" }
  | { t: "gravando"; seg: number }
  | { t: "enviando" }
  | { t: "erro"; msg: string; audio?: Blob };

export function podeGravar() {
  return (
    typeof window !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia
  );
}

export function DitarResposta({
  slug,
  pergunta,
  onTexto,
  onOcupado,
}: {
  slug: string;
  pergunta: string;
  onTexto: (texto: string) => void;
  onOcupado: (ocupado: boolean) => void;
}) {
  const [estado, setEstado] = useState<Estado>({ t: "parado" });
  const gravador = useRef<MediaRecorder | null>(null);
  const descartar = useRef(false);
  const vivo = useRef(true);

  const ocupado = estado.t === "abrindo" || estado.t === "gravando" || estado.t === "enviando";
  useEffect(() => {
    onOcupado(ocupado);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ocupado]);

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
      descartar.current = true;
      if (gravador.current?.state === "recording") gravador.current.stop();
    };
  }, []);

  const gravando = estado.t === "gravando";
  useEffect(() => {
    if (!gravando) return;
    const inicio = Date.now();
    const id = window.setInterval(() => {
      const seg = Math.floor((Date.now() - inicio) / 1000);
      if (seg >= LIMITE_SEG) gravador.current?.stop();
      else setEstado((e) => (e.t === "gravando" ? { t: "gravando", seg } : e));
    }, 250);
    return () => window.clearInterval(id);
  }, [gravando]);

  async function comecar() {
    setEstado({ t: "abrindo" });
    let fluxo: MediaStream;
    try {
      fluxo = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setEstado({
        t: "erro",
        msg: "O navegador não liberou o microfone. Você pode escrever normalmente.",
      });
      return;
    }
    if (!vivo.current) {
      fluxo.getTracks().forEach((x) => x.stop());
      return;
    }
    const mimeType = FORMATOS.find((f) => MediaRecorder.isTypeSupported(f));
    const r = new MediaRecorder(fluxo, { mimeType, audioBitsPerSecond: 32_000 });
    const pedacos: Blob[] = [];
    descartar.current = false;
    r.ondataavailable = (e) => e.data.size && pedacos.push(e.data);
    r.onstop = () => {
      fluxo.getTracks().forEach((x) => x.stop());
      if (descartar.current) {
        if (vivo.current) setEstado({ t: "parado" });
        return;
      }
      void enviar(new Blob(pedacos, { type: r.mimeType }));
    };
    gravador.current = r;
    r.start(1000);
    setEstado({ t: "gravando", seg: 0 });
  }

  async function enviar(audio: Blob) {
    setEstado({ t: "enviando" });
    try {
      const res = await fetch(`/api/public/briefing-audio?slug=${slug}&pergunta=${pergunta}`, {
        method: "POST",
        headers: { "Content-Type": audio.type },
        body: audio,
      });
      const json = (await res.json().catch(() => ({}))) as { texto?: string; error?: string };
      if (!res.ok) throw new Error(json.error);
      if (!vivo.current) return;
      if (!json.texto) {
        setEstado({
          t: "erro",
          msg: "Não ouvi nenhuma fala. Confira o microfone e grave de novo.",
        });
        return;
      }
      onTexto(json.texto);
      setEstado({ t: "parado" });
    } catch {
      // O áudio fica na tela: dá para tentar de novo sem falar tudo outra vez.
      if (vivo.current)
        setEstado({ t: "erro", msg: "Não consegui transformar em texto agora.", audio });
    }
  }

  const botao = "rounded-md px-3 py-1.5 text-[13px] font-medium";

  return (
    <div className="flex min-h-9 flex-wrap items-center justify-end gap-2 text-[13px] text-neutral-500">
      {estado.t === "parado" && (
        <button
          type="button"
          onClick={comecar}
          aria-label="Ditar a resposta"
          title="Ditar a resposta. O áudio vira texto e não fica salvo."
          className="rounded-md p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900"
        >
          <Mic size={17} />
        </button>
      )}
      {estado.t === "abrindo" && (
        <span className="mr-auto pl-1" role="status">
          Ligando o microfone. Se o navegador perguntar, permita o uso.
        </span>
      )}
      {estado.t === "gravando" && (
        <>
          <span className="mr-auto flex items-center gap-2 pl-1" role="status">
            <i className="h-2 w-2 animate-pulse rounded-full bg-[#D75631]" />
            Gravando {Math.floor(estado.seg / 60)}:{String(estado.seg % 60).padStart(2, "0")}
            <span className="hidden text-neutral-400 sm:inline">
              · o áudio vira texto por IA e não fica salvo
            </span>
          </span>
          <button
            type="button"
            className={`${botao} hover:bg-neutral-100`}
            onClick={() => {
              descartar.current = true;
              gravador.current?.stop();
            }}
          >
            Cancelar
          </button>
          <button
            type="button"
            className={`${botao} bg-[#121110] text-white`}
            onClick={() => gravador.current?.stop()}
          >
            Enviar
          </button>
        </>
      )}
      {estado.t === "enviando" && (
        <span className="mr-auto pl-1" role="status">
          Transformando em texto...
        </span>
      )}
      {estado.t === "erro" && (
        <>
          <span className="mr-auto pl-1 text-[#B4411F]" role="alert">
            {estado.msg}
          </span>
          <button
            type="button"
            className={`${botao} hover:bg-neutral-100`}
            onClick={() => setEstado({ t: "parado" })}
          >
            Fechar
          </button>
          {estado.audio && (
            <button
              type="button"
              className={`${botao} bg-[#121110] text-white`}
              onClick={() => void enviar(estado.audio!)}
            >
              Tentar de novo
            </button>
          )}
        </>
      )}
    </div>
  );
}
