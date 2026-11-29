-- =====================================================================
-- 003b — v0.2: produtos e pacotes, direitos, parceiro externo,
--        treinos coletivos, Eneagrama estruturado
-- =====================================================================

-- Utilitário: converte texto em uuid sem quebrar
create or replace function public.try_uuid(t text) returns uuid
language plpgsql immutable as $$
begin return t::uuid; exception when others then return null; end $$;

-- Membro ativo (qualquer papel liberado)
create or replace function public.eh_membro() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfis where id = auth.uid() and papel <> 'pendente' and ativo);
$$;

-- ---------------------------------------------------------------------
-- Ficha: campos novos
-- ---------------------------------------------------------------------
alter table public.atletas add column if not exists indicado_por text;
alter table public.atletas add column if not exists outros_profissionais text;

-- ---------------------------------------------------------------------
-- Produtos (pacotes e avulsos) e o que cada atleta contratou
-- ---------------------------------------------------------------------
create table if not exists public.produtos (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null,
  tipo       text not null check (tipo in ('pacote','avulso')),
  descricao  text,
  preco      numeric,
  direitos   text[] not null default '{}',
  ativo      boolean not null default true,
  ordem      integer not null default 0,
  criado_em  timestamptz not null default now(),
  constraint direitos_validos check (direitos <@ array['planejamento','mentoria','perfil','treino','fisio','nutri','sono','recuperacao','coletivo']::text[])
);

create table if not exists public.atleta_produtos (
  id          uuid primary key default gen_random_uuid(),
  atleta_id   uuid not null references public.atletas(id) on delete cascade,
  produto_id  uuid not null references public.produtos(id) on delete restrict,
  inicio      date not null default current_date,
  fim         date,
  observacao  text,
  criado_em   timestamptz not null default now()
);
create index if not exists ap_atleta on public.atleta_produtos(atleta_id);

create or replace function public.direitos(p_atleta uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct d order by d), '{}')
    from atleta_produtos ap
    join produtos p on p.id = ap.produto_id
    cross join lateral unnest(p.direitos) d
   where ap.atleta_id = p_atleta
     and ap.inicio <= current_date and (ap.fim is null or ap.fim >= current_date)
     and (eh_admin() or meu_atleta() = p_atleta or vinculado(p_atleta));
$$;

-- Só vincula profissional se o atleta contratou a área e o profissional é dela
create or replace function public.checa_vinculo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from perfis where id = new.profissional_id and papel = 'profissional' and area = new.area) then
    raise exception 'O profissional escolhido não é da área %.', new.area;
  end if;
  if new.ativo and not (new.area::text = any (direitos(new.atleta_id))) then
    raise exception 'Este atleta não tem o serviço % contratado. Adicione o produto na aba Serviços antes de vincular.', new.area;
  end if;
  return new;
end $$;
drop trigger if exists checa_vinculo on public.vinculos;
create trigger checa_vinculo before insert on public.vinculos
  for each row execute function public.checa_vinculo();

-- ---------------------------------------------------------------------
-- Identificação de perfil (Eneagrama) — método da Daiane
-- ---------------------------------------------------------------------
alter table public.diagnosticos add column if not exists investigando text;       -- resultado "Investigando a Personalidade"
alter table public.diagnosticos add column if not exists riso_hudson text;        -- Grupos I e II
alter table public.diagnosticos add column if not exists hipoteses text;          -- 4 possibilidades entre os 27 subtipos
alter table public.diagnosticos add column if not exists auto_observacao_inicio date;
alter table public.diagnosticos add column if not exists devolutiva_data date;
alter table public.diagnosticos add column if not exists contratipo boolean;
alter table public.diagnosticos add column if not exists eixo_prova text;         -- comportamento em prova e sob fadiga
alter table public.diagnosticos add column if not exists eixo_treino text;        -- relação com treino
alter table public.diagnosticos add column if not exists eixo_vinculo text;       -- ego, comparação, vínculo com treinador
alter table public.diagnosticos add column if not exists eixo_risco text;         -- risco de lesão e esgotamento
alter table public.diagnosticos add column if not exists eixo_adesao text;        -- adesão a nutrição e prevenção

