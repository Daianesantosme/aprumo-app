-- 030 — Corrige a 029: faltou liberar a tabela de fotos para usuários logados (o RLS continua decidindo quem vê).
grant select, insert, delete on public.avaliacao_fotos to authenticated;
