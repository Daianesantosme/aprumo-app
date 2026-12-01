-- 035 — Comentários do atleta sobre a estratégia de prova (pedido da Daiane, 01/12/2026).
-- Na Alimentação, bloco Treino e prova: o atleta conta como foi (prova ou treino longo); a equipe lê.
create table if not exists public.prescricao_comentarios (
  id             uuid primary key default gen_random_uuid(),
  prescricao_id  uuid not null references public.prescricoes(id) on delete cascade,
  atleta_id      uuid not null references public.atletas(id) on delete cascade,
  data           date not null default current_date,
  evento         text,          -- qual prova ou treino (opcional)
  texto          text not null,
  autor_id       uuid default auth.uid(),
  criado_em      timestamptz not null default now()
);
create index if not exists prescricao_comentarios_presc on public.prescricao_comentarios(prescricao_id, data);
alter table public.prescricao_comentarios enable row level security;
drop policy if exists pcom_sel on public.prescricao_comentarios;
create policy pcom_sel on public.prescricao_comentarios for select
  using (eh_admin() or vinculado(atleta_id) or atleta_id = meu_atleta());
drop policy if exists pcom_ins on public.prescricao_comentarios;
create policy pcom_ins on public.prescricao_comentarios for insert
  with check ((atleta_id = meu_atleta() or eh_admin())
    and exists (select 1 from prescricoes p where p.id = prescricao_id and p.atleta_id = prescricao_comentarios.atleta_id));
drop policy if exists pcom_del on public.prescricao_comentarios;
create policy pcom_del on public.prescricao_comentarios for delete
  using (eh_admin() or autor_id = auth.uid());
grant select, insert, delete on public.prescricao_comentarios to authenticated;
