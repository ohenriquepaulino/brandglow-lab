// Servidor do portal de clientes e do briefing.
//
// O portal NÃO usa a senha do CRM: ela vai no código do site (e o repositório
// é público), o que não serve para contrato e comprovante. Aqui a senha fica só
// no secret PORTAL_SENHA; o navegador recebe um cookie HttpOnly assinado com
// ela. Trocar o secret derruba todas as sessões.
import { createClient } from "@supabase/supabase-js";

export const BUCKET = "clientes";
const COOKIE = "lbc_portal";
const DIAS = 7;
const SENHA_MINIMA = 12;

export function banco() {
  const url = process.env.SUPABASE_URL ?? import.meta.env.VITE_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error("Servidor sem acesso ao banco");
  return createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const erro = (mensagem: string, status: number) =>
  Response.json({ error: mensagem }, { status });

export function senhaConfigurada(): string | null {
  const s = process.env.PORTAL_SENHA?.trim();
  return s && s.length >= SENHA_MINIMA ? s : null;
}

async function assinar(senha: string, texto: string): Promise<string> {
  const enc = new TextEncoder();
  const chave = await crypto.subtle.importKey(
    "raw",
    enc.encode(senha),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", chave, enc.encode(texto)));
  return Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
}

function iguais(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Confere a senha digitada. Compara as assinaturas, não os textos. */
export async function senhaCerta(digitada: string): Promise<boolean> {
  const senha = senhaConfigurada();
  if (!senha) return false;
  const [a, b] = await Promise.all([
    assinar(digitada.trim() || "-", "login"),
    assinar(senha, "login"),
  ]);
  return iguais(a, b);
}

export async function cookieDeEntrada(): Promise<string> {
  const senha = senhaConfigurada();
  if (!senha) throw new Error("PORTAL_SENHA não configurada");
  const vence = Date.now() + DIAS * 86_400_000;
  const valor = `${vence}.${await assinar(senha, `sessao:${vence}`)}`;
  return `${COOKIE}=${valor}; Path=/; Max-Age=${DIAS * 86_400}; HttpOnly; Secure; SameSite=Strict`;
}

export const cookieDeSaida = () =>
  `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

export async function logado(request: Request): Promise<boolean> {
  const senha = senhaConfigurada();
  if (!senha) return false;
  const m = (request.headers.get("cookie") ?? "").match(/(?:^|;\s*)lbc_portal=(\d+)\.([0-9a-f]+)/);
  if (!m || Number(m[1]) < Date.now()) return false;
  return iguais(m[2], await assinar(senha, `sessao:${m[1]}`));
}

/** "Ana Lima" -> "ana-lima-k3x9q2...". O final aleatório (60 bits) é a chave do link. */
export function slugDoBriefing(nome: string): string {
  const base = nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30)
    .replace(/-+$/, "");
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const fim = Array.from(bytes, (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
  return base ? `${base}-${fim}` : fim;
}

/** Nome de arquivo seguro para o caminho no bucket. */
export function nomeDeArquivo(nome: string): string {
  const limpo = nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^[.-]+/, "")
    .slice(-80);
  return `${crypto.randomUUID()}-${limpo || "arquivo"}`;
}
