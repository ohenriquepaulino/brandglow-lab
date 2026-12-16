import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  ETAPAS,
  SemSessao,
  apiAtualizar,
  apiCriar,
  apiListar,
  type ClienteResumo,
  type Etapa,
} from "@/lib/clientes-api";

export const Route = createFileRoute("/clientes/")({ ssr: false, component: Lista });

const BORDER = "#E0DED9";

function Lista() {
  const navigate = useNavigate();
  const [clientes, setClientes] = useState<ClienteResumo[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [novo, setNovo] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const falhou = (e: unknown) => {
    if (!(e instanceof SemSessao)) setErro(e instanceof Error ? e.message : String(e));
  };
  const carregar = () => apiListar().then(setClientes).catch(falhou);
  useEffect(() => {
    void carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function mover(id: string, etapa: Etapa) {
    const antes = clientes;
    if (!antes || antes.find((c) => c.id === id)?.etapa === etapa) return;
    setErro(null);
    setClientes(antes.map((c) => (c.id === id ? { ...c, etapa } : c)));
    try {
      await apiAtualizar(id, { etapa });
    } catch (e) {
      setClientes(antes);
      falhou(e);
    }
  }

  const abrir = (id: string) => navigate({ to: "/clientes/$id", params: { id } });
  const q = busca.trim().toLowerCase();
  const visiveis = (clientes ?? []).filter(
    (c) => !q || [c.nome, c.empresa, c.projeto].some((x) => x?.toLowerCase().includes(q)),
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar cliente"
          aria-label="Buscar cliente"
          className="w-full rounded-md border bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900 sm:w-64"
          style={{ borderColor: BORDER }}
        />
        <button
          onClick={() => setNovo(true)}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Novo cliente
        </button>
      </div>
      {erro && (
        <p className="mt-4 text-sm text-red-700" role="alert">
          {erro}
        </p>
      )}
      {!clientes ? (
        !erro && <p className="mt-8 text-sm text-neutral-500">Carregando...</p>
      ) : (
        <DndContext
          sensors={sensors}
          onDragEnd={(e) => e.over && void mover(String(e.active.id), e.over.id as Etapa)}
        >
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {ETAPAS.map((et) => {
              const itens = visiveis.filter((c) => c.etapa === et.id);
              return (
                <Coluna key={et.id} id={et.id} titulo={et.label} total={itens.length}>
                  {itens.map((c) => (
                    <Cartao key={c.id} c={c} onAbrir={() => abrir(c.id)} />
                  ))}
                </Coluna>
              );
            })}
          </div>
        </DndContext>
      )}
      {novo && <NovoCliente onFechar={() => setNovo(false)} onCriado={abrir} />}
    </main>
  );
}

function Coluna({
  id,
  titulo,
  total,
  children,
}: {
  id: string;
  titulo: string;
  total: number;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section
      ref={setNodeRef}
      className="min-h-40 rounded-lg p-3 transition-colors md:min-h-[60vh]"
      style={{ background: isOver ? "#DFDBD3" : "#ECE9E4" }}
    >
      <h2 className="mb-3 flex justify-between px-1 text-sm font-semibold text-neutral-900">
        {titulo} <span className="font-normal text-neutral-500">{total}</span>
      </h2>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}

function Cartao({ c, onAbrir }: { c: ClienteResumo; onAbrir: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: c.id });
  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onAbrir}
      className="w-full touch-manipulation rounded-md border bg-white p-4 text-left hover:border-neutral-400"
      style={{
        borderColor: BORDER,
        transform: transform ? `translate(${transform.x}px, ${transform.y}px)` : undefined,
        position: "relative",
        zIndex: isDragging ? 20 : undefined,
        opacity: isDragging ? 0.85 : 1,
      }}
    >
      <span className="block text-[15px] font-semibold text-neutral-900">
        {c.empresa || c.nome}
      </span>
      {c.empresa && <span className="block text-sm text-neutral-600">{c.nome}</span>}
      {c.projeto && <span className="mt-2 block text-sm text-neutral-600">{c.projeto}</span>}
      <span className="mt-3 flex justify-between gap-2 text-xs text-neutral-500">
        <span>{c.briefing_enviado_em ? "Briefing respondido" : "Aguardando briefing"}</span>
        {c.prazo && <span>Prazo {c.prazo.split("-").reverse().join("/")}</span>}
      </span>
    </button>
  );
}

function NovoCliente({
  onFechar,
  onCriado,
}: {
  onFechar: () => void;
  onCriado: (id: string) => void;
}) {
  const [v, setV] = useState({
    nome: "",
    empresa: "",
    whatsapp: "",
    email: "",
    instagram: "",
    projeto: "",
  });
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onFechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onFechar]);
  const campos: [keyof typeof v, string][] = [
    ["nome", "Nome"],
    ["empresa", "Empresa"],
    ["whatsapp", "WhatsApp"],
    ["email", "E-mail"],
    ["instagram", "Instagram"],
    ["projeto", "Projeto"],
  ];
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 md:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Novo cliente"
      onMouseDown={(e) => e.target === e.currentTarget && onFechar()}
    >
      <form
        className="w-full max-w-md rounded-lg bg-white p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setIndo(true);
          setErro(null);
          try {
            onCriado(await apiCriar(v));
          } catch (err) {
            setErro(err instanceof Error ? err.message : String(err));
            setIndo(false);
          }
        }}
      >
        <h2 className="text-lg font-semibold">Novo cliente</h2>
        <p className="mt-1 text-sm text-neutral-600">Só o nome é obrigatório.</p>
        <div className="mt-5 grid gap-4">
          {campos.map(([k, rotulo], i) => (
            <label key={k} className="block text-sm">
              <span className="mb-1.5 block text-neutral-700">{rotulo}</span>
              <input
                autoFocus={i === 0}
                required={k === "nome"}
                maxLength={k === "whatsapp" ? 40 : 160}
                value={v[k]}
                onChange={(e) => setV({ ...v, [k]: e.target.value })}
                className="w-full rounded-md border px-3 py-2 outline-none focus:border-neutral-900"
                style={{ borderColor: BORDER }}
              />
            </label>
          ))}
        </div>
        {erro && (
          <p className="mt-3 text-sm text-red-700" role="alert">
            {erro}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onFechar} className="px-4 py-2 text-sm text-neutral-600">
            Cancelar
          </button>
          <button
            disabled={indo || !v.nome.trim()}
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            {indo ? "Criando..." : "Criar cliente"}
          </button>
        </div>
      </form>
    </div>
  );
}
