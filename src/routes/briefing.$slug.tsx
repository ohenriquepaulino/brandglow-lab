import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { HideLovableBadge } from "@/components/HideLovableBadge";
import { CampoPergunta } from "@/components/briefing/CampoPergunta";
import {
  BLOCOS,
  CAMPOS_DADOS,
  PERGUNTAS,
  imagens,
  lerResposta,
  respondida,
  type Dados,
  type Respostas,
} from "@/lib/briefing";
import { baixarBriefingPdf } from "@/lib/briefing-pdf";
import { useBriefing, type Salvamento } from "@/lib/useBriefing";

// Briefing de marca da cliente. Perguntas em src/lib/briefing.ts.

export const Route = createFileRoute("/briefing/$slug")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Briefing de marca | Legacy BrandCo." },
      { name: "description", content: "Briefing de marca da Legacy BrandCo." },
      { property: "og:title", content: "Briefing de marca | Legacy BrandCo." },
      { property: "og:description", content: "Suas respostas são a base do projeto." },
      { name: "robots", content: "noindex, nofollow, noarchive" },
      // O link é a chave do briefing: não vai junto para outros sites.
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: BriefingPage,
});

type Tela = { t: "inicio" } | { t: "dados" } | { t: "pergunta"; i: number } | { t: "revisao" };

const LOGO = "/proposta/brand/legacy-logo-preto.webp";
const PRETO =
  "rounded-md bg-[#121110] px-7 py-3.5 text-[16px] font-medium text-white transition-opacity hover:opacity-85 disabled:opacity-40";
const CLARO =
  "rounded-md px-4 py-3.5 text-[16px] font-medium text-neutral-600 hover:text-[#121110] disabled:opacity-40";

function BriefingPage() {
  const { slug } = Route.useParams();
  const b = useBriefing(slug);
  const [tela, setTela] = useState<Tela>({ t: "inicio" });
  const [daRevisao, setDaRevisao] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const topo = useRef<HTMLHeadingElement>(null);

  const chave = tela.t === "pergunta" ? `p${tela.i}` : tela.t;
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    setOcupado(false);
    topo.current?.focus({ preventScroll: true });
  }, [chave, b.enviadoEm]);

  if (b.estado === "carregando") return <Moldura>{null}</Moldura>;
  if (b.estado === "nao_existe" || b.estado === "erro") {
    const some = b.estado === "nao_existe";
    return (
      <Moldura>
        <Titulo>{some ? "Link não encontrado" : "Não consegui abrir o briefing"}</Titulo>
        <p className="mt-5 text-[18px] leading-relaxed text-neutral-600">
          {some
            ? "Confira se o endereço está completo ou peça o link de novo para a Legacy."
            : "Confira a internet e recarregue a página. O que você já respondeu continua salvo."}
        </p>
      </Moldura>
    );
  }
  if (b.enviadoEm) {
    return (
      <Moldura>
        <Enviado dados={b.dados} respostas={b.respostas} enviadoEm={b.enviadoEm} topo={topo} />
      </Moldura>
    );
  }

  const feitas = PERGUNTAS.filter((p) => respondida(p, b.respostas)).length;
  const irPara = (i: number) => setTela({ t: "pergunta", i });

  if (tela.t === "inicio") {
    const primeira = PERGUNTAS.findIndex((p) => !respondida(p, b.respostas));
    return (
      <Moldura>
        <Inicio
          nome={b.dados.nome}
          feitas={feitas}
          topo={topo}
          onComecar={() => setTela({ t: "dados" })}
          onContinuar={() => (primeira < 0 ? setTela({ t: "revisao" }) : irPara(primeira))}
        />
      </Moldura>
    );
  }

  if (tela.t === "dados") {
    const falta = !b.dados.nome?.trim() || !b.dados.empresa?.trim();
    return (
      <Moldura salvamento={b.salvamento} progresso={0}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!falta) irPara(0);
          }}
        >
          <Titulo topo={topo}>Primeiro, seus dados</Titulo>
          <div className="mt-9 flex flex-col gap-5">
            {CAMPOS_DADOS.map((c) => (
              <label key={c.id} className="block">
                <span className="mb-2 block text-[15px] font-medium">{c.rotulo}</span>
                <input
                  type={c.tipo}
                  required={c.id === "nome" || c.id === "empresa"}
                  maxLength={c.id === "whatsapp" ? 40 : 160}
                  value={b.dados[c.id] ?? ""}
                  placeholder={c.placeholder}
                  onChange={(e) => b.mudarDado(c.id, e.target.value)}
                  className="w-full rounded-lg border border-[#DAD6CE] bg-white px-5 py-3.5 text-[17px] tracking-[-0.01em] outline-none placeholder:text-neutral-400 focus:border-[#121110]"
                />
              </label>
            ))}
          </div>
          <Rodape>
            <button type="button" className={CLARO} onClick={() => setTela({ t: "inicio" })}>
              Voltar
            </button>
            <button type="submit" className={PRETO} disabled={falta}>
              Continuar
            </button>
          </Rodape>
        </form>
      </Moldura>
    );
  }

  if (tela.t === "revisao") {
    return (
      <Moldura salvamento={b.salvamento} progresso={100}>
        <Revisao
          respostas={b.respostas}
          topo={topo}
          onEditar={(i) => {
            setDaRevisao(true);
            irPara(i);
          }}
          onEnviar={b.enviar}
        />
      </Moldura>
    );
  }

  const p = PERGUNTAS[tela.i];
  const ultima = tela.i === PERGUNTAS.length - 1;
  const avancar = () => {
    if (daRevisao || ultima) {
      setDaRevisao(false);
      setTela({ t: "revisao" });
    } else irPara(tela.i + 1);
  };
  return (
    <Moldura salvamento={b.salvamento} progresso={((tela.i + 1) / PERGUNTAS.length) * 100}>
      <p className="mb-5 text-[15px] text-neutral-500">
        {BLOCOS[p.bloco]} · {tela.i + 1} de {PERGUNTAS.length}
      </p>
      <Titulo topo={topo}>{p.titulo}</Titulo>
      {p.apoio && <p className="mt-4 text-[17px] leading-relaxed text-neutral-600">{p.apoio}</p>}
      <div className="mt-9">
        <CampoPergunta
          key={p.id}
          p={p}
          r={b.respostas}
          slug={slug}
          mudar={b.mudar}
          onOcupado={setOcupado}
        />
      </div>
      <Rodape>
        <button
          type="button"
          className={CLARO}
          disabled={ocupado}
          onClick={() => {
            if (daRevisao) {
              setDaRevisao(false);
              setTela({ t: "revisao" });
            } else if (tela.i === 0) setTela({ t: "dados" });
            else irPara(tela.i - 1);
          }}
        >
          Voltar
        </button>
        <button type="button" className={PRETO} disabled={ocupado} onClick={avancar}>
          {daRevisao
            ? "Voltar à revisão"
            : respondida(p, b.respostas)
              ? "Continuar"
              : "Pular por enquanto"}
        </button>
      </Rodape>
    </Moldura>
  );
}

