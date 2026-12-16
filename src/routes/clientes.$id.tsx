import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BLOCOS, PERGUNTAS, briefingUrl, imagens, lerResposta } from "@/lib/briefing";
import { baixarBriefingPdf } from "@/lib/briefing-pdf";
import { formatBRL, formatDate, lerValorBRL } from "@/lib/crm-auth";
import {
  ETAPAS,
  SemSessao,
  abrirArquivo,
  apiAtualizar,
  apiEnviarArquivo,
  apiExcluir,
  apiExcluirArquivo,
  apiReabrirBriefing,
  apiVer,
  type Arquivo,
  type Campos,
  type ClienteCompleto,
  type LinkCliente,
  type TipoArquivo,
} from "@/lib/clientes-api";

export const Route = createFileRoute("/clientes/$id")({ ssr: false, component: Pagina });

const BORDER = "#E0DED9";
const INPUT =
  "w-full rounded-md border bg-white px-3 py-2 text-[15px] outline-none focus:border-neutral-900";
const BOTAO =
  "rounded-md border px-3 py-2 text-sm font-medium hover:bg-neutral-50 disabled:opacity-40";
const TIPOS: Record<TipoArquivo, string> = {
  contrato: "Contrato",
  comprovante: "Comprovante",
  outro: "Outro",
};

