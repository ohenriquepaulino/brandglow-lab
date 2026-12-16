import type { Dados, Respostas } from "./briefing";

export const ETAPAS = [
  { id: "briefing", label: "Briefing" },
  { id: "andamento", label: "Em andamento" },
  { id: "entregue", label: "Entregue" },
] as const;
export type Etapa = (typeof ETAPAS)[number]["id"];

export type ClienteResumo = {
  id: string;
  nome: string;
  empresa: string | null;
  projeto: string | null;
  prazo: string | null;
  etapa: Etapa;
  criado_em: string;
  briefing_enviado_em: string | null;
};

export type LinkCliente = { titulo: string; url: string };

export type Campos = {
  nome: string;
  empresa: string | null;
  whatsapp: string | null;
  email: string | null;
  instagram: string | null;
  projeto: string | null;
  valor: number | null;
  prazo: string | null;
  etapa: Etapa;
  links: LinkCliente[];
  anotacoes: string | null;
};
export type Cliente = Omit<Campos, "valor"> & {
  id: string;
  valor: number | string | null;
  criado_em: string;
};

export type TipoArquivo = "contrato" | "comprovante" | "outro";
export type Arquivo = {
  id: string;
  tipo: TipoArquivo;
  nome: string;
  tamanho: number | null;
  criado_em: string;
};

export type ClienteCompleto = {
  cliente: Cliente;
  arquivos: Arquivo[];
  briefing: {
    slug: string;
    enviado_em: string | null;
    dados: Dados;
    respostas: Respostas;
    /** caminho da imagem -> link temporário (1 h) */
    urls: Record<string, string>;
  } | null;
};

/** A sessão venceu ou nunca existiu: a tela volta para o login. */
export class SemSessao extends Error {}

async function chamar<T = unknown>(action: string, body: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch("/api/public/clientes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...body }),
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (res.status === 401 && action !== "entrar") {
    window.dispatchEvent(new Event("portal-sem-sessao"));
    throw new SemSessao("Entre de novo");
  }
  if (!res.ok) throw new Error(json.error || "Não deu certo agora. Tente de novo.");
  return json;
}

export const apiSessao = () => chamar("sessao");
export const apiEntrar = (senha: string) => chamar("entrar", { senha });
export const apiSair = () => chamar("sair");
export const apiListar = () =>
  chamar<{ clientes: ClienteResumo[] }>("listar").then((r) => r.clientes);
export const apiCriar = (campos: Partial<Campos> & { nome: string }) =>
  chamar<{ id: string }>("criar", { campos }).then((r) => r.id);
export const apiVer = (id: string) => chamar<ClienteCompleto>("ver", { id });
export const apiAtualizar = (id: string, campos: Partial<Campos>) =>
  chamar("atualizar", { id, campos });
export const apiExcluir = (id: string) => chamar("excluir", { id });
export const apiExcluirArquivo = (arquivo_id: string) => chamar("arquivo_excluir", { arquivo_id });
export const apiReabrirBriefing = (id: string) => chamar("briefing_reabrir", { id });

export async function apiEnviarArquivo(id: string, f: File, tipo: TipoArquivo) {
  const nome = f.name.slice(-200);
  const { url, caminho } = await chamar<{ url: string; caminho: string }>("arquivo_enviar", {
    id,
    nome,
    tamanho: f.size,
  });
  const res = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": f.type || "application/octet-stream" },
    body: f,
  });
  if (!res.ok) throw new Error(`Não consegui enviar "${f.name}".`);
  await chamar("arquivo_registrar", { id, nome, caminho, tamanho: f.size, tipo });
}

/** Abre a aba antes de pedir o link: depois da espera o navegador bloquearia. */
export async function abrirArquivo(arquivo_id: string) {
  const aba = window.open("", "_blank");
  try {
    const { url } = await chamar<{ url: string }>("arquivo_abrir", { arquivo_id });
    if (aba) {
      aba.opener = null;
      aba.location.href = url;
    } else window.location.href = url;
  } catch (e) {
    aba?.close();
    throw e;
  }
}
