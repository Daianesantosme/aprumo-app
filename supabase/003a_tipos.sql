-- =====================================================================
-- 003a — v0.2: novos valores de tipo (rodar ANTES do 003b, em execução separada)
-- =====================================================================
do $$ begin
  if exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
             where t.typname = 'area' and e.enumlabel = 'mental') then
    alter type public.area rename value 'mental' to 'mentoria';
  end if;
end $$;
alter type public.area add value if not exists 'planejamento';
alter type public.area add value if not exists 'perfil';
alter type public.area add value if not exists 'recuperacao';
alter type public.papel add value if not exists 'parceiro';
