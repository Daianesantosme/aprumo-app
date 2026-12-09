-- 056 — O treinador vinculado também lança avaliação física (pedido da Daiane, 09/12/2026).
-- Antes: só admin, nutrição e fisioterapia. A tela já mostrava o formulário para o treino; agora o banco aceita.
-- Avaliação lançada continua sem edição (apagar e lançar de novo), por decisão da Daiane.
drop policy if exists af_ins on public.avaliacoes_fisicas;
create policy af_ins on public.avaliacoes_fisicas for insert
  with check (eh_admin() or vinculado_area(atleta_id, 'nutri') or vinculado_area(atleta_id, 'fisio') or vinculado_area(atleta_id, 'treino'));
