import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { HideLovableBadge } from "@/components/HideLovableBadge";
import { apiEntrar, apiSair, apiSessao, SemSessao } from "@/lib/clientes-api";

// Portal de clientes. A senha é conferida no servidor (secret PORTAL_SENHA).

export const Route = createFileRoute("/clientes")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Clientes | Legacy BrandCo." },
      { name: "robots", content: "noindex, nofollow, noarchive, nosnippet" },
    ],
  }),
  component: Portal,
});

const BORDER = "#E0DED9";

function Portal() {
  const [estado, setEstado] = useState<"vendo" | "fora" | "dentro" | "erro">("vendo");

  useEffect(() => {
    apiSessao()
      .then(() => setEstado("dentro"))
      .catch((e) => setEstado(e instanceof SemSessao ? "fora" : "erro"));
    const caiu = () => setEstado("fora");
    window.addEventListener("portal-sem-sessao", caiu);
    return () => window.removeEventListener("portal-sem-sessao", caiu);
  }, []);

  return (
    <div className="min-h-screen bg-[#F4F2EF] tracking-[-0.01em]">
      <HideLovableBadge />
      {estado === "erro" && (
        <p className="p-10 text-center text-sm text-neutral-600">
          Não consegui abrir o portal. Recarregue a página.
        </p>
      )}
      {estado === "fora" && <Login onEntrou={() => setEstado("dentro")} />}
      {estado === "dentro" && (
        <>
          <header
            className="flex items-center justify-between border-b bg-white px-4 py-3 md:px-8"
            style={{ borderColor: BORDER }}
          >
            <Link to="/clientes" className="text-sm font-semibold text-neutral-900">
              Clientes
            </Link>
            <button
              onClick={() => void apiSair().then(() => setEstado("fora"))}
              className="rounded-md border px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
              style={{ borderColor: BORDER }}
            >
              Sair
            </button>
          </header>
          <Outlet />
        </>
      )}
    </div>
  );
}

function Login({ onEntrou }: { onEntrou: () => void }) {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form
        className="w-full max-w-sm rounded-lg border bg-white p-8"
        style={{ borderColor: BORDER }}
        onSubmit={async (e) => {
          e.preventDefault();
          setIndo(true);
          setErro(null);
          try {
            await apiEntrar(senha);
            onEntrou();
          } catch (err) {
            const m = err instanceof Error ? err.message : "";
            setErro(
              m === "PORTAL_SENHA"
                ? "A senha do portal ainda não foi criada. No Lovable, adicione o secret PORTAL_SENHA com pelo menos 12 caracteres."
                : m,
            );
            setIndo(false);
          }
        }}
      >
        <p className="text-sm text-neutral-500">Legacy BrandCo.</p>
        <h1 className="mt-1 text-2xl font-semibold text-neutral-900">Portal de clientes</h1>
        <input type="text" name="username" autoComplete="username" value="portal" readOnly hidden />
        <label className="mt-8 block text-sm">
          <span className="mb-2 block text-neutral-700">Senha</span>
          <input
            required
            autoFocus
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className="w-full rounded-md border bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-900"
            style={{ borderColor: BORDER }}
          />
        </label>
        {erro && (
          <p className="mt-3 text-sm text-red-700" role="alert">
            {erro}
          </p>
        )}
        <button
          disabled={indo}
          className="mt-5 w-full rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {indo ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </div>
  );
}