-- ---------------------------------------------------------------------
-- Parceiro externo (acesso restrito: resumo + provas; envia atualizações)
-- ---------------------------------------------------------------------
alter table public.convites drop constraint if exists convites_papel_check;
alter table public.convites add constraint convites_papel_check check (papel in ('admin','profissional','parceiro'));

create table if not exists public.parceiros_atleta (
  id             uuid primary key default gen_random_uuid(),
  atleta_id      uuid not null references public.atletas(id) on delete cascade,
  parceiro_id    uuid not null references public.perfis(id) on delete cascade,
  resumo         text not null default '',
  ativo          boolean not null default true,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  unique (atleta_id, parceiro_id)
);

create or replace function public.parceiro_de(p_atleta uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from parceiros_atleta pa join perfis p on p.id = pa.parceiro_id
                  where pa.atleta_id = p_atleta and pa.parceiro_id = auth.uid() and pa.ativo
                    and p.papel = 'parceiro' and p.ativo);
$$;

create or replace function public.parceiro_painel()
returns table (atleta_id uuid, nome text, resumo text, atualizado_em timestamptz, provas jsonb)
language sql stable security definer set search_path = public as $$
  select a.id, a.nome, pa.resumo, pa.atualizado_em,
         coalesce((select jsonb_agg(jsonb_build_object('nome', pr.nome, 'data', pr.data, 'distancia_km', pr.distancia_km, 'prioridade', pr.prioridade) order by pr.data)
                     from provas pr where pr.atleta_id = a.id and (pr.data is null or pr.data >= current_date)), '[]'::jsonb)
    from parceiros_atleta pa join atletas a on a.id = pa.atleta_id
   where pa.parceiro_id = auth.uid() and pa.ativo
     and exists (select 1 from perfis where id = auth.uid() and papel = 'parceiro' and ativo)
   order by a.nome;
$$;

create table if not exists public.atualizacoes_parceiro (
  id             uuid primary key default gen_random_uuid(),
  atleta_id      uuid not null references public.atletas(id) on delete cascade,
  parceiro_id    uuid references public.perfis(id) on delete set null,
  parceiro_nome  text,
  texto          text not null,
  caminho        text unique,
  link           text,
  lido_em        timestamptz,
  criado_em      timestamptz not null default now()
);

create or replace function public.carimba_atualizacao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.parceiro_id := auth.uid();
    new.parceiro_nome := (select nome from perfis where id = auth.uid());
    if not eh_admin() then new.lido_em := null; end if;
  elsif not eh_admin() then
    raise exception 'Somente a administração altera atualizações.';
  end if;
  return new;
end $$;
drop trigger if exists carimba_atualizacao on public.atualizacoes_parceiro;
create trigger carimba_atualizacao before insert or update on public.atualizacoes_parceiro
  for each row execute function public.carimba_atualizacao();

drop trigger if exists toca_parceiro on public.parceiros_atleta;
create trigger toca_parceiro before update on public.parceiros_atleta for each row execute function public.toca_atualizado();

-- ---------------------------------------------------------------------
-- Treinos coletivos (eventos temáticos com data marcada)
-- ---------------------------------------------------------------------
create table if not exists public.eventos (
  id             uuid primary key default gen_random_uuid(),
  titulo         text not null,
  tema           text,
  data           date not null,
  hora           time,
  local          text,
  descricao      text,
  condutor_id    uuid references public.perfis(id) on delete set null,
  condutor_nome  text,
  vagas          integer check (vagas is null or vagas > 0),
  publicado      boolean not null default true,
  criado_em      timestamptz not null default now()
);

