-- 040 — Comentários do profissional sobre laudos, exames e documentos (pedido da Daiane, 01/12/2026):
-- dois campos por item, um para o atleta e outro para a equipe. A nota da equipe fica fora do alcance do atleta (RLS).
create table if not exists public.notas_profissionais (
  id          uuid primary key default gen_random_uuid(),
  atleta_id   uuid not null references public.atletas(id) on delete cascade,
  alvo_tipo   text not null check (alvo_tipo in ('documento', 'exame_sono')),
  alvo_id     uuid not null,
  para        text not null check (para in ('atleta', 'equipe')),
  texto       text not null,
  autor_id    uuid default auth.uid(),
  autor_nome  text,
  atualizado_em timestamptz not null default now(),
  unique (alvo_tipo, alvo_id, para)
);
create index if not exists notas_prof_atleta on public.notas_profissionais(atleta_id);
alter table public.notas_profissionais enable row level security;

create or replace function public.carimba_nota() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.atualizado_em := now();
  new.autor_id := coalesce(auth.uid(), new.autor_id);
  new.autor_nome := coalesce((select nome from perfis where id = auth.uid()), new.autor_nome);
  if tg_op = 'UPDATE' then new.atleta_id := old.atleta_id; new.alvo_tipo := old.alvo_tipo; new.alvo_id := old.alvo_id; new.para := old.para; end if;
  return new;
end $$;
drop trigger if exists carimba_nota on public.notas_profissionais;
create trigger carimba_nota before insert or update on public.notas_profissionais for each row execute function public.carimba_nota();
revoke execute on function public.carimba_nota() from public, anon, authenticated;

drop policy if exists notas_sel on public.notas_profissionais;
create policy notas_sel on public.notas_profissionais for select
  using (eh_admin() or vinculado(atleta_id) or (para = 'atleta' and atleta_id = meu_atleta()));
drop policy if exists notas_ins on public.notas_profissionais;
create policy notas_ins on public.notas_profissionais for insert with check (eh_admin() or vinculado(atleta_id));
drop policy if exists notas_upd on public.notas_profissionais;
create policy notas_upd on public.notas_profissionais for update using (eh_admin() or vinculado(atleta_id));
drop policy if exists notas_del on public.notas_profissionais;
create policy notas_del on public.notas_profissionais for delete using (eh_admin() or autor_id = auth.uid());
grant select, insert, update, delete on public.notas_profissionais to authenticated;
