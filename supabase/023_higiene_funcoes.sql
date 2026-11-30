-- 023 — Higiene apontada pelo Security Advisor (29/11/2026).
-- 1) Funções de gatilho não precisam ser chamadas por ninguém: tira o EXECUTE de anon/authenticated
--    (gatilhos continuam disparando normalmente).
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prorettype = 'trigger'::regtype
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;
-- 2) search_path fixo nas funções que não tinham.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname in ('toca_atualizado', 'try_uuid')
  loop
    execute format('alter function %s set search_path = public', f.sig);
  end loop;
end $$;
