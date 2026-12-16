import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import {
  EIXOS,
  POSICOES,
  TRACOS,
  eixos,
  imagens,
  lista,
  txt,
  type Imagem,
  type Pergunta,
  type Respostas,
  type Valor,
} from "@/lib/briefing";
import { DitarResposta, podeGravar } from "./DitarResposta";

export type Mudar = (chave: string, v: Valor | ((atual: Respostas) => Valor)) => void;

const CAMPO =
  "w-full bg-transparent text-[17px] leading-[1.6] tracking-[-0.01em] text-[#121110] outline-none placeholder:text-neutral-400";
const CAIXA = "rounded-lg border border-[#DAD6CE] bg-white focus-within:border-[#121110]";

export function CampoPergunta({
  p,
  r,
  slug,
  mudar,
  onOcupado,
}: {
  p: Pergunta;
  r: Respostas;
  slug: string;
  mudar: Mudar;
  onOcupado: (o: boolean) => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      {p.tipo === "texto" && (
        <AreaTexto
          rotulo={p.titulo}
          valor={txt(r, p.id)}
          placeholder={p.placeholder ?? "Escreva aqui"}
          onChange={(v) => mudar(p.id, v)}
          foco
          rodape={
            p.audio && podeGravar() ? (
              <DitarResposta
                slug={slug}
                pergunta={p.id}
                onOcupado={onOcupado}
                onTexto={(t) =>
                  mudar(p.id, (atual) => [txt(atual, p.id).trim(), t].filter(Boolean).join("\n\n"))
                }
              />
            ) : undefined
          }
        />
      )}
      {p.tipo === "linha" && (
        <Linha
          rotulo={p.titulo}
          valor={txt(r, p.id)}
          placeholder={p.placeholder ?? "Escreva aqui"}
          onChange={(v) => mudar(p.id, v)}
          foco
        />
      )}
      {p.tipo === "duplo" &&
        p.campos!.map((c, i) => {
          const k = `${p.id}_${i === 0 ? "a" : "b"}`;
          const Campo = c.linha ? Linha : AreaTexto;
          return (
            <div key={k}>
              <p className="mb-2 text-[15px] font-medium text-[#121110]">{c.rotulo}</p>
              <Campo
                rotulo={c.rotulo}
                valor={txt(r, k)}
                placeholder={c.placeholder}
                onChange={(v) => mudar(k, v)}
                foco={i === 0}
                baixo
              />
            </div>
          );
        })}
      {p.tipo === "opcao" && (
        <div
          className="flex flex-col border-t border-[#DAD6CE]"
          role="radiogroup"
          aria-label={p.titulo}
        >
          {p.opcoes!.map((o) => {
            const on = txt(r, p.id) === o;
            return (
              <button
                key={o}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => mudar(p.id, o)}
                className={`flex items-center justify-between border-b border-[#DAD6CE] px-3 py-4 text-left text-[17px] transition-colors ${on ? "bg-[#121110] font-medium text-white" : "hover:bg-white"}`}
              >
                {o}
              </button>
            );
          })}
        </div>
      )}
      {p.tipo === "multi" && (
        <>
          <Marcar opcoes={p.opcoes!} marcadas={lista(r, p.id)} onChange={(v) => mudar(p.id, v)} />
          <Linha
            rotulo={p.outro!}
            valor={txt(r, `${p.id}_outro`)}
            placeholder={p.outro!}
            onChange={(v) => mudar(`${p.id}_outro`, v)}
          />
        </>
      )}
      {p.tipo === "tracos" && <Tracos p={p} r={r} mudar={mudar} />}
      {p.tipo === "eixos" && (
        <div className="flex flex-col">
          {EIXOS.map((e) => {
            const v = eixos(r, p.id)[e.id];
            return (
              <div
                key={e.id}
                role="radiogroup"
                aria-label={`${e.esq} ou ${e.dir}`}
                className="grid grid-cols-2 items-center gap-y-3 border-b border-[#DAD6CE] py-4 text-[16px] sm:grid-cols-[130px_1fr_130px]"
              >
                <span>{e.esq}</span>
                <span className="text-right sm:order-3">{e.dir}</span>
                <span className="relative col-span-2 flex justify-between sm:order-2 sm:col-span-1">
                  <i className="absolute left-4 right-4 top-1/2 h-px bg-[#CFCAC0]" />
                  {Array.from({ length: POSICOES }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={v === n}
                      aria-label={`${n} de ${POSICOES}, de ${e.esq} a ${e.dir}`}
                      onClick={() => mudar(p.id, (atual) => ({ ...eixos(atual, p.id), [e.id]: n }))}
                      className={`relative h-8 w-8 rounded-full border transition-colors ${v === n ? "border-[#121110] bg-[#121110]" : "border-[#BDB7AC] bg-[#F4F2EF] hover:border-[#121110]"}`}
                    />
                  ))}
                </span>
              </div>
            );
          })}
        </div>
      )}
      {p.imagens && (
        <Imagens
          rotulo={p.imagens}
          slug={slug}
          lista={imagens(r, `${p.id}_img`)}
          onChange={(f) => mudar(`${p.id}_img`, (atual) => f(imagens(atual, `${p.id}_img`)))}
          onOcupado={onOcupado}
        />
      )}
    </div>
  );
}

