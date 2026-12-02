-- 046 — Planejamento, Pilar Mental e Identificação de perfil também podem ter um profissional (pedido da Daiane, 02/12/2026).
-- Uso: a Daiane entra com o e-mail profissional como especialista dessas áreas e deixa o login admin só para administrar.
-- O admin continua podendo tudo. O profissional precisa estar vinculado ao atleta na área.
--   planejamento → planejamento (planos e marcos), provas e direcionamento da equipe
--   perfil       → Perfil (Eneagrama: diagnosticos, perfil_atleta), questionários (leitura), Perfil para a equipe e direcionamento
--   mentoria     → relatórios da área (já coberto pelas regras de relatórios)

create or replace function public.vinculado_planejamento(p_atleta uuid) returns boolean
language sql stable security definer set search_path = public as $$ select vinculado_area(p_atleta, 'planejamento') $$;
create or replace function public.vinculado_perfil(p_atleta uuid) returns boolean
language sql stable security definer set search_path = public as $$ select vinculado_area(p_atleta, 'perfil') $$;

drop policy if exists planos_w on public.planos;
create policy planos_w on public.planos for all
  using (eh_admin() or vinculado_planejamento(atleta_id)) with check (eh_admin() or vinculado_planejamento(atleta_id));

drop policy if exists planos_marcos_w on public.planos_marcos;
create policy planos_marcos_w on public.planos_marcos for all
  using (exists (select 1 from public.planos p where p.id = plano_id
                 and (eh_admin() or vinculado_planejamento(p.atleta_id) or (p.atleta_id = meu_atleta() and p.visivel_atleta))))
  with check (exists (select 1 from public.planos p where p.id = plano_id
                 and (eh_admin() or vinculado_planejamento(p.atleta_id) or (p.atleta_id = meu_atleta() and p.visivel_atleta))));

drop policy if exists provas_w on public.provas;
create policy provas_w on public.provas for all
  using (eh_admin() or vinculado_planejamento(atleta_id)) with check (eh_admin() or vinculado_planejamento(atleta_id));

drop policy if exists briefings_sel on public.briefings;
create policy briefings_sel on public.briefings for select
  using (eh_admin() or vinculado_area(atleta_id, area) or vinculado_planejamento(atleta_id) or vinculado_perfil(atleta_id));
drop policy if exists briefings_w on public.briefings;
create policy briefings_w on public.briefings for all
  using (eh_admin() or vinculado_planejamento(atleta_id) or vinculado_perfil(atleta_id))
  with check (eh_admin() or vinculado_planejamento(atleta_id) or vinculado_perfil(atleta_id));

drop policy if exists pe_w on public.perfil_equipe;
create policy pe_w on public.perfil_equipe for all
  using (eh_admin() or vinculado_perfil(atleta_id) or vinculado_planejamento(atleta_id))
  with check (eh_admin() or vinculado_perfil(atleta_id) or vinculado_planejamento(atleta_id));

drop policy if exists diag_all on public.diagnosticos;
create policy diag_all on public.diagnosticos for all
  using (eh_admin() or vinculado_perfil(atleta_id)) with check (eh_admin() or vinculado_perfil(atleta_id));

drop policy if exists pa2_sel on public.perfil_atleta;
create policy pa2_sel on public.perfil_atleta for select using (eh_admin() or meu_atleta() = atleta_id or vinculado_perfil(atleta_id));
drop policy if exists pa2_w on public.perfil_atleta;
create policy pa2_w on public.perfil_atleta for all
  using (eh_admin() or vinculado_perfil(atleta_id)) with check (eh_admin() or vinculado_perfil(atleta_id));

drop policy if exists qr_sel on public.questionario_respostas;
create policy qr_sel on public.questionario_respostas for select using (eh_admin() or meu_atleta() = atleta_id or vinculado_perfil(atleta_id));
