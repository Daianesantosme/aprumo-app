-- 043 — Agenda sincronizada por link (pedido do Caio, 02/12/2026).
-- Cada atleta tem um link secreto. O Google Agenda, o iPhone ou o Outlook assinam esse link e buscam sozinhos
-- as provas, os coletivos inscritos e os treinos lançados (função `agenda`). Quem tiver o link vê as datas;
-- por isso o atleta pode trocar o link a qualquer momento (o antigo para de funcionar na hora).

create table if not exists public.agenda_links (
  atleta_id  uuid primary key references public.atletas(id) on delete cascade,
  token      text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  criado_em  timestamptz not null default now()
);
alter table public.agenda_links enable row level security;
drop policy if exists agenda_links_sel on public.agenda_links;
create policy agenda_links_sel on public.agenda_links for select using (atleta_id = meu_atleta() or eh_admin());
revoke all on public.agenda_links from anon;
grant select on public.agenda_links to authenticated;

-- Devolve o link do atleta logado (cria na primeira vez). p_novo = true troca o link.
create or replace function public.link_agenda(p_novo boolean default false) returns text
language plpgsql security definer set search_path = public as $$
declare a uuid := meu_atleta(); t text;
begin
  if a is null then raise exception 'Só o atleta tem link de agenda.'; end if;
  if p_novo then delete from agenda_links where atleta_id = a; end if;
  insert into agenda_links (atleta_id) values (a) on conflict (atleta_id) do nothing;
  select token into t from agenda_links where atleta_id = a;
  return t;
end $$;
revoke all on function public.link_agenda(boolean) from public, anon;
grant execute on function public.link_agenda(boolean) to authenticated;
