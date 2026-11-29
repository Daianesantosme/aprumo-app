-- 010 — Marca da entrevista de perfil (o atleta vê o convite para agendar até ela acontecer)
alter table public.atletas add column if not exists entrevista_em date;
