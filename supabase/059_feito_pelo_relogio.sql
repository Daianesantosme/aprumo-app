-- 059 · Treino marcado como feito pelo relógio (Daiane, 27/12/2026)
-- A função "intervals" marca como feito o treino do dia quando o relógio sincroniza a atividade correspondente
-- (corrida ↔ treino de corrida; musculação ↔ força). Marca só o que ninguém marcou ainda.
-- feito_origem: 'relogio' = marcado pelo relógio; 'desmarcado' = o atleta desfez a marcação do relógio (não marca de novo).

alter table public.sessoes_treino add column if not exists feito_origem text;
alter table public.sessoes_treino drop constraint if exists sessoes_treino_feito_origem_check;
alter table public.sessoes_treino add constraint sessoes_treino_feito_origem_check check (feito_origem in ('relogio', 'desmarcado'));

create or replace function public.protege_sessao() returns trigger
language plpgsql set search_path = public as $$
begin
  -- a função do relógio (service_role) e o banco passam direto; só quem está no app tem as travas abaixo
  if current_user not in ('authenticated','anon') then return new; end if;
  if not pode_lancar_treino(old.atleta_id) then
    if (to_jsonb(new) - 'feito' - 'adaptado' - 'adaptacao_tipo' - 'comentario_atleta' - 'adaptacao_ok' - 'feito_km' - 'feito_tempo_s' - 'feito_origem')
       is distinct from (to_jsonb(old) - 'feito' - 'adaptado' - 'adaptacao_tipo' - 'comentario_atleta' - 'adaptacao_ok' - 'feito_km' - 'feito_tempo_s' - 'feito_origem') then
      raise exception 'Você pode marcar o treino como feito, adaptado ou não feito e comentar; a prescrição é do treinador.';
    end if;
    -- a avaliação da adaptação é da equipe: o atleta não marca; se ele muda a adaptação, ela volta para "a avaliar"
    if new.adaptacao_ok is distinct from old.adaptacao_ok
       or new.adaptado is distinct from old.adaptado or new.adaptacao_tipo is distinct from old.adaptacao_tipo or new.comentario_atleta is distinct from old.comentario_atleta then
      new.adaptacao_ok := null;
    end if;
  end if;
  -- quem está no app mexeu na marcação: deixa de ser "do relógio"; se desfez a do relógio, o relógio não marca de novo
  if new.feito is distinct from old.feito or new.adaptado is distinct from old.adaptado then
    new.feito_origem := case when old.feito_origem = 'relogio' and new.feito is null then 'desmarcado' else null end;
  else
    new.feito_origem := old.feito_origem;
  end if;
  return new;
end $$;
revoke execute on function public.protege_sessao() from public, anon, authenticated;

grant select, update on public.sessoes_treino to service_role;
