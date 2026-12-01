-- 029 — Fotos da avaliação física (pedido da Daiane, 30/11/2026).
-- A Daiane tira as fotos; veem o próprio atleta, a administração e os profissionais de NUTRIÇÃO e TREINO
-- vinculados. Exige autorização específica do atleta (consentimento_fotos_em), separada do aceite LGPD geral.
-- Sem autorização: ninguém envia, e os profissionais deixam de ver na hora (a administração apaga os arquivos).

alter table public.atletas add column if not exists consentimento_fotos_em timestamptz;

-- O atleta pode dar e retirar a autorização de fotos (coluna livre, como o aceite LGPD).
create or replace function public.protege_atleta() returns trigger
language plpgsql set search_path = public as $$
declare
  base text[] := array['telefone','consentimento_lgpd_em','consentimento_fotos_em','atualizado_em','perfil_atualizado_em'];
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

create table if not exists public.avaliacao_fotos (
  id           uuid primary key default gen_random_uuid(),
  atleta_id    uuid not null references public.atletas(id) on delete cascade,
  avaliacao_id uuid references public.avaliacoes_fisicas(id) on delete set null,
  data         date not null default current_date,
  angulo       text not null default 'frente' check (angulo in ('frente','costas','perfil_direito','perfil_esquerdo','outro')),
  caminho      text not null unique,
  enviado_por  uuid default auth.uid(),
  criado_em    timestamptz not null default now()
);
create index if not exists avaliacao_fotos_atleta on public.avaliacao_fotos(atleta_id, data);
alter table public.avaliacao_fotos enable row level security;

create or replace function public.fotos_autorizadas(p_atleta uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from atletas where id = p_atleta and consentimento_fotos_em is not null)
$$;

create or replace function public.pode_ver_fotos(p_atleta uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select eh_admin()
      or (fotos_autorizadas(p_atleta) and (
            meu_atleta() = p_atleta
         or vinculado_area(p_atleta, 'nutri')
         or vinculado_area(p_atleta, 'treino')))
$$;

drop policy if exists fotos_sel on public.avaliacao_fotos;
create policy fotos_sel on public.avaliacao_fotos for select using (pode_ver_fotos(atleta_id));
drop policy if exists fotos_ins on public.avaliacao_fotos;
create policy fotos_ins on public.avaliacao_fotos for insert with check (eh_admin() and fotos_autorizadas(atleta_id));
drop policy if exists fotos_del on public.avaliacao_fotos;
create policy fotos_del on public.avaliacao_fotos for delete using (eh_admin());

-- Bucket privado só para as fotos (separado dos documentos). Caminho: <atleta_id>/<arquivo>.jpg
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit)
      values ('fotos', 'fotos', false, 5242880) on conflict (id) do nothing;
    execute $p$ drop policy if exists "fotos_ler" on storage.objects $p$;
    execute $p$ create policy "fotos_ler" on storage.objects for select to authenticated using (
      bucket_id = 'fotos' and exists (select 1 from public.avaliacao_fotos f where f.caminho = storage.objects.name)) $p$;
    execute $p$ drop policy if exists "fotos_enviar" on storage.objects $p$;
    execute $p$ create policy "fotos_enviar" on storage.objects for insert to authenticated with check (
      bucket_id = 'fotos' and public.eh_admin() and public.fotos_autorizadas(public.try_uuid((storage.foldername(name))[1]))) $p$;
    execute $p$ drop policy if exists "fotos_apagar" on storage.objects $p$;
    execute $p$ create policy "fotos_apagar" on storage.objects for delete to authenticated using (
      bucket_id = 'fotos' and public.eh_admin()) $p$;
  end if;
exception when others then raise notice 'storage: %', sqlerrm;
end $$;

revoke execute on function public.fotos_autorizadas(uuid) from anon;
revoke execute on function public.pode_ver_fotos(uuid) from anon;

-- Aviso específico quando o atleta dá ou retira a autorização de fotos.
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
    else tg_table_name end;
  v_aba := case tg_table_name
    when 'relatorios' then 'relatorios' when 'documentos' then 'documentos' when 'checkins' then 'checkins'
    when 'planos' then 'plano' when 'provas' then 'provas' when 'briefings' then 'briefings' when 'perfil_equipe' then 'briefings'
    when 'perfil_atleta' then 'perfil' when 'atletas' then 'ficha' when 'questionario_respostas' then 'perfil'
    when 'atualizacoes_parceiro' then 'equipe' when 'recados' then 'mural' when 'historia_atleta' then 'historia' when 'historia_marcos' then 'historia'
    when 'semanas_treino' then 'treino' when 'sessoes_treino' then 'treino' when 'avaliacoes_fisicas' then 'avaliacao' else 'ficha' end;
  if tg_table_name in ('provas', 'semanas_treino', 'sessoes_treino', 'avaliacoes_fisicas', 'perfil_atleta', 'atletas', 'inscricoes', 'atualizacoes_parceiro', 'historia_atleta') then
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

grant select, insert, delete on public.avaliacao_fotos to authenticated;
