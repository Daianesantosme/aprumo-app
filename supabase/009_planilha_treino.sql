-- =====================================================================
-- 009 — Planilha de treino semanal com origem da prescrição
--   treinador     = treinador com login vinculado lança
--   externo       = treinador sem login; admin lança "em nome de" (com original anexado)
--   autoprescrito = o próprio atleta lança
-- =====================================================================

alter table public.atletas add column if not exists treino_origem text
  check (treino_origem in ('treinador','externo','autoprescrito'));

create or replace function public.autoprescrito(p_atleta uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from atletas where id = p_atleta and treino_origem = 'autoprescrito');
$$;

create or replace function public.pode_lancar_treino(p_atleta uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select eh_admin() or vinculado_area(p_atleta, 'treino') or (meu_atleta() = p_atleta and autoprescrito(p_atleta));
$$;

create table if not exists public.semanas_treino (
  id               uuid primary key default gen_random_uuid(),
  atleta_id        uuid not null references public.atletas(id) on delete cascade,
  inicio           date not null,                  -- segunda-feira da semana
  prescrito_tipo   text not null default 'externo' check (prescrito_tipo in ('treinador','externo','autoprescrito')),
  prescrito_por    text,
  lancado_por      uuid references public.perfis(id) on delete set null,
  lancado_por_nome text,
  observacoes      text,
  caminho          text unique,                    -- original (foto/PDF) no armazenamento
  link             text,
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now(),
  unique (atleta_id, inicio)
);

create table if not exists public.sessoes_treino (
  id                 uuid primary key default gen_random_uuid(),
  semana_id          uuid not null references public.semanas_treino(id) on delete cascade,
  atleta_id          uuid not null references public.atletas(id) on delete cascade,
  data               date not null,
  tipo               text,
  descricao          text,
  volume             text,
  intensidade        text,
  feito              boolean,
  comentario_atleta  text,
  criado_em          timestamptz not null default now()
);
create index if not exists st_semana on public.sessoes_treino(semana_id, data);

-- Carimbo de quem lançou e de quem prescreveu
create or replace function public.carimba_semana() returns trigger
language plpgsql security definer set search_path = public as $$
declare nome text := (select nome from perfis where id = auth.uid());
begin
  new.lancado_por := auth.uid();
  new.lancado_por_nome := nome;
  new.atualizado_em := now();
  if not eh_admin() then
    if vinculado_area(new.atleta_id, 'treino') then
      new.prescrito_tipo := 'treinador'; new.prescrito_por := nome;
    elsif meu_atleta() = new.atleta_id then
      new.prescrito_tipo := 'autoprescrito'; new.prescrito_por := nome;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists carimba_semana on public.semanas_treino;
create trigger carimba_semana before insert or update on public.semanas_treino
  for each row execute function public.carimba_semana();

-- Atleta que não é autoprescrito só marca "feito" e comenta
create or replace function public.protege_sessao() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated','anon') and not pode_lancar_treino(old.atleta_id) then
    if (to_jsonb(new) - 'feito' - 'comentario_atleta') is distinct from (to_jsonb(old) - 'feito' - 'comentario_atleta') then
      raise exception 'Você pode marcar o treino como feito e comentar; a prescrição é do treinador.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists protege_sessao on public.sessoes_treino;
create trigger protege_sessao before update on public.sessoes_treino
  for each row execute function public.protege_sessao();

alter table public.semanas_treino enable row level security;
alter table public.sessoes_treino enable row level security;

drop policy if exists sem_sel on public.semanas_treino;
create policy sem_sel on public.semanas_treino for select
  using (eh_admin() or vinculado(atleta_id) or atleta_id = meu_atleta());
drop policy if exists sem_w on public.semanas_treino;
create policy sem_w on public.semanas_treino for all
  using (pode_lancar_treino(atleta_id)) with check (pode_lancar_treino(atleta_id));

drop policy if exists ses_sel on public.sessoes_treino;
create policy ses_sel on public.sessoes_treino for select
  using (eh_admin() or vinculado(atleta_id) or atleta_id = meu_atleta());
drop policy if exists ses_ins on public.sessoes_treino;
create policy ses_ins on public.sessoes_treino for insert with check (pode_lancar_treino(atleta_id));
drop policy if exists ses_upd on public.sessoes_treino;
create policy ses_upd on public.sessoes_treino for update
  using (pode_lancar_treino(atleta_id) or atleta_id = meu_atleta());
drop policy if exists ses_del on public.sessoes_treino;
create policy ses_del on public.sessoes_treino for delete using (pode_lancar_treino(atleta_id));

-- Arquivo original da semana pode ser lido por quem vê a semana
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    execute $p$ drop policy if exists "aprumo_ler" on storage.objects $p$;
    execute $p$ create policy "aprumo_ler" on storage.objects for select to authenticated using (
      bucket_id = 'documentos' and (
        exists (select 1 from public.documentos d where d.caminho = storage.objects.name)
        or exists (select 1 from public.atualizacoes_parceiro u where u.caminho = storage.objects.name)
        or exists (select 1 from public.semanas_treino s where s.caminho = storage.objects.name))) $p$;
  end if;
end $$;

revoke all on public.semanas_treino, public.sessoes_treino from anon;
grant select, insert, update, delete on public.semanas_treino, public.sessoes_treino to authenticated;
revoke execute on function public.autoprescrito(uuid), public.pode_lancar_treino(uuid) from anon, public;
grant execute on function public.autoprescrito(uuid), public.pode_lancar_treino(uuid) to authenticated;
