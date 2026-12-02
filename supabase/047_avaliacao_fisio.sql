-- 047 — Avaliação fisioterapêutica (pedido da Daiane, 02/12/2026): o fisioterapeuta registra a avaliação e o laudo.
-- Queixa, dor (local, 0 a 10, o que piora), achados dos testes, testes de força por perna (com assimetria),
-- hipótese funcional, conduta, liberação para treino (liberado / com restrições / não liberado), restrições,
-- data da reavaliação e PDF do laudo. Comentário para o atleta e para a equipe pelas notas profissionais.
-- Quem vê: admin, o próprio atleta e quem precisa da liberação (fisio, treino, recuperação, planejamento, Pilar Mental vinculados).
-- Quem escreve: admin e fisioterapia vinculada.

create table if not exists public.avaliacoes_fisio (
  id            uuid primary key default gen_random_uuid(),
  atleta_id     uuid not null references public.atletas(id) on delete cascade,
  data          date not null default current_date,
  tipo          text not null default 'avaliacao' check (tipo in ('avaliacao', 'reavaliacao', 'liberacao')),
  queixa        text,
  historico     text,
  dor_local     text,
  dor_nivel     smallint check (dor_nivel between 0 and 10),
  dor_piora     text,
  achados       text,
  forca         jsonb not null default '[]',      -- [{teste, dir, esq, un}]
  hipotese      text,
  conduta       text,
  liberacao     text check (liberacao in ('liberado', 'restricoes', 'nao_liberado')),
  restricoes    text,
  reavaliar_em  date,
  documento_id  uuid references public.documentos(id) on delete set null,
  autor_id      uuid default auth.uid(),
  autor_nome    text,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists aval_fisio_atleta on public.avaliacoes_fisio (atleta_id, data desc);

create or replace function public.carimba_aval_fisio() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.atualizado_em := now();
  if tg_op = 'INSERT' then
    new.autor_id := coalesce(new.autor_id, auth.uid());
    select nome into new.autor_nome from perfis where id = new.autor_id;
  end if;
  return new;
end $$;
drop trigger if exists carimba_aval_fisio on public.avaliacoes_fisio;
create trigger carimba_aval_fisio before insert or update on public.avaliacoes_fisio for each row execute function public.carimba_aval_fisio();

alter table public.avaliacoes_fisio enable row level security;
drop policy if exists afis_sel on public.avaliacoes_fisio;
create policy afis_sel on public.avaliacoes_fisio for select using (eh_admin() or atleta_id = meu_atleta()
  or vinculado_area(atleta_id, 'fisio') or vinculado_area(atleta_id, 'treino') or vinculado_area(atleta_id, 'recuperacao')
  or vinculado_area(atleta_id, 'planejamento') or vinculado_area(atleta_id, 'mentoria'));
drop policy if exists afis_ins on public.avaliacoes_fisio;
create policy afis_ins on public.avaliacoes_fisio for insert with check (eh_admin() or vinculado_area(atleta_id, 'fisio'));
drop policy if exists afis_upd on public.avaliacoes_fisio;
create policy afis_upd on public.avaliacoes_fisio for update using (eh_admin() or vinculado_area(atleta_id, 'fisio')) with check (eh_admin() or vinculado_area(atleta_id, 'fisio'));
drop policy if exists afis_del on public.avaliacoes_fisio;
create policy afis_del on public.avaliacoes_fisio for delete using (eh_admin() or autor_id = auth.uid());
grant select, insert, update, delete on public.avaliacoes_fisio to authenticated;

-- Comentário para o atleta e para a equipe também na avaliação do fisio
alter table public.notas_profissionais drop constraint if exists notas_profissionais_alvo_tipo_check;
alter table public.notas_profissionais add constraint notas_profissionais_alvo_tipo_check check (alvo_tipo in ('documento', 'exame_sono', 'avaliacao_fisio'));
