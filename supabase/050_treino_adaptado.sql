-- 050 — Treino adaptado (pedido da Daiane, 06/12/2026). O atleta marca cada treino como feito, adaptado
-- (fez outra coisa; conta o que fez e por quê) ou não feito (com a justificativa). Adaptado = feito true + adaptado true.
-- A justificativa e a adaptação ficam em comentario_atleta.
alter table public.sessoes_treino add column if not exists adaptado boolean not null default false;

-- O atleta (não autoprescrito) agora marca feito, adaptado e comenta; o resto continua sendo do treinador.
create or replace function public.protege_sessao() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated','anon') and not pode_lancar_treino(old.atleta_id) then
    if (to_jsonb(new) - 'feito' - 'adaptado' - 'comentario_atleta') is distinct from (to_jsonb(old) - 'feito' - 'adaptado' - 'comentario_atleta') then
      raise exception 'Você pode marcar o treino como feito, adaptado ou não feito e comentar; a prescrição é do treinador.';
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.protege_sessao() from public, anon, authenticated;