create table if not exists public.inscricoes (
  evento_id  uuid not null references public.eventos(id) on delete cascade,
  atleta_id  uuid not null references public.atletas(id) on delete cascade,
  status     text not null default 'confirmado' check (status in ('confirmado','cancelado')),
  presente   boolean,
  criado_em  timestamptz not null default now(),
  primary key (evento_id, atleta_id)
);

create or replace function public.conduz(p_evento uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from eventos where id = p_evento and condutor_id = auth.uid());
$$;

create or replace function public.vagas_restantes(p_evento uuid) returns integer
language sql stable security definer set search_path = public as $$
  select case when e.vagas is null then null
              else e.vagas - (select count(*) from inscricoes i where i.evento_id = e.id and i.status = 'confirmado')::int end
    from eventos e where e.id = p_evento and eh_membro();
$$;

create or replace function public.lista_inscritos(p_evento uuid)
returns table (atleta_id uuid, nome text, status text, presente boolean)
language sql stable security definer set search_path = public as $$
  select i.atleta_id, a.nome, i.status, i.presente
    from inscricoes i join atletas a on a.id = i.atleta_id
   where i.evento_id = p_evento and (eh_admin() or conduz(p_evento))
   order by i.status, a.nome;
$$;

create or replace function public.regras_inscricao() returns trigger
language plpgsql security definer set search_path = public as $$
declare v integer; ocupadas integer;
begin
  if tg_op = 'UPDATE' and not eh_admin() then
    if conduz(new.evento_id) and new.atleta_id is distinct from meu_atleta() then
      if new.status is distinct from old.status then raise exception 'Quem conduz só marca presença.'; end if;
    else
      if new.presente is distinct from old.presente then raise exception 'Presença é marcada por quem conduz.'; end if;
    end if;
    if new.evento_id is distinct from old.evento_id or new.atleta_id is distinct from old.atleta_id then
      raise exception 'Operação não permitida.';
    end if;
  end if;
  if new.status = 'confirmado' and (tg_op = 'INSERT' or old.status <> 'confirmado') then
    select vagas into v from eventos where id = new.evento_id;
    if v is not null then
      select count(*) into ocupadas from inscricoes where evento_id = new.evento_id and status = 'confirmado' and atleta_id <> new.atleta_id;
      if ocupadas >= v then raise exception 'Evento lotado.'; end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists regras_inscricao on public.inscricoes;
create trigger regras_inscricao before insert or update on public.inscricoes
  for each row execute function public.regras_inscricao();

-- ---------------------------------------------------------------------
-- Row Level Security das tabelas novas
-- ---------------------------------------------------------------------
alter table public.produtos              enable row level security;
alter table public.atleta_produtos       enable row level security;
alter table public.parceiros_atleta      enable row level security;
alter table public.atualizacoes_parceiro enable row level security;
alter table public.eventos               enable row level security;
alter table public.inscricoes            enable row level security;

drop policy if exists produtos_sel on public.produtos;
create policy produtos_sel on public.produtos for select using (eh_membro());
drop policy if exists produtos_w on public.produtos;
create policy produtos_w on public.produtos for all using (eh_admin()) with check (eh_admin());

drop policy if exists ap_sel on public.atleta_produtos;
create policy ap_sel on public.atleta_produtos for select using (eh_admin() or atleta_id = meu_atleta());
drop policy if exists ap_w on public.atleta_produtos;
create policy ap_w on public.atleta_produtos for all using (eh_admin()) with check (eh_admin());

drop policy if exists pa_sel on public.parceiros_atleta;
create policy pa_sel on public.parceiros_atleta for select using (eh_admin() or (parceiro_id = auth.uid() and ativo));
drop policy if exists pa_w on public.parceiros_atleta;
create policy pa_w on public.parceiros_atleta for all using (eh_admin()) with check (eh_admin());

