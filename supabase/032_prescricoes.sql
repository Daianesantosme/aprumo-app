-- 032 — Prescrições de nutrição e fisioterapia (pedido da Daiane, 01/12/2026).
-- Cada profissional escolhe como prescrever: estruturado (itens), texto livre e/ou PDF (em documentos).
-- Veem: o atleta, a administração e toda a equipe vinculada. Escrevem: a admin e o profissional da área vinculado.
-- O atleta marca na semana os dias em que fez os exercícios do fisio (adesão).

alter table public.documentos drop constraint if exists documentos_tipo_check;
alter table public.documentos add constraint documentos_tipo_check
  check (tipo in ('planilha','dieta','exercicios','laudo','exame','relatorio','plano_prova','outro','diagnostico','ficha_tecnica'));

create table if not exists public.prescricoes (
  id            uuid primary key default gen_random_uuid(),
  atleta_id     uuid not null references public.atletas(id) on delete cascade,
  area          text not null check (area in ('nutri','fisio')),
  titulo        text not null,
  inicio        date not null default current_date,
  fim           date,
  ativa         boolean not null default true,
  texto         text,
  itens         jsonb,          -- fisio: [{nome,series,reps,carga,frequencia,obs,video}]; nutri: {refeicoes:[...], treino:{...}, suplementos:[...]}
  documento_id  uuid references public.documentos(id) on delete set null,
  autor_id      uuid default auth.uid(),
  autor_nome    text,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists prescricoes_atleta on public.prescricoes(atleta_id, area, ativa);
alter table public.prescricoes enable row level security;

create or replace function public.carimba_prescricao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.atualizado_em := now();
  if tg_op = 'INSERT' then
    new.autor_id := coalesce(auth.uid(), new.autor_id);
    new.autor_nome := coalesce((select nome from perfis where id = auth.uid()), new.autor_nome);
  else
    new.autor_id := old.autor_id; new.autor_nome := old.autor_nome; new.atleta_id := old.atleta_id; new.area := old.area;
  end if;
  return new;
end $$;
drop trigger if exists carimba_prescricao on public.prescricoes;
create trigger carimba_prescricao before insert or update on public.prescricoes for each row execute function public.carimba_prescricao();
revoke execute on function public.carimba_prescricao() from public, anon, authenticated;

drop policy if exists presc_sel on public.prescricoes;
create policy presc_sel on public.prescricoes for select
  using (eh_admin() or vinculado(atleta_id) or atleta_id = meu_atleta());
drop policy if exists presc_ins on public.prescricoes;
create policy presc_ins on public.prescricoes for insert
  with check (eh_admin() or vinculado_area(atleta_id, area::public.area));
drop policy if exists presc_upd on public.prescricoes;
create policy presc_upd on public.prescricoes for update
  using (eh_admin() or vinculado_area(atleta_id, area::public.area));
drop policy if exists presc_del on public.prescricoes;
create policy presc_del on public.prescricoes for delete
  using (eh_admin() or autor_id = auth.uid());
grant select, insert, update, delete on public.prescricoes to authenticated;

-- Adesão: um registro por dia em que o atleta fez a sessão de exercícios.
create table if not exists public.prescricao_registros (
  id             uuid primary key default gen_random_uuid(),
  prescricao_id  uuid not null references public.prescricoes(id) on delete cascade,
  atleta_id      uuid not null references public.atletas(id) on delete cascade,
  data           date not null,
  criado_em      timestamptz not null default now(),
  unique (prescricao_id, data)
);
alter table public.prescricao_registros enable row level security;
drop policy if exists preg_sel on public.prescricao_registros;
create policy preg_sel on public.prescricao_registros for select
  using (eh_admin() or vinculado(atleta_id) or atleta_id = meu_atleta());
drop policy if exists preg_ins on public.prescricao_registros;
create policy preg_ins on public.prescricao_registros for insert
  with check ((atleta_id = meu_atleta() or eh_admin())
    and exists (select 1 from prescricoes p where p.id = prescricao_id and p.atleta_id = prescricao_registros.atleta_id));
drop policy if exists preg_del on public.prescricao_registros;
create policy preg_del on public.prescricao_registros for delete
  using (atleta_id = meu_atleta() or eh_admin());
grant select, insert, delete on public.prescricao_registros to authenticated;

-- Avisos para a admin quando um profissional lança ou altera uma prescrição.
do $$ begin
  drop trigger if exists aviso_admin on public.prescricoes;
  create trigger aviso_admin after insert or update or delete on public.prescricoes
    for each row execute function public.registra_aviso();
end $$;

-- Rótulo e aba das prescrições nos avisos.
create or replace function public.registra_aviso() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  r_old jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
  v_atleta uuid; v_nome_atleta text; v_autor text; v_rotulo text; v_aba text; v_acao text; v_titulo text; v_detalhe text; v_link text;
  adm record;
begin
  if auth.uid() is null or eh_admin() then return null; end if;   -- manutenção e ações da própria admin
  if tg_op = 'UPDATE' and (r - 'atualizado_em' - 'perfil_atualizado_em' - 'lido_admin_em') = (r_old - 'atualizado_em' - 'perfil_atualizado_em' - 'lido_admin_em') then return null; end if;

  v_atleta := case when tg_table_name = 'atletas' then (r->>'id')::uuid else nullif(r->>'atleta_id', '')::uuid end;
  select nome into v_nome_atleta from atletas where id = v_atleta;
  select nome into v_autor from perfis where id = auth.uid();

  v_rotulo := case tg_table_name
    when 'relatorios' then 'Relatório' || coalesce(' de ' || case r->>'area' when 'fisio' then 'Fisioterapia' when 'nutri' then 'Nutrição' when 'sono' then 'Sono' when 'treino' then 'Treino' when 'recuperacao' then 'Recuperação' when 'mentoria' then 'Pilar Mental' when 'planejamento' then 'Planejamento' else r->>'area' end, '')
    when 'documentos' then 'Documento'
    when 'checkins' then 'Check-in'
    when 'planos' then 'Planejamento'
    when 'provas' then 'Prova'
    when 'briefings' then 'Direcionamento'
    when 'perfil_equipe' then 'Perfil para a equipe'
    when 'perfil_atleta' then 'Ficha rápida do atleta'
    when 'atletas' then 'Ficha do atleta'
    when 'questionario_respostas' then 'Questionário ' || coalesce(r->>'questionario', '')
    when 'inscricoes' then 'Inscrição em coletivo'
    when 'atualizacoes_parceiro' then 'Atualização de parceiro'
    when 'recados' then 'Recado no mural'
    when 'historia_atleta' then 'História do atleta'
    when 'historia_marcos' then 'Marco da história'
    when 'semanas_treino' then 'Semana de treino'
    when 'sessoes_treino' then 'Sessão de treino'
    when 'avaliacoes_fisicas' then 'Avaliação física'
    when 'prescricoes' then 'Prescrição de ' || case r->>'area' when 'nutri' then 'Nutrição' when 'fisio' then 'Fisioterapia' else coalesce(r->>'area', '') end
    else tg_table_name end;
  v_aba := case tg_table_name
    when 'relatorios' then 'relatorios' when 'documentos' then 'documentos' when 'checkins' then 'checkins'
    when 'planos' then 'plano' when 'provas' then 'provas' when 'briefings' then 'briefings' when 'perfil_equipe' then 'briefings'
    when 'perfil_atleta' then 'perfil' when 'atletas' then 'ficha' when 'questionario_respostas' then 'perfil'
    when 'atualizacoes_parceiro' then 'equipe' when 'recados' then 'mural' when 'historia_atleta' then 'historia' when 'historia_marcos' then 'historia'
    when 'semanas_treino' then 'treino' when 'sessoes_treino' then 'treino' when 'avaliacoes_fisicas' then 'avaliacao' when 'prescricoes' then 'prescricoes' else 'ficha' end;
  if tg_table_name in ('provas', 'semanas_treino', 'sessoes_treino', 'avaliacoes_fisicas', 'perfil_atleta', 'atletas', 'inscricoes', 'atualizacoes_parceiro', 'historia_atleta', 'prescricoes') then
    v_titulo := case tg_op when 'INSERT' then 'Nova ' || lower(left(v_rotulo, 1)) || substr(v_rotulo, 2) when 'UPDATE' then v_rotulo || ' alterada' else v_rotulo || ' apagada' end;
  else
    v_titulo := case tg_op when 'INSERT' then 'Novo ' || lower(left(v_rotulo, 1)) || substr(v_rotulo, 2) when 'UPDATE' then v_rotulo || ' alterado' else v_rotulo || ' apagado' end;
  end if;
  v_titulo := v_titulo || coalesce(' — ' || v_nome_atleta, '');

  -- Detalhes que importam
  if tg_table_name = 'checkins' then
    v_detalhe := format('Sono %s · Energia %s · Motivação %s · Dor %s%s', coalesce(r->>'sono','–'), coalesce(r->>'energia','–'), coalesce(r->>'motivacao','–'), coalesce(r->>'dor','–'), coalesce(' · ' || nullif(r->>'comentario', ''), ''));
    if coalesce((r->>'dor')::int, 0) >= 5 then v_titulo := 'Check-in com dor ' || (r->>'dor') || coalesce(' — ' || v_nome_atleta, ''); end if;
  elsif tg_table_name = 'questionario_respostas' and tg_op = 'UPDATE' then
    if r->>'concluido_em' is not null and r_old->>'concluido_em' is null then v_titulo := v_rotulo || ' concluído' || coalesce(' — ' || v_nome_atleta, '');
    else return null; end if;   -- respostas parciais não geram aviso
  elsif tg_table_name = 'atletas' and tg_op = 'UPDATE' and (r->>'consentimento_fotos_em') is distinct from (r_old->>'consentimento_fotos_em') then
    if r->>'consentimento_fotos_em' is null then
      v_titulo := 'Autorização de fotos RETIRADA — ' || coalesce(v_nome_atleta, '');
      v_detalhe := 'A equipe já não vê as fotos. Apague os arquivos na aba Avaliação física.';
    else
      v_titulo := 'Fotos da avaliação autorizadas — ' || coalesce(v_nome_atleta, '');
    end if;
    v_link := '#/a/' || v_atleta || '/avaliacao';
  elsif tg_table_name = 'atletas' and tg_op = 'UPDATE' and r->>'cadastro_enviado_em' is not null and r_old->>'cadastro_enviado_em' is null then
    v_titulo := 'Cadastro enviado para aprovação — ' || coalesce(v_nome_atleta, '');
  elsif tg_table_name = 'sessoes_treino' and tg_op = 'UPDATE' then
    v_detalhe := concat_ws(' · ', r->>'data', r->>'descricao', case (r->>'feito') when 'true' then 'feito' when 'false' then 'não feito' end, nullif(r->>'comentario_atleta', ''));
  else
    v_detalhe := left(coalesce(nullif(r->>'resumo', ''), nullif(r->>'texto', ''), nullif(r->>'titulo', ''), nullif(r->>'nome', ''), nullif(r->>'conteudo', ''), ''), 240);
  end if;
  v_link := coalesce(v_link, case when tg_table_name = 'inscricoes' then '#/ev/' || (r->>'evento_id')
                 when v_atleta is not null then '#/a/' || v_atleta || '/' || v_aba else '#/' end);

  for adm in select id from perfis where papel = 'admin' and ativo loop
    insert into avisos (destinatario, atleta_id, tabela, operacao, titulo, detalhe, link, autor_nome)
    values (adm.id, v_atleta, tg_table_name, tg_op, v_titulo, nullif(v_detalhe, ''), v_link, v_autor);
  end loop;
  return null;
exception when others then
  return null;   -- aviso nunca pode impedir o trabalho
end $$;
