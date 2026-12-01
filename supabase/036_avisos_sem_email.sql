-- 036 — Avisos só no app (pedido da Daiane, 01/12/2026): o e-mail a cada aviso enchia a caixa de entrada.
-- O sino do app continua recebendo tudo. A função de envio fica guardada; para religar:
--   create trigger envia_aviso_email after insert on public.avisos for each row execute function public.envia_aviso_email();
drop trigger if exists envia_aviso_email on public.avisos;