drop policy if exists up_sel on public.atualizacoes_parceiro;
create policy up_sel on public.atualizacoes_parceiro for select using (eh_admin() or parceiro_id = auth.uid());
drop policy if exists up_ins on public.atualizacoes_parceiro;
create policy up_ins on public.atualizacoes_parceiro for insert with check (eh_admin() or parceiro_de(atleta_id));
drop policy if exists up_upd on public.atualizacoes_parceiro;
create policy up_upd on public.atualizacoes_parceiro for update using (eh_admin());
drop policy if exists up_del on public.atualizacoes_parceiro;
create policy up_del on public.atualizacoes_parceiro for delete using (eh_admin());

drop policy if exists ev_sel on public.eventos;
create policy ev_sel on public.eventos for select
  using (eh_admin() or condutor_id = auth.uid() or (publicado and meu_atleta() is not null));
drop policy if exists ev_w on public.eventos;
create policy ev_w on public.eventos for all using (eh_admin()) with check (eh_admin());

drop policy if exists in_sel on public.inscricoes;
create policy in_sel on public.inscricoes for select
  using (eh_admin() or atleta_id = meu_atleta() or conduz(evento_id));
drop policy if exists in_ins on public.inscricoes;
create policy in_ins on public.inscricoes for insert
  with check (eh_admin() or (atleta_id = meu_atleta() and 'coletivo' = any (direitos(atleta_id))
              and exists (select 1 from eventos e where e.id = evento_id and e.publicado and e.data >= current_date)));
drop policy if exists in_upd on public.inscricoes;
create policy in_upd on public.inscricoes for update
  using (eh_admin() or atleta_id = meu_atleta() or conduz(evento_id));
drop policy if exists in_del on public.inscricoes;
create policy in_del on public.inscricoes for delete using (eh_admin());

-- ---------------------------------------------------------------------
-- Catálogo inicial (editável na tela Produtos)
-- ---------------------------------------------------------------------
insert into public.produtos (nome, tipo, descricao, direitos, ordem)
select * from (values
  ('Piloto pro bono', 'pacote', 'Pacote da fase de testes: todos os serviços.', array['planejamento','mentoria','perfil','treino','fisio','nutri','sono','recuperacao','coletivo'], 1),
  ('Planejamento anual', 'avulso', 'Planejamento da temporada completa.', array['planejamento'], 10),
  ('Planejamento de prova', 'avulso', 'Estratégia para uma prova específica.', array['planejamento'], 11),
  ('Identificação de perfil (Eneagrama)', 'avulso', 'Identificação e devolutiva do perfil.', array['perfil'], 12),
  ('Sessão de fisioterapia', 'avulso', 'Atendimento com o fisioterapeuta parceiro.', array['fisio'], 13),
  ('Exame do sono', 'avulso', 'Avaliação de sono e miofuncional.', array['sono'], 14)
) v(nome, tipo, descricao, direitos, ordem)
where not exists (select 1 from public.produtos);

-- ---------------------------------------------------------------------
-- Arquivos: aceitar a pasta dos parceiros e evitar erro de conversão
-- ---------------------------------------------------------------------
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    execute $p$ drop policy if exists "aprumo_ler" on storage.objects $p$;
    execute $p$ create policy "aprumo_ler" on storage.objects for select to authenticated using (
      bucket_id = 'documentos' and (
        exists (select 1 from public.documentos d where d.caminho = storage.objects.name)
        or exists (select 1 from public.atualizacoes_parceiro u where u.caminho = storage.objects.name))) $p$;
    execute $p$ drop policy if exists "aprumo_enviar" on storage.objects $p$;
    execute $p$ create policy "aprumo_enviar" on storage.objects for insert to authenticated with check (
      bucket_id = 'documentos' and (
        public.eh_admin()
        or public.vinculado(public.try_uuid((storage.foldername(name))[1]))
        or public.meu_atleta() = public.try_uuid((storage.foldername(name))[1])
        or ((storage.foldername(name))[1] = 'parceiro' and public.parceiro_de(public.try_uuid((storage.foldername(name))[2]))))) $p$;
  end if;
end $$;

-- Permissões
revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from anon, public;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
