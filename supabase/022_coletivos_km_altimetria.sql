-- 022 — Treinos coletivos: quilometragem e altimetria opcionais.
alter table public.eventos add column if not exists distancia_km numeric check (distancia_km is null or distancia_km > 0);
alter table public.eventos add column if not exists altimetria_m integer check (altimetria_m is null or altimetria_m >= 0);
