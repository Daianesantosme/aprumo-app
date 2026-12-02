-- 049 — Exercícios por dia de treino (pedido da Daiane, 02/12/2026): o treinador edita um dia e monta a lista de
-- exercícios (biblioteca com vídeo ou "Outro" com link), com séries, repetições ou tempo, carga e observação.
-- [{nome, series, reps, carga, obs, video}]. As regras de acesso são as mesmas de sessoes_treino.
alter table public.sessoes_treino add column if not exists exercicios jsonb not null default '[]';