const SALVAMENTO: Record<Salvamento, string> = {
  salvo: "Salvo",
  salvando: "Salvando...",
  sem_conexao: "Sem conexão. Guardado neste navegador.",
};

function Moldura({
  children,
  salvamento,
  progresso,
}: {
  children: ReactNode;
  salvamento?: Salvamento;
  progresso?: number;
}) {
  return (
    <div className="min-h-screen bg-[#F4F2EF] text-[#121110]">
      <HideLovableBadge />
      <header className="sticky top-0 z-10 bg-[#F4F2EF]">
        <div className="mx-auto flex max-w-[720px] items-center justify-between gap-4 px-6 py-5">
          <img src={LOGO} alt="Legacy BrandCo." className="h-7 w-auto" />
          {salvamento && (
            <span className="text-right text-[14px] text-neutral-500" role="status">
              {SALVAMENTO[salvamento]}
            </span>
          )}
        </div>
        {progresso !== undefined && (
          <div className="h-[2px] bg-[#E0DBD2]">
            <div
              className="h-full bg-[#121110] transition-[width] duration-300"
              style={{ width: `${progresso}%` }}
            />
          </div>
        )}
      </header>
      <main className="mx-auto max-w-[720px] px-6 pb-24 pt-10 md:pt-16">{children}</main>
    </div>
  );
}

function Titulo({
  children,
  topo,
}: {
  children: ReactNode;
  topo?: React.RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <h1
      ref={topo}
      tabIndex={-1}
      className="text-balance text-[30px] font-semibold leading-[1.15] outline-none md:text-[40px]"
    >
      {children}
    </h1>
  );
}

function Rodape({ children }: { children: ReactNode }) {
  return <div className="mt-10 flex items-center justify-between gap-3">{children}</div>;
}

const ORIENTACOES = [
  [
    "Responda pelo computador",
    "É mais confortável para escrever e para rever o que você já respondeu.",
  ],
  [
    "Reserve um tempo só para isso",
    "São 40 perguntas. Separe cerca de uma hora, num lugar tranquilo.",
  ],
  ["Responda com calma", "Não existe resposta certa. Escreva do jeito que você fala."],
  ["Conte casos reais", "Uma situação que aconteceu explica mais do que uma frase bonita."],
  ["Pare quando precisar", "Tudo fica salvo. Para continuar depois, abra este mesmo link."],
];

