-- =====================================================================
-- APRUMO ENDURANCE — Sistema do ecossistema (MVP v0.1)
-- Banco: Supabase (Postgres) com Row Level Security.
-- Rodar inteiro no SQL Editor do Supabase, uma única vez.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
do $$ begin
  create type public.papel as enum ('pendente','admin','profissional','atleta');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.area as enum ('mental','fisio','nutri','sono','treino');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Perfis (1 por login)
-- ---------------------------------------------------------------------
create table if not exists public.perfis (
  id            uuid primary key references auth.users(id) on delete cascade,
  nome          text not null default '',
  email         text,
  telefone      text,
  papel         public.papel not null default 'pendente',
  area          public.area,            -- só para profissional
  organizacao   text,                   -- assessoria, clínica, consultório
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now()
);

-- Convites: a admin cadastra o e-mail antes; no primeiro login o papel é aplicado.
create table if not exists public.convites (
  email         text primary key,
  nome          text,
  papel         public.papel not null check (papel in ('admin','profissional')),
  area          public.area,
  organizacao   text,
  criado_em     timestamptz not null default now(),
  usado_em      timestamptz
);

-- ---------------------------------------------------------------------
-- Atletas
-- ---------------------------------------------------------------------
create table if not exists public.atletas (
  id                     uuid primary key default gen_random_uuid(),
  usuario_id             uuid unique references public.perfis(id) on delete set null,
  nome                   text not null,
  email                  text unique,
  telefone               text,
  nascimento             date,
  cidade                 text,
  modalidade             text check (modalidade in ('asfalto','trail','ambos')),
  categoria              text,           -- categoria CBAT / faixa etária
  plano                  text check (plano in ('temporada','anual','continuo')),
  condicao               text not null default 'pago' check (condicao in ('pago','probono','cortesia')),
  status                 text not null default 'ativo' check (status in ('ativo','pausado','encerrado')),
  inicio                 date,
  fim                    date,
  objetivo               text,
  historico              text,           -- histórico esportivo e de saúde relevante
  rotina                 text,           -- trabalho, família, horários disponíveis
  treinador_nome         text,           -- treinador / assessoria fora do sistema
  treinador_assessoria   text,
  treinador_contato      text,
  consentimento_lgpd_em  timestamptz,
  criado_em              timestamptz not null default now(),
  atualizado_em          timestamptz not null default now()
);

-- Vínculo atleta ↔ profissional (1 ativo por área; histórico preservado na troca)
create table if not exists public.vinculos (
  id               uuid primary key default gen_random_uuid(),
  atleta_id        uuid not null references public.atletas(id) on delete cascade,
  profissional_id  uuid not null references public.perfis(id) on delete cascade,
  area             public.area not null,
  ativo            boolean not null default true,
  inicio           date not null default current_date,
  fim              date,
  motivo_troca     text,
  criado_em        timestamptz not null default now()
);
create unique index if not exists vinculo_ativo_por_area
  on public.vinculos (atleta_id, area) where ativo;

-- Briefing de direcionamento por área (o profissional vê; o atleta não)
create table if not exists public.briefings (
  id              uuid primary key default gen_random_uuid(),
  atleta_id       uuid not null references public.atletas(id) on delete cascade,
  area            public.area not null,
  conteudo        text not null default '',
  atualizado_em   timestamptz not null default now(),
  unique (atleta_id, area)
);

-- Diagnóstico (somente admin — propriedade intelectual)
create table if not exists public.diagnosticos (
  atleta_id        uuid primary key references public.atletas(id) on delete cascade,
  tipo             text,
  asa              text,
  subtipo          text,
  nivel            text,
  sabotadores      text,
  notas_internas   text,
  data_entrevista  date,
  atualizado_em    timestamptz not null default now()
);

-- Planejamento (temporada / ano / contínuo) — o documento-mestre do atleta
create table if not exists public.planos (
  id              uuid primary key default gen_random_uuid(),
  atleta_id       uuid not null references public.atletas(id) on delete cascade,
  titulo          text not null,
  periodo_inicio  date,
  periodo_fim     date,
  conteudo        text not null default '',
  visivel_atleta  boolean not null default true,
  atualizado_em   timestamptz not null default now()
);

