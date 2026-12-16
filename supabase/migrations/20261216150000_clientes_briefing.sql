-- Portal de clientes (/clientes) e briefing de marca (/briefing/:slug).
-- Mesmo padrão do CRM: RLS ligado sem policies, acesso só pela service_role
-- nas rotas do servidor.

create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  empresa text,
  whatsapp text,
  email text,
  instagram text,
  projeto text,
  valor numeric(12, 2),
  prazo date,
  etapa text not null default 'briefing' check (etapa in ('briefing', 'andamento', 'entregue')),
  -- [{ "titulo": "Drive", "url": "https://..." }]
  links jsonb not null default '[]'::jsonb,
  anotacoes text,
  criado_em timestamptz not null default now()
);

-- Contrato, comprovante e outros. O arquivo fica no bucket privado "clientes".
create table if not exists public.cliente_arquivos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  tipo text not null default 'outro' check (tipo in ('contrato', 'comprovante', 'outro')),
  nome text not null,
  caminho text not null unique,
  tamanho bigint,
  criado_em timestamptz not null default now()
);
create index if not exists cliente_arquivos_cliente_idx on public.cliente_arquivos (cliente_id);

-- Um briefing por cliente. O slug tem final aleatório: é a chave do link.
create table if not exists public.briefings (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null unique references public.clientes(id) on delete cascade,
  slug text not null unique,
  dados jsonb not null default '{}'::jsonb,
  respostas jsonb not null default '{}'::jsonb,
  enviado_em timestamptz,
  atualizado_em timestamptz not null default now(),
  criado_em timestamptz not null default now()
);

alter table public.clientes enable row level security;
alter table public.cliente_arquivos enable row level security;
alter table public.briefings enable row level security;

grant all on public.clientes to service_role;
grant all on public.cliente_arquivos to service_role;
grant all on public.briefings to service_role;

-- Salvamento automático: junta só as respostas alteradas, numa operação só.
-- Depois de enviado, não aceita mais mudança (devolve false).
create or replace function public.briefing_salvar(p_slug text, p_respostas jsonb, p_dados jsonb)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.briefings
  set respostas = respostas || coalesce(p_respostas, '{}'::jsonb),
      dados = dados || coalesce(p_dados, '{}'::jsonb),
      atualizado_em = now()
  where slug = p_slug and enviado_em is null;
  return found;
end
$$;
revoke all on function public.briefing_salvar(text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.briefing_salvar(text, jsonb, jsonb) to service_role;

-- Bucket privado: os arquivos só abrem por link temporário gerado no servidor.
insert into storage.buckets (id, name, public, file_size_limit)
values ('clientes', 'clientes', false, 52428800)
on conflict (id) do nothing;
