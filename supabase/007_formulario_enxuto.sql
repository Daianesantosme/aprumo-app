-- 007 — Formulário do atleta enxuto: início na corrida e relato livre
alter table public.atletas add column if not exists inicio_corrida date;   -- mês/ano em que começou a correr
alter table public.atletas add column if not exists relato_livre text;     -- "algo que gostaria de nos contar"

create or replace function public.protege_atleta() returns trigger
language plpgsql set search_path = public as $$
declare livres text[] := array['telefone','consentimento_lgpd_em','atualizado_em'];
begin
  new.atualizado_em := now();
  if current_user in ('authenticated','anon') and not eh_admin() then
    if old.status = 'pre_cadastro' then
      livres := livres || array['nome','nascimento','sexo','cidade','modalidade','objetivo','provas_alvo','historico',
                                'saude','rotina','treino_atual','treinador_nome','treinador_assessoria','treinador_contato',
                                'outros_profissionais','como_conheceu','categoria','status','cadastro_enviado_em',
                                'inicio_corrida','relato_livre'];
      if new.status not in ('pre_cadastro','em_analise') then
        raise exception 'O atleta só pode enviar o cadastro para análise.';
      end if;
      if new.status = 'em_analise' then new.cadastro_enviado_em := now(); end if;
    end if;
    if (to_jsonb(new) - livres) is distinct from (to_jsonb(old) - livres) then
      raise exception 'Somente a administração altera estes dados.';
    end if;
  end if;
  return new;
end $$;
