-- 037 — Direcionamento por profissional em quatro respostas curtas (pedido da Daiane, 01/12/2026):
-- prioridade, como falar, o que evitar, quando avisar. O texto livre antigo (conteudo) continua como observações.
alter table public.briefings add column if not exists campos jsonb;