function AreaTexto({
  rotulo,
  valor,
  placeholder,
  onChange,
  foco,
  rodape,
  baixo,
}: {
  rotulo: string;
  valor: string;
  placeholder: string;
  onChange: (v: string) => void;
  foco?: boolean;
  rodape?: ReactNode;
  baixo?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [valor]);
  useFoco(ref, foco);
  return (
    <div className={CAIXA}>
      <textarea
        ref={ref}
        aria-label={rotulo}
        value={valor}
        maxLength={20000}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`${CAMPO} block resize-none overflow-hidden px-5 py-4 ${baixo ? "min-h-[104px]" : "min-h-[176px]"}`}
      />
      {rodape && <div className="px-2 pb-2">{rodape}</div>}
    </div>
  );
}

function Linha({
  rotulo,
  valor,
  placeholder,
  onChange,
  foco,
}: {
  rotulo: string;
  valor: string;
  placeholder: string;
  onChange: (v: string) => void;
  foco?: boolean;
  baixo?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useFoco(ref, foco);
  return (
    <div className={CAIXA}>
      <input
        ref={ref}
        aria-label={rotulo}
        value={valor}
        maxLength={1000}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`${CAMPO} px-5 py-3.5`}
      />
    </div>
  );
}

/** Foca sozinho só no computador: no celular o teclado cobriria a pergunta. */
function useFoco(ref: React.RefObject<HTMLElement | null>, foco?: boolean) {
  useEffect(() => {
    if (foco && window.matchMedia("(hover: hover) and (min-width: 768px)").matches) {
      ref.current?.focus({ preventScroll: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

function Marcar({
  opcoes,
  marcadas,
  onChange,
  max,
}: {
  opcoes: readonly string[];
  marcadas: string[];
  onChange: (v: string[]) => void;
  max?: number;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {opcoes.map((o) => {
        const on = marcadas.includes(o);
        const cheio = !on && !!max && marcadas.length >= max;
        return (
          <button
            key={o}
            type="button"
            aria-pressed={on}
            disabled={cheio}
            onClick={() => onChange(on ? marcadas.filter((x) => x !== o) : [...marcadas, o])}
            className={`rounded-md border px-3.5 py-2 text-[15px] transition-colors disabled:opacity-35 ${on ? "border-[#121110] bg-[#121110] text-white" : "border-[#DAD6CE] bg-white enabled:hover:border-[#121110]"}`}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

function Tracos({ p, r, mudar }: { p: Pergunta; r: Respostas; mudar: Mudar }) {
  const marcadas = lista(r, p.id);
  const top = lista(r, `${p.id}_top`);
  return (
    <>
      <p className="-mb-2 text-[14px] text-neutral-500" role="status">
        {marcadas.length} de {p.max} escolhidas
      </p>
      <Marcar
        opcoes={TRACOS}
        marcadas={marcadas}
        max={p.max}
        onChange={(v) => {
          mudar(p.id, v);
          // Desmarcou uma das principais: ela sai das duas listas.
          if (p.top3 && top.some((t) => !v.includes(t))) {
            mudar(
              `${p.id}_top`,
              top.filter((t) => v.includes(t)),
            );
          }
        }}
      />
      {p.top3 && marcadas.length > 3 && (
        <div className="border-t border-[#DAD6CE] pt-6">
          <p className="mb-4 text-[17px] font-medium">
            Dessas, quais são as 3 principais?{" "}
            <span className="font-normal text-neutral-500">{top.length} de 3</span>
          </p>
          <Marcar
            opcoes={marcadas}
            marcadas={top}
            max={3}
            onChange={(v) => mudar(`${p.id}_top`, v)}
          />
        </div>
      )}
    </>
  );
}

const TIPOS = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

function Imagens({
  rotulo,
  slug,
  lista: atuais,
  onChange,
  onOcupado,
}: {
  rotulo: string;
  slug: string;
  lista: Imagem[];
  onChange: (f: (atual: Imagem[]) => Imagem[]) => void;
  onOcupado: (o: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(0);
  const [erro, setErro] = useState<string | null>(null);

  async function chamar(body: Record<string, unknown>) {
    const res = await fetch("/api/public/briefing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, ...body }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error);
    return json as { url: string; caminho: string };
  }

  async function adicionar(arquivos: File[]) {
    setErro(null);
    const validos = arquivos.filter((f) => TIPOS.includes(f.type) && f.size <= 15 * 1024 * 1024);
    const cabem = validos.slice(0, Math.max(0, 12 - atuais.length));
    if (validos.length < arquivos.length)
      setErro("Envie fotos em JPG, PNG ou WEBP, com até 15 MB cada.");
    else if (cabem.length < validos.length) setErro("São até 12 imagens nesta pergunta.");
    if (!cabem.length) return;
    onOcupado(true);
    setEnviando(cabem.length);
    for (const f of cabem) {
      try {
        const { url, caminho } = await chamar({
          action: "imagem_enviar",
          nome: f.name.slice(-200),
          mime: f.type,
          tamanho: f.size,
        });
        const res = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": f.type },
          body: f,
        });
        if (!res.ok) throw new Error();
        onChange((a) => [...a, { caminho, nome: f.name.slice(-200) }]);
      } catch {
        setErro(`Não consegui enviar "${f.name}". Tente de novo.`);
      }
      setEnviando((n) => n - 1);
    }
    onOcupado(false);
  }

  return (
    <div className="border-t border-[#DAD6CE] pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] text-neutral-600">{rotulo}</p>
        <button
          type="button"
          disabled={enviando > 0}
          onClick={() => input.current?.click()}
          className="rounded-md border border-[#121110] px-4 py-2 text-[14px] font-medium hover:bg-white disabled:opacity-50"
        >
          {enviando > 0 ? "Enviando..." : "Escolher imagens"}
        </button>
      </div>
      <input
        ref={input}
        type="file"
        multiple
        accept={TIPOS.join(",")}
        className="hidden"
        onChange={(e) => {
          const fs = Array.from(e.target.files ?? []);
          e.target.value = "";
          void adicionar(fs);
        }}
      />
      {atuais.map((i) => (
        <div key={i.caminho} className="mt-3 flex items-center justify-between gap-3 text-[15px]">
          <span className="min-w-0 truncate">{i.nome}</span>
          <button
            type="button"
            aria-label={`Remover ${i.nome}`}
            className="rounded p-1.5 text-neutral-500 hover:bg-white hover:text-[#121110]"
            onClick={() => {
              onChange((a) => a.filter((x) => x.caminho !== i.caminho));
              void chamar({ action: "imagem_excluir", caminho: i.caminho }).catch(() => {});
            }}
          >
            <X size={16} />
          </button>
        </div>
      ))}
      {erro && (
        <p className="mt-3 text-[14px] text-[#B4411F]" role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}