-- Provas / calendário
create table if not exists public.provas (
  id             uuid primary key default gen_random_uuid(),
  atleta_id      uuid not null references public.atletas(id) on delete cascade,
  nome           text not null,
  data           date,
  local          text,
  distancia_km   numeric,
  altimetria_m   integer,
  prioridade     text check (prioridade in ('A','B','C')),
  meta           text,
  resultado      text,
  criado_em      timestamptz not null default now()
);

-- Relatórios pós-atendimento
create table if not exists public.relatorios (
  id                   uuid primary key default gen_random_uuid(),
  atleta_id            uuid not null references public.atletas(id) on delete cascade,
  autor_id             uuid references public.perfis(id) on delete set null,
  autor_nome           text,
  area                 public.area not null,
  data_atendimento     date not null default current_date,
  resumo               text not null default '',
  campos               jsonb not null default '{}'::jsonb,
  alertas              text,
  compartilhar_equipe  boolean not null default true,
  visivel_atleta       boolean not null default false,
  lido_admin_em        timestamptz,
  criado_em            timestamptz not null default now()
);

-- Documentos (arquivo no Storage ou link externo)
create table if not exists public.documentos (
  id               uuid primary key default gen_random_uuid(),
  atleta_id        uuid not null references public.atletas(id) on delete cascade,
  area             public.area,
  tipo             text not null default 'outro'
                   check (tipo in ('planilha','dieta','laudo','exame','relatorio','plano_prova','outro')),
  titulo           text not null,
  caminho          text unique,          -- caminho no bucket 'documentos'
  link             text,                 -- ou link externo (https)
  enviado_por      uuid references public.perfis(id) on delete set null,
  enviado_por_nome text,
  visivel_atleta   boolean not null default true,
  visivel_equipe   boolean not null default true,
  criado_em        timestamptz not null default now(),
  check (caminho is not null or link is not null)
);

-- Check-in do atleta
create table if not exists public.checkins (
  id          uuid primary key default gen_random_uuid(),
  atleta_id   uuid not null references public.atletas(id) on delete cascade,
  data        date not null default current_date,
  sono        smallint check (sono between 1 and 5),
  energia     smallint check (energia between 1 and 5),
  motivacao   smallint check (motivacao between 1 and 5),
  dor         smallint check (dor between 0 and 10),
  carga       smallint check (carga between 1 and 10),
  comentario  text,
  criado_em   timestamptz not null default now()
);

create index if not exists rel_atleta on public.relatorios(atleta_id, data_atendimento desc);
create index if not exists doc_atleta on public.documentos(atleta_id, criado_em desc);
create index if not exists chk_atleta on public.checkins(atleta_id, data desc);
create index if not exists vin_prof on public.vinculos(profissional_id) where ativo;

-- ---------------------------------------------------------------------
-- Funções auxiliares (security definer evita recursão de RLS)
-- ---------------------------------------------------------------------
create or replace function public.eh_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfis where id = auth.uid() and papel = 'admin' and ativo);
$$;

create or replace function public.meu_atleta() returns uuid
language sql stable security definer set search_path = public as $$
  select a.id from atletas a join perfis p on p.id = a.usuario_id
   where a.usuario_id = auth.uid() and p.papel = 'atleta' and p.ativo;
$$;

create or replace function public.vinculado(p_atleta uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from vinculos v join perfis p on p.id = v.profissional_id
     where v.atleta_id = p_atleta and v.profissional_id = auth.uid()
       and v.ativo and p.papel = 'profissional' and p.ativo);
$$;

create or replace function public.vinculado_area(p_atleta uuid, p_area public.area) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from vinculos v join perfis p on p.id = v.profissional_id
     where v.atleta_id = p_atleta and v.area = p_area and v.profissional_id = auth.uid()
       and v.ativo and p.papel = 'profissional' and p.ativo);
$$;

-- Equipe do atleta, sem expor contato dos profissionais
create or replace function public.equipe(p_atleta uuid)
returns table (area public.area, nome text, organizacao text, desde date)
language sql stable security definer set search_path = public as $$
  select v.area, p.nome, p.organizacao, v.inicio
    from vinculos v join perfis p on p.id = v.profissional_id
   where v.atleta_id = p_atleta and v.ativo
     and (eh_admin() or meu_atleta() = p_atleta or vinculado(p_atleta))
   order by v.area;
$$;

