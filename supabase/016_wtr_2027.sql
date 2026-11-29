-- 016 — Calendário WTR 2027 (anunciado em 01/10/2026): 5 etapas com data.
--        Etapas de 2026 sem edição prevista em 2027 ficam ocultas na lista (continuam no catálogo).
update public.provas_catalogo set data_proxima = d.dt, ativo = true
  from (values ('WTR Floresta da Tijuca', date '2027-03-13'), ('WTR Arraial do Cabo', date '2027-05-01'),
               ('WTR Agulhas Negras', date '2027-06-26'), ('WTR Rota Vulcânica', date '2027-09-11'),
               ('WTR Campos do Jordão', date '2027-11-06')) as d(nome, dt)
 where provas_catalogo.nome = d.nome;
update public.provas_catalogo set ativo = false
 where nome in ('WTR Nova Lima', 'WTR Pipa', 'WTR Serra Pelada', 'WTR Serra do Mar');
