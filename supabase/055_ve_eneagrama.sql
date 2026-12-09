-- 055: permissão individual "vê o Eneagrama" (pedido da Daiane em 09/12/2026).
-- Um profissional marcado com ve_eneagrama lê, só leitura, o diagnóstico de Eneagrama (tipo, asa, subtipo,
-- nível, eixos, notas internas e matriz: o diagnóstico inteiro, por decisão da Daiane em 09/12/2026) e as respostas dos
-- questionários dos atletas a que está vinculado. Não edita nada.
-- Quem recebe a permissão é definido pela admin no banco (update perfis set ve_eneagrama = true ...);
-- nenhum nome fica neste arquivo.

alter table public.perfis add column if not exists ve_eneagrama boolean not null default false;

create or replace function public.eu_vejo_eneagrama() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfis where id = auth.uid() and ve_eneagrama and ativo and papel = 'profissional')
$$;

create or replace function public.pode_ver_eneagrama(p_atleta uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select eu_vejo_eneagrama() and vinculado(p_atleta)
$$;

grant execute on function public.eu_vejo_eneagrama() to authenticated;
grant execute on function public.pode_ver_eneagrama(uuid) to authenticated;

-- leitura do diagnóstico (políticas permissivas somam-se às existentes)
drop policy if exists diag_sel_eneagrama on public.diagnosticos;
create policy diag_sel_eneagrama on public.diagnosticos for select using (pode_ver_eneagrama(atleta_id));

-- leitura das respostas dos questionários
drop policy if exists qr_sel_eneagrama on public.questionario_respostas;
create policy qr_sel_eneagrama on public.questionario_respostas for select using (pode_ver_eneagrama(atleta_id));

-- chave de pontuação e descrição dos tipos, para a leitura dos questionários
drop policy if exists qc_sel_eneagrama on public.questionario_chave;
create policy qc_sel_eneagrama on public.questionario_chave for select using (eu_vejo_eneagrama());
drop policy if exists et_sel_eneagrama on public.eneagrama_tipos;
create policy et_sel_eneagrama on public.eneagrama_tipos for select using (eu_vejo_eneagrama());

-- o próprio profissional não pode se dar a permissão: só a admin altera ve_eneagrama
create or replace function public.protege_ve_eneagrama() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.ve_eneagrama is distinct from old.ve_eneagrama and auth.uid() is not null and not eh_admin() then
    new.ve_eneagrama := old.ve_eneagrama;
  end if;
  return new;
end $$;
drop trigger if exists protege_ve_eneagrama on public.perfis;
create trigger protege_ve_eneagrama before update on public.perfis
  for each row execute function public.protege_ve_eneagrama();