function Pagina() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [d, setD] = useState<ClienteCompleto | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const [aba, setAba] = useState<"cliente" | "briefing">("cliente");

  const falhou = useCallback((e: unknown) => {
    setAviso("");
    if (!(e instanceof SemSessao)) setErro(e instanceof Error ? e.message : String(e));
  }, []);
  const carregar = useCallback(() => apiVer(id).then(setD).catch(falhou), [id, falhou]);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const salvar = async (campos: Partial<Campos>) => {
    setErro(null);
    setAviso("Salvando...");
    try {
      await apiAtualizar(id, campos);
      setD((x) => x && { ...x, cliente: { ...x.cliente, ...campos } });
      setAviso("Salvo");
    } catch (e) {
      falhou(e);
    }
  };
  /** Roda a ação, mostra o erro se houver e recarrega. */
  const fazer = async (f: () => Promise<unknown>, recarrega = true) => {
    setErro(null);
    try {
      await f();
      if (recarrega) await carregar();
    } catch (e) {
      falhou(e);
    }
  };

  if (!d) {
    return <p className="p-10 text-center text-sm text-neutral-600">{erro ?? "Carregando..."}</p>;
  }
  const { cliente: c, arquivos, briefing } = d;

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 md:px-8 md:py-8">
      <Link to="/clientes" className="text-sm text-neutral-500 hover:text-neutral-900">
        Voltar
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">{c.empresa || c.nome}</h1>
          {c.empresa && <p className="text-[15px] text-neutral-600">{c.nome}</p>}
        </div>
        <label className="text-sm text-neutral-600">
          Etapa{" "}
          <select
            value={c.etapa}
            onChange={(e) => void salvar({ etapa: e.target.value as Campos["etapa"] })}
            className="ml-2 rounded-md border bg-white px-3 py-2 text-sm text-neutral-900"
            style={{ borderColor: BORDER }}
          >
            {ETAPAS.map((e) => (
              <option key={e.id} value={e.id}>
                {e.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-6 flex gap-6 border-b" style={{ borderColor: BORDER }} role="tablist">
        {(["cliente", "briefing"] as const).map((a) => (
          <button
            key={a}
            role="tab"
            aria-selected={aba === a}
            onClick={() => setAba(a)}
            className={`-mb-px border-b-2 pb-3 text-[15px] ${aba === a ? "border-neutral-900 font-medium text-neutral-900" : "border-transparent text-neutral-500"}`}
          >
            {a === "cliente" ? "Cliente" : "Briefing"}
          </button>
        ))}
        <span className="ml-auto text-sm text-neutral-500" role="status">
          {aviso}
        </span>
      </div>
      {erro && (
        <p className="mt-4 text-sm text-red-700" role="alert">
          {erro}
        </p>
      )}

      {aba === "cliente" ? (
        <>
          <Secao titulo="Dados">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Nome" valor={c.nome} onSalvar={(v) => v && salvar({ nome: v })} />
              <Campo rotulo="Empresa" valor={c.empresa} onSalvar={(v) => salvar({ empresa: v })} />
              <Campo
                rotulo="WhatsApp"
                valor={c.whatsapp}
                max={40}
                onSalvar={(v) => salvar({ whatsapp: v })}
              />
              <Campo rotulo="E-mail" valor={c.email} onSalvar={(v) => salvar({ email: v })} />
              <Campo
                rotulo="Instagram"
                valor={c.instagram}
                onSalvar={(v) => salvar({ instagram: v })}
              />
              <Campo rotulo="Projeto" valor={c.projeto} onSalvar={(v) => salvar({ projeto: v })} />
              <Campo
                rotulo="Valor"
                valor={
                  c.valor === null ? null : formatBRL(Number(c.valor), Number(c.valor) % 1 !== 0)
                }
                onSalvar={(v) => salvar({ valor: v ? lerValorBRL(v) : null })}
              />
              <label className="block text-sm">
                <span className="mb-1.5 block text-neutral-600">Prazo</span>
                <input
                  type="date"
                  defaultValue={c.prazo ?? ""}
                  onBlur={(e) => {
                    const v = e.target.value || null;
                    if (v !== c.prazo) void salvar({ prazo: v });
                  }}
                  className={INPUT}
                  style={{ borderColor: BORDER }}
                />
              </label>
            </div>
          </Secao>
          <Arquivos id={id} arquivos={arquivos} fazer={fazer} onErro={setErro} />
          <Links links={c.links} onSalvar={(links) => salvar({ links })} />
          <Secao titulo="Anotações">
            <textarea
              key={c.id}
              aria-label="Anotações"
              defaultValue={c.anotacoes ?? ""}
              rows={6}
              maxLength={50000}
              onBlur={(e) => {
                const v = e.target.value.trim() || null;
                if (v !== c.anotacoes) void salvar({ anotacoes: v });
              }}
              className={INPUT}
              style={{ borderColor: BORDER }}
            />
          </Secao>
          <button
            className="mt-12 text-sm text-red-700 hover:underline"
            onClick={() => {
              if (
                !window.confirm(
                  `Excluir ${c.empresa || c.nome}? Os dados, os arquivos e as respostas do briefing são apagados e não dá para recuperar.`,
                )
              )
                return;
              apiExcluir(id)
                .then(() => navigate({ to: "/clientes" }))
                .catch(falhou);
            }}
          >
            Excluir cliente
          </button>
        </>
      ) : (
        briefing && <Briefing id={id} b={briefing} fazer={fazer} />
      )}
    </main>
  );
}

function Secao({
  titulo,
  acao,
  children,
}: {
  titulo: string;
  acao?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold text-neutral-900">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

function Campo({
  rotulo,
  valor,
  onSalvar,
  max = 160,
}: {
  rotulo: string;
  valor: string | null;
  onSalvar: (v: string | null) => unknown;
  max?: number;
}) {
  const [v, setV] = useState(valor ?? "");
  useEffect(() => setV(valor ?? ""), [valor]);
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block text-neutral-600">{rotulo}</span>
      <input
        value={v}
        maxLength={max}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => {
          const limpo = v.trim();
          if (limpo !== (valor ?? "")) void onSalvar(limpo || null);
        }}
        className={INPUT}
        style={{ borderColor: BORDER }}
      />
    </label>
  );
}

function Arquivos({
  id,
  arquivos,
  fazer,
  onErro,
}: {
  id: string;
  arquivos: Arquivo[];
  fazer: (f: () => Promise<unknown>, recarrega?: boolean) => Promise<void>;
  onErro: (m: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [tipo, setTipo] = useState<TipoArquivo>("contrato");
  const [enviando, setEnviando] = useState(false);
  return (
    <Secao
      titulo="Arquivos"
      acao={
        <span className="flex gap-2">
          <select
            aria-label="Tipo do arquivo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoArquivo)}
            className="rounded-md border bg-white px-2 text-sm"
            style={{ borderColor: BORDER }}
          >
            {Object.entries(TIPOS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <button
            className={`${BOTAO} bg-white`}
            style={{ borderColor: BORDER }}
            disabled={enviando}
            onClick={() => input.current?.click()}
          >
            {enviando ? "Enviando..." : "Enviar arquivo"}
          </button>
        </span>
      }
    >
      <input
        ref={input}
        type="file"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          if (f.size === 0 || f.size > 50 * 1024 * 1024) {
            onErro("O arquivo precisa ter até 50 MB.");
            return;
          }
          setEnviando(true);
          await fazer(() => apiEnviarArquivo(id, f, tipo));
          setEnviando(false);
        }}
      />
      <Linhas vazio="Nenhum arquivo ainda.">
        {arquivos.map((a) => (
          <div key={a.id} className="flex items-center gap-4 px-4 py-3 text-[15px]">
            <button
              className="min-w-0 flex-1 truncate text-left font-medium hover:underline"
              onClick={() => void fazer(() => abrirArquivo(a.id), false)}
            >
              {a.nome}
            </button>
            <span className="shrink-0 text-sm text-neutral-500">
              {TIPOS[a.tipo]} · {formatDate(a.criado_em)}
            </span>
            <button
              className="shrink-0 text-sm text-neutral-500 hover:text-red-700"
              onClick={() => {
                if (window.confirm(`Excluir "${a.nome}"? Não dá para recuperar.`)) {
                  void fazer(() => apiExcluirArquivo(a.id));
                }
              }}
            >
              Excluir
            </button>
          </div>
        ))}
      </Linhas>
    </Secao>
  );
}

function Links({
  links,
  onSalvar,
}: {
  links: LinkCliente[];
  onSalvar: (l: LinkCliente[]) => Promise<void>;
}) {
  const [titulo, setTitulo] = useState("");
  const [url, setUrl] = useState("");
  const [erro, setErro] = useState(false);
  return (
    <Secao titulo="Links">
      <Linhas vazio="Nenhum link ainda.">
        {links.map((l, i) => (
          <div key={`${l.url}-${i}`} className="flex items-center gap-4 px-4 py-3 text-[15px]">
            <a
              href={l.url}
              target="_blank"
              rel="noreferrer"
              className="min-w-0 flex-1 truncate font-medium hover:underline"
            >
              {l.titulo}
            </a>
            <button
              className="text-sm text-neutral-500 hover:text-red-700"
              onClick={() => void onSalvar(links.filter((_, n) => n !== i))}
            >
              Remover
            </button>
          </div>
        ))}
      </Linhas>
      <form
        className="mt-3 flex flex-wrap gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const completo = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
          if (!URL.canParse(completo)) {
            setErro(true);
            return;
          }
          setErro(false);
          await onSalvar([...links, { titulo: titulo.trim(), url: completo }]);
          setTitulo("");
          setUrl("");
        }}
      >
        <input
          required
          maxLength={120}
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          placeholder="Nome do link"
          aria-label="Nome do link"
          className={`${INPUT} sm:!w-48`}
          style={{ borderColor: BORDER }}
        />
        <input
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Endereço"
          aria-label="Endereço"
          className={`${INPUT} min-w-0 sm:!w-auto sm:flex-1`}
          style={{ borderColor: BORDER }}
        />
        <button className={`${BOTAO} bg-white`} style={{ borderColor: BORDER }}>
          Adicionar
        </button>
      </form>
      {erro && <p className="mt-2 text-sm text-red-700">Confira o endereço do link.</p>}
    </Secao>
  );
}

function Linhas({ children, vazio }: { children: ReactNode[]; vazio: string }) {
  if (!children.length) return <p className="text-[15px] text-neutral-500">{vazio}</p>;
  return (
    <div
      className="divide-y divide-[#E0DED9] rounded-md border bg-white"
      style={{ borderColor: BORDER }}
    >
      {children}
    </div>
  );
}

function Briefing({
  id,
  b,
  fazer,
}: {
  id: string;
  b: NonNullable<ClienteCompleto["briefing"]>;
  fazer: (f: () => Promise<unknown>, recarrega?: boolean) => Promise<void>;
}) {
  const [copiado, setCopiado] = useState(false);
  const url = briefingUrl(b.slug);
  return (
    <>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] text-neutral-700">
          {b.enviado_em ? `Respondido em ${formatDate(b.enviado_em)}` : "Aguardando as respostas"}
        </p>
        <span className="flex flex-wrap gap-2">
          {b.enviado_em && (
            <>
              <button
                className={`${BOTAO} bg-white`}
                style={{ borderColor: BORDER }}
                onClick={() => {
                  if (
                    window.confirm(
                      "Reabrir o briefing? A pessoa volta a poder editar as respostas, e elas somem daqui até o novo envio.",
                    )
                  )
                    void fazer(() => apiReabrirBriefing(id));
                }}
              >
                Reabrir
              </button>
              <button
                className={`${BOTAO} bg-white`}
                style={{ borderColor: BORDER }}
                onClick={() =>
                  void fazer(() => baixarBriefingPdf(b.dados, b.respostas, b.enviado_em), false)
                }
              >
                Baixar PDF
              </button>
            </>
          )}
          <button
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
            onClick={() =>
              void fazer(async () => {
                await navigator.clipboard.writeText(url);
                setCopiado(true);
                window.setTimeout(() => setCopiado(false), 2000);
              }, false)
            }
          >
            {copiado ? "Copiado" : "Copiar link do briefing"}
          </button>
        </span>
      </div>
      {!b.enviado_em && <p className="mt-3 break-all text-sm text-neutral-500">{url}</p>}
      {b.enviado_em &&
        BLOCOS.map((bloco, n) => (
          <section key={bloco} className="mt-10">
            <h2 className="mb-2 text-lg font-semibold">{bloco}</h2>
            <div className="border-t" style={{ borderColor: "#D6D2CA" }}>
              {PERGUNTAS.filter((p) => p.bloco === n).map((p) => {
                const partes = lerResposta(p, b.respostas);
                const imgs = p.imagens ? imagens(b.respostas, `${p.id}_img`) : [];
                return (
                  <div key={p.id} className="border-b py-5" style={{ borderColor: "#D6D2CA" }}>
                    <h3 className="text-[15px] font-medium text-neutral-500">{p.titulo}</h3>
                    {!partes.length && !imgs.length && (
                      <p className="mt-2 text-[15px] text-neutral-400">Sem resposta</p>
                    )}
                    {partes.map((x, i) => (
                      <div key={i} className="mt-2">
                        {x.rotulo && <p className="text-sm text-neutral-500">{x.rotulo}</p>}
                        <p className="whitespace-pre-wrap text-[16px] leading-relaxed text-neutral-900">
                          {x.texto}
                        </p>
                      </div>
                    ))}
                    {imgs.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-3">
                        {imgs.map((i) => (
                          <a
                            key={i.caminho}
                            href={b.urls[i.caminho]}
                            target="_blank"
                            rel="noreferrer"
                            title={i.nome}
                          >
                            <img
                              src={b.urls[i.caminho]}
                              alt={i.nome}
                              loading="lazy"
                              className="h-32 w-auto max-w-56 rounded border bg-white object-cover"
                              style={{ borderColor: BORDER }}
                            />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
    </>
  );
}
