-- 058 — Registro manual do treino feito (Daiane, 16/12/2026): para quem grava só no Strava ou sem relógio ligado
-- direto ao intervals.icu (o intervals não repassa atividades vindas do Strava pela API). O atleta informa
-- distância e tempo ao marcar "Feito"; o app calcula o ritmo.
alter table public.sessoes_treino add column if not exists feito_km numeric check (feito_km is null or (feito_km > 0 and feito_km < 400));
alter table public.sessoes_treino add column if not exists feito_tempo_s integer check (feito_tempo_s is null or (feito_tempo_s > 0 and feito_tempo_s < 172800));

create or replace function public.protege_sessao() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated','anon') and not pode_lancar_treino(old.atleta_id) then
    if (to_jsonb(new) - 'feito' - 'adaptado' - 'adaptacao_tipo' - 'comentario_atleta' - 'adaptacao_ok' - 'feito_km' - 'feito_tempo_s')
       is distinct from (to_jsonb(old) - 'feito' - 'adaptado' - 'adaptacao_tipo' - 'comentario_atleta' - 'adaptacao_ok' - 'feito_km' - 'feito_tempo_s') then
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
