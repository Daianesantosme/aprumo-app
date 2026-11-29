-- =====================================================================
-- 006 — Auto-cadastro do atleta (convite → atleta preenche → admin aprova)
--       e Perfil para a equipe (espelha a Ficha Técnica da Daiane)
-- =====================================================================

-- Status do atleta: pre_cadastro (convidado) → em_analise (preencheu) → ativo
alter table public.atletas drop constraint if exists atletas_status_check;
alter table public.atletas add constraint atletas_status_check
  check (status in ('pre_cadastro','em_analise','ativo','pausado','encerrado'));

-- Campos que o atleta preenche
alter table public.atletas add column if not exists provas_alvo text;     -- provas que quer fazer (nome, data, distância)
alter table public.atletas add column if not exists saude text;           -- lesões, dores, cirurgias, condições
alter table public.atletas add column if not exists treino_atual text;    -- como treina hoje
alter table public.atletas add column if not exists como_conheceu text;
alter table public.atletas add column if not exists cadastro_enviado_em timestamptz;
alter table public.atletas add column if not exists aprovado_em timestamptz;

-- O atleta só edita a própria ficha enquanto está em pré-cadastro
create or replace function public.protege_atleta() returns trigger
language plpgsql set search_path = public as $$
declare livres text[] := array['telefone','consentimento_lgpd_em','atualizado_em'];
begin
  new.atualizado_em := now();
  if current_user in ('authenticated','anon') and not eh_admin() then
    if old.status = 'pre_cadastro' then
      livres := livres || array['nome','nascimento','sexo','cidade','modalidade','objetivo','provas_alvo','historico',
                                'saude','rotina','treino_atual','treinador_nome','treinador_assessoria','treinador_contato',
                                'outros_profissionais','como_conheceu','categoria','status','cadastro_enviado_em'];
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

-- Perfil para a equipe (seções da Ficha Técnica). Instruções por profissional = briefings.
create table if not exists public.perfil_equipe (
  atleta_id              uuid primary key references public.atletas(id) on delete cascade,
  foco_predominante      text,
  estagio_consciencia    text,
  pacote_recomendado     text,
  contexto               text,
  perfil_comportamental  text,
  pontos_atencao         text,
  proximos_passos        text,
  atualizado_em          timestamptz not null default now()
);
alter table public.perfil_equipe enable row level security;
drop policy if exists pe_sel on public.perfil_equipe;
create policy pe_sel on public.perfil_equipe for select using (eh_admin() or vinculado(atleta_id));
drop policy if exists pe_w on public.perfil_equipe;
create policy pe_w on public.perfil_equipe for all using (eh_admin()) with check (eh_admin());
drop trigger if exists toca_pe on public.perfil_equipe;
create trigger toca_pe before update on public.perfil_equipe for each row execute function public.toca_atualizado();

revoke all on public.perfil_equipe from anon;
grant select, insert, update, delete on public.perfil_equipe to authenticated;
