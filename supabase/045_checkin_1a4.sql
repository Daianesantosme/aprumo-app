-- 045 — Check-in: sono, energia e motivação de 1 a 4 (pedido do Ernesto, aprovado pela Daiane em 02/12/2026).
-- Escala par, sem ponto do meio: obriga a dizer se está mais para bom ou mais para ruim. Dor (0 a 10) e esforço (1 a 10) seguem iguais.
-- Em 02/12 havia 2 check-ins, nenhum com valor 5.
update public.checkins set sono = 4 where sono = 5;
update public.checkins set energia = 4 where energia = 5;
update public.checkins set motivacao = 4 where motivacao = 5;
alter table public.checkins drop constraint if exists checkins_sono_check;
alter table public.checkins drop constraint if exists checkins_energia_check;
alter table public.checkins drop constraint if exists checkins_motivacao_check;
alter table public.checkins add constraint checkins_sono_check check (sono between 1 and 4);
alter table public.checkins add constraint checkins_energia_check check (energia between 1 and 4);
alter table public.checkins add constraint checkins_motivacao_check check (motivacao between 1 and 4);
