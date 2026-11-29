-- 005 — Sexo (para a categoria CBAT por faixa etária)
alter table public.atletas add column if not exists sexo text check (sexo in ('F','M'));
