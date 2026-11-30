-- 028 — Marcos do planejamento (pedido da Daiane, 30/11/2026): o atleta marca o que já fez no
-- calendário do planejamento e vê o próprio avanço. Cada item do calendário mês a mês vira um marco;
-- a chave é o mês + o texto do item (se o texto mudar, o item volta a aparecer como não feito).
create table if not exists public.planos_marcos (
  plano_id  uuid not null references public.planos(id) on delete cascade,
  chave     text not null,
  feito_em  timestamptz not null default now(),
  feito_por uuid default auth.uid(),
  primary key (plano_id, chave)
);
alter table public.planos_marcos enable row level security;

-- Vê: quem vê o planejamento (admin, equipe vinculada, atleta quando o plano está visível).
drop policy if exists planos_marcos_sel on public.planos_marcos;
create policy planos_marcos_sel on public.planos_marcos for select using (
  exists (select 1 from public.planos p where p.id = plano_id
          and (eh_admin() or vinculado(p.atleta_id) or (p.atleta_id = meu_atleta() and p.visivel_atleta))));

-- Marca e desmarca: a admin e o próprio atleta (no plano visível para ele). A equipe só lê.
drop policy if exists planos_marcos_w on public.planos_marcos;
create policy planos_marcos_w on public.planos_marcos for all
  using (exists (select 1 from public.planos p where p.id = plano_id
                 and (eh_admin() or (p.atleta_id = meu_atleta() and p.visivel_atleta))))
  with check (exists (select 1 from public.planos p where p.id = plano_id
                 and (eh_admin() or (p.atleta_id = meu_atleta() and p.visivel_atleta))));

grant select, insert, update, delete on public.planos_marcos to authenticated;
