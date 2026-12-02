-- 044 — Pedidos da Daiane (02/12/2026).
-- 1) Observação por refeição: o atleta escreve o que aconteceu de fato (comeu na padaria, tomou refrigerante...).
--    Uma linha pode existir só com a observação (feito = false), sem a marcação de feito.
-- 2) Acompanhamento do ciclo menstrual (atletas do sexo feminino): perfil do ciclo, registro de cada menstruação
--    com cólica, como se sente e impacto no treino. O app calcula fase e previsão; o treinador vê a semana prevista.
--    Dado de saúde: só a atleta, a admin e, se a atleta autorizar, treino, fisioterapia e nutrição vinculados.

-- 1) Observação por refeição ------------------------------------------------------------
alter table public.prescricao_registros add column if not exists feito boolean not null default true;
alter table public.prescricao_registros add column if not exists obs text;
drop policy if exists preg_upd on public.prescricao_registros;
create policy preg_upd on public.prescricao_registros for update
  using (atleta_id = meu_atleta() or eh_admin())
  with check (atleta_id = meu_atleta() or eh_admin());
grant update on public.prescricao_registros to authenticated;

-- 2) Ciclo menstrual -----------------------------------------------------------------------
create table if not exists public.ciclo_perfil (
  atleta_id         uuid primary key references public.atletas(id) on delete cascade,
  situacao          text not null default 'regular'
                    check (situacao in ('regular', 'irregular', 'contraceptivo_continuo', 'sem_menstruacao', 'prefiro_nao')),
  duracao_ciclo     smallint check (duracao_ciclo between 15 and 60),
  duracao_menstruacao smallint check (duracao_menstruacao between 1 and 15),
  contraceptivo     text,
  sintomas_habituais text,
  compartilhar      boolean not null default false,
  atualizado_em     timestamptz not null default now()
);

create table if not exists public.ciclo_registros (
  id            uuid primary key default gen_random_uuid(),
  atleta_id     uuid not null references public.atletas(id) on delete cascade,
  inicio        date not null,
  fim           date,
  colica        smallint check (colica between 0 and 10),
  sintomas      text[] not null default '{}',
  impacto       text check (impacto in ('normal', 'reduzir', 'nao_treinar')),
  obs           text,
  criado_em     timestamptz not null default now(),
  unique (atleta_id, inicio),
  check (fim is null or fim >= inicio)
);
create index if not exists ciclo_reg_atleta on public.ciclo_registros (atleta_id, inicio desc);

create or replace function public.pode_ver_ciclo(p_atleta uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select eh_admin() or p_atleta = meu_atleta()
      or (exists (select 1 from ciclo_perfil c where c.atleta_id = p_atleta and c.compartilhar)
          and (vinculado_area(p_atleta, 'treino') or vinculado_area(p_atleta, 'fisio') or vinculado_area(p_atleta, 'nutri')));
$$;

alter table public.ciclo_perfil enable row level security;
drop policy if exists cper_sel on public.ciclo_perfil;
create policy cper_sel on public.ciclo_perfil for select using (pode_ver_ciclo(atleta_id));
drop policy if exists cper_ins on public.ciclo_perfil;
create policy cper_ins on public.ciclo_perfil for insert with check (atleta_id = meu_atleta() or eh_admin());
drop policy if exists cper_upd on public.ciclo_perfil;
create policy cper_upd on public.ciclo_perfil for update using (atleta_id = meu_atleta() or eh_admin()) with check (atleta_id = meu_atleta() or eh_admin());
drop policy if exists cper_del on public.ciclo_perfil;
create policy cper_del on public.ciclo_perfil for delete using (atleta_id = meu_atleta() or eh_admin());

alter table public.ciclo_registros enable row level security;
drop policy if exists creg_sel on public.ciclo_registros;
create policy creg_sel on public.ciclo_registros for select using (pode_ver_ciclo(atleta_id));
drop policy if exists creg_ins on public.ciclo_registros;
create policy creg_ins on public.ciclo_registros for insert with check (atleta_id = meu_atleta() or eh_admin());
drop policy if exists creg_upd on public.ciclo_registros;
create policy creg_upd on public.ciclo_registros for update using (atleta_id = meu_atleta() or eh_admin()) with check (atleta_id = meu_atleta() or eh_admin());
drop policy if exists creg_del on public.ciclo_registros;
create policy creg_del on public.ciclo_registros for delete using (atleta_id = meu_atleta() or eh_admin());

grant select, insert, update, delete on public.ciclo_perfil, public.ciclo_registros to authenticated;
