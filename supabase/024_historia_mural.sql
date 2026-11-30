-- 024 — História do atleta no esporte e Mural da equipe (pedido da Daiane, 29/11/2026).
-- Os dois são da equipe: admin e profissionais vinculados leem. O atleta e os parceiros externos não veem.

-- História: um resumo por atleta + marcos e fases.
create table if not exists public.historia_atleta (
  atleta_id      uuid primary key references public.atletas(id) on delete cascade,
  resumo         text not null default '',   -- a história em poucas linhas
  importancia    text not null default '',   -- o que o esporte significa para ele
  atualizado_em  timestamptz not null default now()
);
create table if not exists public.historia_marcos (
  id           uuid primary key default gen_random_uuid(),
  atleta_id    uuid not null references public.atletas(id) on delete cascade,
  tipo         text not null default 'marco' check (tipo in ('marco', 'fase')),
  quando       text not null default '',     -- ano ou período, ex.: "2024" ou "2017–2023"
  titulo       text not null,
  descricao    text not null default '',
  impacto      text check (impacto in ('positivo', 'negativo', 'misto')),
  intensidade  smallint check (intensidade between 1 and 5),   -- peso emocional para o atleta
  importancia  text not null default '',     -- por que isso importa para a equipe
  areas        public.area[] not null default '{}',  -- vazio = relevante para todos
  ordem        int not null default 0,
  criado_em    timestamptz not null default now()
);
create index if not exists hm_atleta on public.historia_marcos(atleta_id, ordem);

alter table public.historia_atleta enable row level security;
alter table public.historia_marcos enable row level security;
drop policy if exists ha_sel on public.historia_atleta;
create policy ha_sel on public.historia_atleta for select using (eh_admin() or vinculado(atleta_id));
drop policy if exists ha_w on public.historia_atleta;
create policy ha_w on public.historia_atleta for all using (eh_admin()) with check (eh_admin());
drop policy if exists hm_sel on public.historia_marcos;
create policy hm_sel on public.historia_marcos for select using (eh_admin() or vinculado(atleta_id));
drop policy if exists hm_w on public.historia_marcos;
create policy hm_w on public.historia_marcos for all using (eh_admin()) with check (eh_admin());

-- Mural da equipe: recados curtos por atleta.
create table if not exists public.recados (
  id          uuid primary key default gen_random_uuid(),
  atleta_id   uuid not null references public.atletas(id) on delete cascade,
  autor_id    uuid references public.perfis(id) on delete set null default auth.uid(),
  autor_nome  text,
  autor_area  text,
  texto       text not null check (length(trim(texto)) > 0),
  criado_em   timestamptz not null default now(),
  editado_em  timestamptz
);
create index if not exists rec_atleta on public.recados(atleta_id, criado_em desc);

-- Autor carimbado pelo banco (ninguém assina em nome de outro).
create or replace function public.carimba_recado() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record;
begin
  if tg_op = 'INSERT' then
    select nome, papel, areas into p from perfis where id = auth.uid();
    new.autor_id := auth.uid();
    new.autor_nome := coalesce(p.nome, new.autor_nome);
    new.autor_area := case when p.papel = 'admin' then 'admin'
                           else (select v.area::text from vinculos v where v.atleta_id = new.atleta_id and v.profissional_id = auth.uid() and v.ativo limit 1) end;
    new.criado_em := now(); new.editado_em := null;
  else
    new.autor_id := old.autor_id; new.autor_nome := old.autor_nome; new.autor_area := old.autor_area;
    new.atleta_id := old.atleta_id; new.criado_em := old.criado_em;
    if new.texto is distinct from old.texto then new.editado_em := now(); end if;
  end if;
  return new;
end $$;
drop trigger if exists carimba_recado on public.recados;
create trigger carimba_recado before insert or update on public.recados for each row execute function public.carimba_recado();

alter table public.recados enable row level security;
drop policy if exists rec_sel on public.recados;
create policy rec_sel on public.recados for select using (eh_admin() or vinculado(atleta_id));
drop policy if exists rec_ins on public.recados;
create policy rec_ins on public.recados for insert with check (eh_admin() or vinculado(atleta_id));
drop policy if exists rec_upd on public.recados;
create policy rec_upd on public.recados for update using (autor_id = auth.uid() and (eh_admin() or vinculado(atleta_id)));
drop policy if exists rec_del on public.recados;
create policy rec_del on public.recados for delete using (eh_admin() or autor_id = auth.uid());

revoke all on public.historia_atleta, public.historia_marcos, public.recados from anon;
grant select, insert, update, delete on public.historia_atleta, public.historia_marcos, public.recados to authenticated;
revoke execute on function public.carimba_recado() from public, anon, authenticated;
