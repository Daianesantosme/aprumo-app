-- 052 — Manual de Preenchimento (spec de 08/12/2026, Daiane).
-- 1) "Seu perfil" do atleta: 6 seções novas no perfil_atleta (as colunas antigas continuam e mudam só de rótulo no app).
alter table public.perfil_atleta add column if not exists quem_voce_e text;
alter table public.perfil_atleta add column if not exists forcas_esporte text;
alter table public.perfil_atleta add column if not exists pontos_cegos text;
alter table public.perfil_atleta add column if not exists como_treina_melhor text;
alter table public.perfil_atleta add column if not exists voce_na_prova text;
alter table public.perfil_atleta add column if not exists voce_temporada text;

-- 3) Leitura por fase da temporada, para a equipe (o atleta não lê perfil_equipe).
alter table public.perfil_equipe add column if not exists por_fase text;

-- 4) Matriz da temporada: lista de {fase, risco, como_aparece, conduta}. Só admin (diagnosticos já é só admin).
alter table public.diagnosticos add column if not exists matriz_temporada jsonb not null default '[]'::jsonb;

-- 6) Treino estruturado. plano_b fica no app: não vai para o relógio nem para a agenda.
alter table public.sessoes_treino add column if not exists titulo_curto text;
alter table public.sessoes_treino add column if not exists condicao text;
alter table public.sessoes_treino add column if not exists para_que_serve text;
alter table public.sessoes_treino add column if not exists aqueca text;
alter table public.sessoes_treino add column if not exists faca text;
alter table public.sessoes_treino add column if not exists volte text;
alter table public.sessoes_treino add column if not exists plano_b text;
alter table public.sessoes_treino add column if not exists depois text;
alter table public.sessoes_treino add column if not exists mudou text;
alter table public.sessoes_treino drop constraint if exists sessoes_treino_titulo_curto_len;
alter table public.sessoes_treino add constraint sessoes_treino_titulo_curto_len check (titulo_curto is null or char_length(titulo_curto) <= 30);

-- 5) História visível para o próprio atleta, sem o "por que importa" (importancia) e sem as anotações da equipe
-- (impacto, peso emocional, áreas). As tabelas continuam fechadas para o atleta; ele lê por esta função.
create or replace function public.minha_historia() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'resumo', (select h.resumo from historia_atleta h where h.atleta_id = meu_atleta()),
    'marcos', coalesce((select jsonb_agg(jsonb_build_object('tipo', m.tipo, 'quando', m.quando, 'titulo', m.titulo, 'descricao', m.descricao)
                                  order by m.ordem, m.quando, m.criado_em)
                          from historia_marcos m where m.atleta_id = meu_atleta()), '[]'::jsonb))
  where meu_atleta() is not null;
$$;
revoke execute on function public.minha_historia() from public, anon;
grant execute on function public.minha_historia() to authenticated;
