-- 027 — Marcas do atleta (pedido da Daiane, 30/11/2026): testes de 1 km e 3 km, melhores tempos de rua
-- (5, 10, 21, 42 km) com data e contexto, melhores provas de trail, UTMB Index/ITRA e frequência cardíaca.
-- Tudo opcional, autodeclarado, em um campo jsonb. O atleta edita no cadastro e no perfil.
alter table public.atletas add column if not exists marcas jsonb;
-- Marco zero: as marcas da primeira vez que foram informadas (no cadastro). Ninguém edita pelo app;
-- serve de base para acompanhar a evolução enquanto o atleta segue na Aprumo.
alter table public.atletas add column if not exists marcas_cadastro jsonb;

create or replace function public.protege_atleta() returns trigger
language plpgsql set search_path = public as $$
declare
  base text[] := array['telefone','consentimento_lgpd_em','atualizado_em','perfil_atualizado_em'];
  editaveis text[] := array['nome','nascimento','sexo','cidade','modalidade','inicio_corrida','provas_alvo',
                            'treinador_nome','treinador_assessoria','treinador_contato','saude','relato_livre','categoria','relogio','intervals_id',
                            'marcas'];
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
  if new.marcas is not null and old.marcas_cadastro is null then
    new.marcas_cadastro := new.marcas;
  end if;
  return new;
end $$;
