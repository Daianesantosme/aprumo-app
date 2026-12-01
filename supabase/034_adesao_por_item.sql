-- 034 — Adesão por item (pedido da Daiane, 01/12/2026): na alimentação o atleta marca cada refeição do dia,
-- não o dia inteiro. item = posição da refeição na prescrição; nulo = marcação do dia (exercícios do fisio).
alter table public.prescricao_registros add column if not exists item int;
alter table public.prescricao_registros drop constraint if exists prescricao_registros_prescricao_id_data_key;
create unique index if not exists prescricao_registros_unico on public.prescricao_registros (prescricao_id, data, coalesce(item, -1));
