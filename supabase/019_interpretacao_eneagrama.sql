-- 019: material de interpretação dos questionários (só a admin lê).
-- O conteúdo (nomes, características, "investigar também") é inserido direto no banco, fora do repositório.
create table if not exists public.eneagrama_tipos (
  perfil          int primary key check (perfil between 1 and 9),
  nome            text not null default '',   -- nome do tipo (Riso-Hudson)
  caracteristicas text not null default '',   -- três traços principais
  resumo          text not null default '',   -- leitura resumida (paixão, foco)
  investigar      int[] not null default '{}' -- tipos para investigar também
);
alter table public.eneagrama_tipos enable row level security;
drop policy if exists et_all on public.eneagrama_tipos;
create policy et_all on public.eneagrama_tipos for all using (eh_admin()) with check (eh_admin());
revoke all on public.eneagrama_tipos from anon;
grant select, insert, update, delete on public.eneagrama_tipos to authenticated;
