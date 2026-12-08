-- 053 — Treino adaptado avaliado pela equipe e alertas pelo padrão de adesão (Daiane, 08/12/2026).
-- O atleta diz se fez mais, menos ou diferente do previsto. A adaptação só conta como feita depois que o treinador
-- (ou a admin) diz que faz sentido; até lá fica "a avaliar" e sai da conta de treinos feitos.
alter table public.sessoes_treino add column if not exists adaptacao_tipo text check (adaptacao_tipo is null or adaptacao_tipo in ('mais','menos','diferente'));
alter table public.sessoes_treino add column if not exists adaptacao_ok boolean;

create or replace function public.protege_sessao() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated','anon') and not pode_lancar_treino(old.atleta_id) then
    if (to_jsonb(new) - 'feito' - 'adaptado' - 'adaptacao_tipo' - 'comentario_atleta' - 'adaptacao_ok')
       is distinct from (to_jsonb(old) - 'feito' - 'adaptado' - 'adaptacao_tipo' - 'comentario_atleta' - 'adaptacao_ok') then
      raise exception 'Você pode marcar o treino como feito, adaptado ou não feito e comentar; a prescrição é do treinador.';
    end if;
    -- a avaliação da adaptação é da equipe: o atleta não marca; se ele muda a adaptação, ela volta para "a avaliar"
    if new.adaptacao_ok is distinct from old.adaptacao_ok
       or new.adaptado is distinct from old.adaptado or new.adaptacao_tipo is distinct from old.adaptacao_tipo or new.comentario_atleta is distinct from old.comentario_atleta then
      new.adaptacao_ok := null;
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.protege_sessao() from public, anon, authenticated;