-- ---------------------------------------------------------------------
-- Gatilhos
-- ---------------------------------------------------------------------
-- Novo login → cria perfil; aplica convite ou vincula ao cadastro de atleta
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare c convites%rowtype; a_id uuid;
begin
  select * into c from convites where lower(email) = lower(new.email) and usado_em is null;
  if found then
    insert into perfis (id, nome, email, papel, area, organizacao)
    values (new.id, coalesce(c.nome,''), new.email, c.papel, c.area, c.organizacao);
    update convites set usado_em = now() where email = c.email;
    return new;
  end if;

  select id into a_id from atletas where lower(email) = lower(new.email) and usuario_id is null;
  if found then
    insert into perfis (id, nome, email, papel)
    select new.id, nome, new.email, 'atleta' from atletas where id = a_id;
    update atletas set usuario_id = new.id where id = a_id;
    return new;
  end if;

  insert into perfis (id, email, papel) values (new.id, new.email, 'pendente');
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.novo_usuario();

-- Quem não é admin não muda papel, área, organização nem status
create or replace function public.protege_perfil() returns trigger
language plpgsql set search_path = public as $$
begin
  -- só vale para requisições de usuários do app (o sistema interno passa)
  if current_user in ('authenticated','anon') and not eh_admin() then
    if new.papel is distinct from old.papel or new.area is distinct from old.area
       or new.ativo is distinct from old.ativo or new.organizacao is distinct from old.organizacao
       or new.email is distinct from old.email or new.id is distinct from old.id then
      raise exception 'Somente a administração altera papel, área ou status.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists protege_perfil on public.perfis;
create trigger protege_perfil before update on public.perfis
  for each row execute function public.protege_perfil();

-- Atleta só altera telefone e o próprio consentimento
create or replace function public.protege_atleta() returns trigger
language plpgsql set search_path = public as $$
begin
  new.atualizado_em := now();
  if current_user in ('authenticated','anon') and not eh_admin() then
    if (to_jsonb(new) - 'telefone' - 'consentimento_lgpd_em' - 'atualizado_em')
       is distinct from (to_jsonb(old) - 'telefone' - 'consentimento_lgpd_em' - 'atualizado_em') then
      raise exception 'Somente a administração altera estes dados.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists protege_atleta on public.atletas;
create trigger protege_atleta before update on public.atletas
  for each row execute function public.protege_atleta();

-- Carimba autor em relatórios e documentos; profissional não marca "lido"
create or replace function public.carimba_relatorio() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.autor_id := auth.uid();
    new.autor_nome := (select nome from perfis where id = auth.uid());
    if not eh_admin() then new.lido_admin_em := null; end if;
  else
    if not eh_admin() then
      new.lido_admin_em := old.lido_admin_em;
      new.autor_id := old.autor_id; new.autor_nome := old.autor_nome;
      new.atleta_id := old.atleta_id; new.area := old.area;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists carimba_relatorio on public.relatorios;
create trigger carimba_relatorio before insert or update on public.relatorios
  for each row execute function public.carimba_relatorio();

create or replace function public.carimba_documento() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.enviado_por := auth.uid();
  new.enviado_por_nome := (select nome from perfis where id = auth.uid());
  return new;
end $$;
drop trigger if exists carimba_documento on public.documentos;
create trigger carimba_documento before insert on public.documentos
  for each row execute function public.carimba_documento();

create or replace function public.toca_atualizado() returns trigger
language plpgsql as $$ begin new.atualizado_em := now(); return new; end $$;
drop trigger if exists toca_briefing on public.briefings;
create trigger toca_briefing before update on public.briefings for each row execute function public.toca_atualizado();
drop trigger if exists toca_plano on public.planos;
create trigger toca_plano before update on public.planos for each row execute function public.toca_atualizado();
drop trigger if exists toca_diag on public.diagnosticos;
create trigger toca_diag before update on public.diagnosticos for each row execute function public.toca_atualizado();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.perfis       enable row level security;
alter table public.convites     enable row level security;
alter table public.atletas      enable row level security;
alter table public.vinculos     enable row level security;
alter table public.briefings    enable row level security;
alter table public.diagnosticos enable row level security;
alter table public.planos       enable row level security;
alter table public.provas       enable row level security;
alter table public.relatorios   enable row level security;
alter table public.documentos   enable row level security;
alter table public.checkins     enable row level security;

-- perfis
drop policy if exists perfis_sel on public.perfis;
create policy perfis_sel on public.perfis for select using (id = auth.uid() or eh_admin());
drop policy if exists perfis_upd on public.perfis;
create policy perfis_upd on public.perfis for update using (id = auth.uid() or eh_admin());
drop policy if exists perfis_del on public.perfis;
create policy perfis_del on public.perfis for delete using (eh_admin());

