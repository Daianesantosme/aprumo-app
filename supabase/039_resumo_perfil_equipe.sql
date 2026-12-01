-- 039 — Resumo do perfil comportamental para os profissionais (pedido da Daiane, 01/12/2026):
-- três respostas curtas que abrem a Visão geral. Sem termos do Eneagrama. Só admin escreve; equipe vinculada lê.
alter table public.perfil_equipe add column if not exists como_funciona text;
alter table public.perfil_equipe add column if not exists como_trabalhar text;
alter table public.perfil_equipe add column if not exists como_lidar text;
