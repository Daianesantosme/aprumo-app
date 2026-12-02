-- 048 — Sessões de recuperação (pedido da Daiane, 02/12/2026): liberação miofascial, massagem, recovery (botas de
-- compressão), crioterapia, alongamento assistido. Esporádicas; precisam ficar registradas e validadas.
-- Validação: quem fez registra. Sessão lançada pelo fisioterapeuta, pelo profissional de recuperação ou pela admin
-- = "confirmada"; sessão lançada pelo próprio atleta (feita fora da equipe) = "informada pelo atleta".

create table if not exists public.recuperacao_sessoes (
  id          uuid primary key default gen_random_uuid(),
  atleta_id   uuid not null references public.atletas(id) on delete cascade,
  data        date not null default current_date,
  tipo        text not null check (tipo in ('liberacao', 'massagem', 'botas', 'crioterapia', 'alongamento', 'outro')),
  regioes     text,
  duracao_min smallint check (duracao_min between 1 and 300),
  obs         text,
  origem      text not null default 'profissional' check (origem in ('profissional', 'atleta')),
  autor_id    uuid default auth.uid(),
  autor_nome  text,
  criado_em   timestamptz not null default now()
);
create index if not exists rec_sess_atleta on public.recuperacao_sessoes (atleta_id, data desc);

create or replace function public.carimba_rec_sessao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.autor_id := auth.uid();
  select nome into new.autor_nome from perfis where id = new.autor_id;
  new.origem := case when new.atleta_id = meu_atleta() and not eh_admin() then 'atleta' else 'profissional' end;
  return new;
end $$;
drop trigger if exists carimba_rec_sessao on public.recuperacao_sessoes;
create trigger carimba_rec_sessao before insert on public.recuperacao_sessoes for each row execute function public.carimba_rec_sessao();

alter table public.recuperacao_sessoes enable row level security;
drop policy if exists rsess_sel on public.recuperacao_sessoes;
create policy rsess_sel on public.recuperacao_sessoes for select using (eh_admin() or vinculado(atleta_id) or atleta_id = meu_atleta());
drop policy if exists rsess_ins on public.recuperacao_sessoes;
create policy rsess_ins on public.recuperacao_sessoes for insert
  with check (eh_admin() or atleta_id = meu_atleta() or vinculado_area(atleta_id, 'recuperacao') or vinculado_area(atleta_id, 'fisio'));
drop policy if exists rsess_upd on public.recuperacao_sessoes;
create policy rsess_upd on public.recuperacao_sessoes for update using (eh_admin() or autor_id = auth.uid()) with check (eh_admin() or autor_id = auth.uid());
drop policy if exists rsess_del on public.recuperacao_sessoes;
create policy rsess_del on public.recuperacao_sessoes for delete using (eh_admin() or autor_id = auth.uid());
grant select, insert, update, delete on public.recuperacao_sessoes to authenticated;
