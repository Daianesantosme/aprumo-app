-- 032 — intervals.icu conectado pelo login do próprio intervals (OAuth), sem o atleta copiar ID nem adicionar treinador.
--        A chave de acesso de cada atleta fica numa tabela que só a Edge Function "intervals" lê (service_role):
--        o app no navegador nunca vê a chave, só pede à função as atividades de um atleta que ele já pode ver.
--        Depois de rodar: criar o app em intervals.icu/oauth/apply e publicar a função (ver supabase/functions/intervals/LEIAME.md).

-- quando o atleta conectou pelo login (null = não conectado; o ID digitado à mão continua em intervals_id)
alter table public.atletas add column if not exists intervals_conectado_em timestamptz;

-- a chave de acesso devolvida pelo intervals.icu (não expira: vale até o atleta desconectar)
create table if not exists public.intervals_tokens (
  atleta_id            uuid primary key references public.atletas(id) on delete cascade,
  intervals_athlete_id text not null,
  access_token         text not null,
  escopos              text,
  criado_em            timestamptz not null default now()
);
alter table public.intervals_tokens enable row level security;
-- sem policy de propósito: pela API pública ninguém lê nem grava (nem a admin). Só a função, com service_role.
revoke all on public.intervals_tokens from anon, authenticated;

-- o "state" do login: liga a volta do intervals.icu ao atleta que clicou em Conectar e barra volta forjada
create table if not exists public.intervals_oauth_estado (
  estado    text primary key,
  atleta_id uuid not null references public.atletas(id) on delete cascade,
  volta     text,
  criado_em timestamptz not null default now()
);
alter table public.intervals_oauth_estado enable row level security;
revoke all on public.intervals_oauth_estado from anon, authenticated;
