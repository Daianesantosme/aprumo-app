-- 012 — Relógio e intervals.icu: o atleta informa o relógio e o ID do intervals.icu (fase 1 da sincronização).
alter table public.atletas add column if not exists relogio text;
alter table public.atletas add column if not exists intervals_id text;
alter table public.atletas drop constraint if exists atletas_intervals_id_fmt;
alter table public.atletas add constraint atletas_intervals_id_fmt check (intervals_id is null or intervals_id ~ '^i[0-9]{1,10}$');

create or replace function public.protege_atleta() returns trigger
language plpgsql set search_path = public as $$
declare
  base text[] := array['telefone','consentimento_lgpd_em','atualizado_em','perfil_atualizado_em'];
  editaveis text[] := array['nome','nascimento','sexo','cidade','modalidade','inicio_corrida','provas_alvo',
                            'treinador_nome','treinador_assessoria','treinador_contato','saude','relato_livre','categoria','relogio','intervals_id'];
  cadastro text[] := array['objetivo','historico','rotina','treino_atual','outros_profissionais','como_conheceu','status','cadastro_enviado_em'];
  livres text[];
begin
  new.atualizado_em := now();
  if current_user in ('authenticated','anon') and not eh_admin() then
    livres := base || editaveis;
    if old.status = 'pre_cadastro' then
      livres := livres || cadastro;
      if new.status not in ('pre_cadastro','em_analise') then
        raise exception 'O atleta só pode enviar o cadastro para análise.';
      end if;
      if new.status = 'em_analise' then new.cadastro_enviado_em := now(); end if;
    end if;
    if (to_jsonb(new) - livres) is distinct from (to_jsonb(old) - livres) then
      raise exception 'Somente a administração altera estes dados.';
    end if;
    if old.status <> 'pre_cadastro' and (to_jsonb(new) - base) is distinct from (to_jsonb(old) - base) then
      new.perfil_atualizado_em := now();
    end if;
  end if;
  return new;
end $$;
