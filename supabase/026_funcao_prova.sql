-- 026 — Função da prova (decisão da Daiane, 30/11/2026): alvo (macro), preparatória, prova-treino,
-- recuperação e vivência (prova leve, escolhida para viver e curtir, sem meta).
-- A prioridade A/B/C continua existindo e passa a ser derivada da função (A = alvo, B = preparatória, C = demais).
alter table public.provas add column if not exists funcao text
  check (funcao in ('alvo', 'preparatoria', 'treino', 'recuperacao', 'vivencia'));
update public.provas set funcao = case prioridade when 'A' then 'alvo' when 'B' then 'preparatoria' when 'C' then 'treino' end
  where funcao is null and prioridade is not null;

create or replace function public.sincroniza_prioridade() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.prioridade is distinct from old.prioridade and new.funcao is not distinct from old.funcao then
    new.funcao := case new.prioridade when 'A' then 'alvo' when 'B' then 'preparatoria' when 'C' then 'treino' end;
  elsif new.funcao is not null then
    new.prioridade := case new.funcao when 'alvo' then 'A' when 'preparatoria' then 'B' else 'C' end;
  elsif new.prioridade is not null then
    new.funcao := case new.prioridade when 'A' then 'alvo' when 'B' then 'preparatoria' when 'C' then 'treino' end;
  end if;
  return new;
end $$;
drop trigger if exists sincroniza_prioridade on public.provas;
create trigger sincroniza_prioridade before insert or update on public.provas for each row execute function public.sincroniza_prioridade();
revoke execute on function public.sincroniza_prioridade() from public, anon, authenticated;

-- Catálogo: distâncias informadas pela Daiane (metodologia de 30/11/2026)
insert into public.provas_distancias (catalogo_id, nome, km, dplus, fonte, ordem)
select id, '42K', 42, null, 'informado pela Daiane (2027)', 4 from public.provas_catalogo where nome = 'WTR Floresta da Tijuca'
on conflict (catalogo_id, nome) do nothing;
update public.provas_distancias d set dplus = 4006, fonte = 'informado pela Daiane (2027)'
  from public.provas_catalogo c where c.id = d.catalogo_id and c.nome = 'WTR Agulhas Negras' and d.nome = 'Ultra' and d.dplus is null;
update public.provas_catalogo set distancias = 'Short 6k · Mid 13k · Long 21k · 42K' where nome = 'WTR Floresta da Tijuca';
