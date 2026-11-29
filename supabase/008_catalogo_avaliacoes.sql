-- =====================================================================
-- 008 — Catálogo de provas (seleção rápida) e avaliação física (7 dobras)
-- =====================================================================

create table if not exists public.provas_catalogo (
  id            uuid primary key default gen_random_uuid(),
  nome          text not null unique,
  local         text,
  distancias    text,          -- ex.: "21k · 42k"
  modalidade    text check (modalidade in ('asfalto','trail','ambos')),
  data_proxima  date,          -- próxima edição (a admin preenche/atualiza)
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now()
);
alter table public.provas_catalogo enable row level security;
drop policy if exists pc_sel on public.provas_catalogo;
create policy pc_sel on public.provas_catalogo for select using (eh_membro());
drop policy if exists pc_w on public.provas_catalogo;
create policy pc_w on public.provas_catalogo for all using (eh_admin()) with check (eh_admin());

-- Lista inicial só com nomes, locais e distâncias. Datas ficam em branco até a admin conferir.
insert into public.provas_catalogo (nome, local, distancias, modalidade) values
  ('Maratona do Rio', 'Rio de Janeiro/RJ', '5k · 10k · 21k · 42k', 'asfalto'),
  ('Meia Maratona Internacional do Rio', 'Rio de Janeiro/RJ', '21k', 'asfalto'),
  ('Maratona Internacional de São Paulo', 'São Paulo/SP', '42k', 'asfalto'),
  ('Corrida Internacional de São Silvestre', 'São Paulo/SP', '15k', 'asfalto'),
  ('Paraty Brazil by UTMB', 'Paraty/RJ', '25k · 53k · 108k', 'trail'),
  ('XTerra Ilhabela', 'Ilhabela/SP', '21k · 50k · 80k', 'trail'),
  ('XTerra Costa Verde', 'Ilha Grande/RJ', '21k', 'trail'),
  ('XC Run Búzios', 'Búzios/RJ', '42k', 'trail'),
  ('WTR Serra do Mar', 'Serra do Mar', 'Mid · Ultra', 'trail'),
  ('K42 Brasil', 'Bombinhas/SC', '21k · 42k', 'trail')
on conflict (nome) do nothing;

create table if not exists public.avaliacoes_fisicas (
  id             uuid primary key default gen_random_uuid(),
  atleta_id      uuid not null references public.atletas(id) on delete cascade,
  data           date not null default current_date,
  avaliador_id   uuid references public.perfis(id) on delete set null,
  avaliador_nome text,
  peso_kg        numeric, altura_cm numeric,
  triceps numeric, subescapular numeric, peitoral numeric, axilar_media numeric,
  suprailiaca numeric, abdominal numeric, coxa numeric,           -- dobras em mm (protocolo de 7 dobras)
  cintura_cm numeric, quadril_cm numeric,
  observacoes    text,
  criado_em      timestamptz not null default now()
);
create index if not exists af_atleta on public.avaliacoes_fisicas(atleta_id, data desc);

create or replace function public.carimba_avaliacao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.avaliador_id := auth.uid();
  new.avaliador_nome := (select nome from perfis where id = auth.uid());
  return new;
end $$;
drop trigger if exists carimba_avaliacao on public.avaliacoes_fisicas;
create trigger carimba_avaliacao before insert on public.avaliacoes_fisicas
  for each row execute function public.carimba_avaliacao();

alter table public.avaliacoes_fisicas enable row level security;
drop policy if exists af_sel on public.avaliacoes_fisicas;
create policy af_sel on public.avaliacoes_fisicas for select
  using (eh_admin() or vinculado(atleta_id) or atleta_id = meu_atleta());
drop policy if exists af_ins on public.avaliacoes_fisicas;
create policy af_ins on public.avaliacoes_fisicas for insert
  with check (eh_admin() or vinculado_area(atleta_id, 'nutri') or vinculado_area(atleta_id, 'fisio'));
drop policy if exists af_del on public.avaliacoes_fisicas;
create policy af_del on public.avaliacoes_fisicas for delete using (eh_admin() or avaliador_id = auth.uid());

revoke all on public.provas_catalogo, public.avaliacoes_fisicas from anon;
grant select, insert, update, delete on public.provas_catalogo, public.avaliacoes_fisicas to authenticated;
