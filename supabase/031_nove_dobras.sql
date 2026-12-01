-- 031 — Avaliação física passa ao protocolo de 9 dobras (pedido da Daiane, 01/12/2026):
-- as 7 já existentes + bíceps e panturrilha medial. Em mm.
alter table public.avaliacoes_fisicas add column if not exists biceps numeric;
alter table public.avaliacoes_fisicas add column if not exists panturrilha numeric;
comment on column public.avaliacoes_fisicas.biceps is 'Dobra bicipital (mm) — protocolo de 9 dobras';
comment on column public.avaliacoes_fisicas.panturrilha is 'Dobra da panturrilha medial (mm) — protocolo de 9 dobras';
