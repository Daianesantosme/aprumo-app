-- 057 — A função "intervals" usa a chave de serviço; neste projeto as tabelas não dão esses direitos a ela por padrão
-- (mesmo caso da 054). Sem isto, a função não lê o ID do atleta nem os logins guardados.
grant select, insert, update, delete on public.intervals_tokens, public.intervals_oauth_estado to service_role;
grant select, update on public.atletas to service_role;