-- convites
drop policy if exists convites_all on public.convites;
create policy convites_all on public.convites for all using (eh_admin()) with check (eh_admin());

-- atletas
drop policy if exists atletas_sel on public.atletas;
create policy atletas_sel on public.atletas for select
  using (eh_admin() or id = meu_atleta() or vinculado(id));
drop policy if exists atletas_ins on public.atletas;
create policy atletas_ins on public.atletas for insert with check (eh_admin());
drop policy if exists atletas_upd on public.atletas;
create policy atletas_upd on public.atletas for update using (eh_admin() or id = meu_atleta());
drop policy if exists atletas_del on public.atletas;
create policy atletas_del on public.atletas for delete using (eh_admin());

-- vinculos
drop policy if exists vinculos_sel on public.vinculos;
create policy vinculos_sel on public.vinculos for select
  using (eh_admin() or profissional_id = auth.uid());
drop policy if exists vinculos_w on public.vinculos;
create policy vinculos_w on public.vinculos for all using (eh_admin()) with check (eh_admin());

-- briefings: admin escreve; profissional da área lê
drop policy if exists briefings_sel on public.briefings;
create policy briefings_sel on public.briefings for select
  using (eh_admin() or vinculado_area(atleta_id, area));
drop policy if exists briefings_w on public.briefings;
create policy briefings_w on public.briefings for all using (eh_admin()) with check (eh_admin());

-- diagnosticos: só admin
drop policy if exists diag_all on public.diagnosticos;
create policy diag_all on public.diagnosticos for all using (eh_admin()) with check (eh_admin());

-- planos
drop policy if exists planos_sel on public.planos;
create policy planos_sel on public.planos for select
  using (eh_admin() or vinculado(atleta_id) or (atleta_id = meu_atleta() and visivel_atleta));
drop policy if exists planos_w on public.planos;
create policy planos_w on public.planos for all using (eh_admin()) with check (eh_admin());

-- provas
drop policy if exists provas_sel on public.provas;
create policy provas_sel on public.provas for select
  using (eh_admin() or vinculado(atleta_id) or atleta_id = meu_atleta());
drop policy if exists provas_w on public.provas;
create policy provas_w on public.provas for all using (eh_admin()) with check (eh_admin());

-- relatorios
drop policy if exists rel_sel on public.relatorios;
create policy rel_sel on public.relatorios for select using (
  eh_admin()
  or autor_id = auth.uid()
  or (vinculado(atleta_id) and compartilhar_equipe)
  or (atleta_id = meu_atleta() and visivel_atleta));
drop policy if exists rel_ins on public.relatorios;
create policy rel_ins on public.relatorios for insert
  with check (eh_admin() or vinculado_area(atleta_id, area));
drop policy if exists rel_upd on public.relatorios;
create policy rel_upd on public.relatorios for update
  using (eh_admin() or (autor_id = auth.uid() and vinculado(atleta_id)));
drop policy if exists rel_del on public.relatorios;
create policy rel_del on public.relatorios for delete using (eh_admin());

-- documentos
drop policy if exists doc_sel on public.documentos;
create policy doc_sel on public.documentos for select using (
  eh_admin()
  or enviado_por = auth.uid()
  or (vinculado(atleta_id) and visivel_equipe)
  or (atleta_id = meu_atleta() and visivel_atleta));
drop policy if exists doc_ins on public.documentos;
create policy doc_ins on public.documentos for insert
  with check (eh_admin() or vinculado(atleta_id) or atleta_id = meu_atleta());
drop policy if exists doc_del on public.documentos;
create policy doc_del on public.documentos for delete
  using (eh_admin() or enviado_por = auth.uid());

-- checkins
drop policy if exists chk_sel on public.checkins;
create policy chk_sel on public.checkins for select
  using (eh_admin() or vinculado(atleta_id) or atleta_id = meu_atleta());
drop policy if exists chk_ins on public.checkins;
create policy chk_ins on public.checkins for insert
  with check (atleta_id = meu_atleta() or eh_admin());
drop policy if exists chk_del on public.checkins;
create policy chk_del on public.checkins for delete using (eh_admin());

-- Visitante sem login não acessa nada; usuário logado passa pelas regras acima
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