function Inicio({
  nome,
  feitas,
  topo,
  onComecar,
  onContinuar,
}: {
  nome?: string;
  feitas: number;
  topo: React.RefObject<HTMLHeadingElement | null>;
  onComecar: () => void;
  onContinuar: () => void;
}) {
  const primeiro = nome?.trim().split(/\s+/)[0];
  return (
    <>
      <p className="mb-5 text-[15px] text-neutral-500">Briefing de marca</p>
      <Titulo topo={topo}>{primeiro ? `${primeiro}, antes de começar` : "Antes de começar"}</Titulo>
      <p className="mt-5 text-[18px] leading-relaxed text-neutral-600">
        Suas respostas são a base do projeto. Quanto mais você contar, melhor a gente entende a sua
        empresa e mais certeiro fica o trabalho.
      </p>
      <dl className="mt-10 border-t border-[#DAD6CE]">
        {ORIENTACOES.map(([t, d]) => (
          <div
            key={t}
            className="grid gap-1 border-b border-[#DAD6CE] py-5 md:grid-cols-[260px_1fr] md:gap-6"
          >
            <dt className="text-[17px] font-medium">{t}</dt>
            <dd className="text-[16px] leading-relaxed text-neutral-600">{d}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-10 flex flex-wrap items-center gap-3">
        {feitas > 0 ? (
          <>
            <button type="button" className={PRETO} onClick={onContinuar}>
              Continuar de onde parei
            </button>
            <button type="button" className={CLARO} onClick={onComecar}>
              Ver desde o começo
            </button>
          </>
        ) : (
          <button type="button" className={PRETO} onClick={onComecar}>
            Começar
          </button>
        )}
      </div>
    </>
  );
}

function Revisao({
  respostas,
  topo,
  onEditar,
  onEnviar,
}: {
  respostas: Respostas;
  topo: React.RefObject<HTMLHeadingElement | null>;
  onEditar: (i: number) => void;
  onEnviar: () => Promise<void>;
}) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const vazias = PERGUNTAS.filter((p) => !respondida(p, respostas)).length;
  return (
    <>
      <Titulo topo={topo}>Confira antes de enviar</Titulo>
      <p className="mt-5 text-[18px] leading-relaxed text-neutral-600">
        {vazias === 0
          ? "Você respondeu tudo. Se quiser mudar algo, clique na pergunta."
          : `${vazias === 1 ? "Ficou 1 pergunta" : `Ficaram ${vazias} perguntas`} sem resposta. Você pode voltar nelas ou enviar assim mesmo.`}{" "}
        Depois de enviar, não dá mais para editar.
      </p>
      {BLOCOS.map((bloco, n) => (
        <section key={bloco} className="mt-12">
          <h2 className="mb-2 text-[20px] font-semibold">{bloco}</h2>
          <div className="border-t border-[#DAD6CE]">
            {PERGUNTAS.map((p, i) => {
              if (p.bloco !== n) return null;
              const partes = lerResposta(p, respostas);
              const imgs = p.imagens ? imagens(respostas, `${p.id}_img`).length : 0;
              const vazia = !partes.length && !imgs;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onEditar(i)}
                  className="block w-full border-b border-[#DAD6CE] py-4 text-left hover:bg-white/60"
                >
                  <span className="block text-[16px] font-medium">{p.titulo}</span>
                  <span
                    className={`mt-1 line-clamp-2 text-[15px] leading-relaxed ${vazia ? "text-[#B4411F]" : "text-neutral-600"}`}
                  >
                    {vazia
                      ? "Sem resposta"
                      : [
                          ...partes.map((x) => x.texto),
                          imgs ? `${imgs} ${imgs === 1 ? "imagem" : "imagens"}` : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <div className="mt-12">
        <button
          type="button"
          className={PRETO}
          disabled={enviando}
          onClick={async () => {
            setEnviando(true);
            setErro(null);
            try {
              await onEnviar();
            } catch (e) {
              setErro(e instanceof Error ? e.message : "Não consegui enviar agora.");
              setEnviando(false);
            }
          }}
        >
          {enviando ? "Enviando..." : "Enviar respostas"}
        </button>
        {erro && (
          <p className="mt-4 text-[15px] text-[#B4411F]" role="alert">
            {erro}
          </p>
        )}
      </div>
    </>
  );
}

function Enviado({
  dados,
  respostas,
  enviadoEm,
  topo,
}: {
  dados: Dados;
  respostas: Respostas;
  enviadoEm: string;
  topo: React.RefObject<HTMLHeadingElement | null>;
}) {
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState(false);
  const primeiro = dados.nome?.trim().split(/\s+/)[0];
  return (
    <>
      <Titulo topo={topo}>
        {primeiro ? `Recebemos, ${primeiro}. Obrigado.` : "Recebemos. Obrigado."}
      </Titulo>
      <p className="mt-5 text-[18px] leading-relaxed text-neutral-600">
        Agora a gente lê tudo com calma e fala com você sobre os próximos passos. Se quiser, guarde
        uma cópia das suas respostas.
      </p>
      <button
        type="button"
        className={`${PRETO} mt-9`}
        disabled={gerando}
        onClick={async () => {
          setGerando(true);
          setErro(false);
          try {
            await baixarBriefingPdf(dados, respostas, enviadoEm);
          } catch (e) {
            console.error(e);
            setErro(true);
          }
          setGerando(false);
        }}
      >
        {gerando ? "Gerando..." : "Salvar cópia em PDF"}
      </button>
      {erro && (
        <p className="mt-4 text-[15px] text-[#B4411F]" role="alert">
          Não consegui gerar o PDF agora. Este link continua funcionando: tente de novo depois.
        </p>
      )}
    </>
  );
}
