-- 025 — Avisos (pedido da Daiane, 29/11/2026): a admin recebe aviso de tudo que a equipe ou o atleta
-- cria, altera ou apaga. Fica no sino do app e vai por e-mail (Resend), se a chave estiver no Vault.
-- As ações da própria admin não geram aviso para ela mesma.

-- pg_net faz a chamada HTTP ao Resend (existe no Supabase; fora dele o e-mail é simplesmente pulado).
do $$ begin create extension if not exists pg_net; exception when others then null; end $$;

create table if not exists public.avisos (
  id            uuid primary key default gen_random_uuid(),
  destinatario  uuid not null references public.perfis(id) on delete cascade,
  atleta_id     uuid references public.atletas(id) on delete cascade,
  tabela        text not null,
  operacao      text not null,
  titulo        text not null,
  detalhe       text,
  link          text,
  autor_nome    text,
  lido_em       timestamptz,
  enviado_em    timestamptz,
  criado_em     timestamptz not null default now()
);
create index if not exists av_dest on public.avisos(destinatario, criado_em desc);
alter table public.avisos enable row level security;
drop policy if exists av_sel on public.avisos;
create policy av_sel on public.avisos for select using (destinatario = auth.uid());
drop policy if exists av_upd on public.avisos;
create policy av_upd on public.avisos for update using (destinatario = auth.uid()) with check (destinatario = auth.uid());
drop policy if exists av_del on public.avisos;
create policy av_del on public.avisos for delete using (destinatario = auth.uid());
revoke all on public.avisos from anon;
grant select, update, delete on public.avisos to authenticated;

-- Só a coluna lido_em pode ser mudada por quem recebe.
create or replace function public.protege_aviso() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.destinatario := old.destinatario; new.atleta_id := old.atleta_id; new.tabela := old.tabela; new.operacao := old.operacao;
  new.titulo := old.titulo; new.detalhe := old.detalhe; new.link := old.link; new.autor_nome := old.autor_nome;
  new.enviado_em := old.enviado_em; new.criado_em := old.criado_em;
  return new;
end $$;
drop trigger if exists protege_aviso on public.avisos;
create trigger protege_aviso before update on public.avisos for each row
  when (current_user in ('authenticated', 'anon')) execute function public.protege_aviso();

-- Gera o aviso para cada admin ativa.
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
  elsif tg_table_name = 'atletas' and tg_op = 'UPDATE' and r->>'cadastro_enviado_em' is not null and r_old->>'cadastro_enviado_em' is null then
    v_titulo := 'Cadastro enviado para aprovação — ' || coalesce(v_nome_atleta, '');
  elsif tg_table_name = 'sessoes_treino' and tg_op = 'UPDATE' then
    v_detalhe := concat_ws(' · ', r->>'data', r->>'descricao', case (r->>'feito') when 'true' then 'feito' when 'false' then 'não feito' end, nullif(r->>'comentario_atleta', ''));
  else
    v_detalhe := left(coalesce(nullif(r->>'resumo', ''), nullif(r->>'texto', ''), nullif(r->>'titulo', ''), nullif(r->>'nome', ''), nullif(r->>'conteudo', ''), ''), 240);
  end if;
  v_link := case when tg_table_name = 'inscricoes' then '#/ev/' || (r->>'evento_id')
                 when v_atleta is not null then '#/a/' || v_atleta || '/' || v_aba else '#/' end;

  for adm in select id from perfis where papel = 'admin' and ativo loop
    insert into avisos (destinatario, atleta_id, tabela, operacao, titulo, detalhe, link, autor_nome)
    values (adm.id, v_atleta, tg_table_name, tg_op, v_titulo, nullif(v_detalhe, ''), v_link, v_autor);
  end loop;
  return null;
exception when others then
  return null;   -- aviso nunca pode impedir o trabalho
end $$;

do $$
declare t text;
begin
  foreach t in array array['relatorios','documentos','checkins','planos','provas','briefings','perfil_equipe','perfil_atleta','atletas',
                           'questionario_respostas','inscricoes','atualizacoes_parceiro','recados','historia_atleta','historia_marcos',
                           'semanas_treino','sessoes_treino','avaliacoes_fisicas']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists aviso_admin on public.%I', t);
      execute format('create trigger aviso_admin after insert or update or delete on public.%I for each row execute function public.registra_aviso()', t);
    end if;
  end loop;
end $$;

-- E-mail: manda pelo Resend usando a chave guardada no Vault com o nome 'resend_api_key'.
-- Sem chave (ou fora do Supabase), o aviso fica só no app. Avisos iguais (mesmo atleta e assunto)
-- em menos de 10 minutos viram um e-mail só.
create or replace function public.envia_aviso_email() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_chave text; v_email text; v_html text;
begin
  if exists (select 1 from avisos a where a.destinatario = new.destinatario and a.id <> new.id
               and a.tabela = new.tabela and a.atleta_id is not distinct from new.atleta_id
               and a.enviado_em > now() - interval '10 minutes') then return null; end if;
  execute 'select decrypted_secret from vault.decrypted_secrets where name = $1 limit 1' into v_chave using 'resend_api_key';
  if v_chave is null then return null; end if;
  select email into v_email from perfis where id = new.destinatario;
  if v_email is null then return null; end if;
  v_html := format('<div style="font-family:Arial,sans-serif;max-width:520px;color:#2b211c">'
    || '<p style="font-size:13px;color:#7A3326;margin:0 0 12px"><strong>[ aprumo ]</strong> · aviso do app</p>'
    || '<h2 style="font-size:18px;margin:0 0 8px">%s</h2>%s%s'
    || '<p style="margin:20px 0"><a href="https://app.aprumoendurance.com.br/%s" style="background:#7A3326;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Abrir no app</a></p>'
    || '<p style="font-size:12px;color:#888">Você recebe porque é admin da Aprumo. Ações feitas por você não geram aviso.</p></div>',
    new.titulo,
    coalesce('<p style="margin:0 0 6px">' || replace(replace(new.detalhe, '<', '&lt;'), '>', '&gt;') || '</p>', ''),
    coalesce('<p style="font-size:13px;color:#666;margin:0">Por ' || new.autor_nome || '</p>', ''),
    coalesce(new.link, ''));
  execute 'select net.http_post(url := $1, body := $2, headers := $3)'
    using 'https://api.resend.com/emails',
          jsonb_build_object('from', 'Aprumo Endurance <nao-responda@aprumoendurance.com.br>', 'to', jsonb_build_array(v_email),
                             'subject', new.titulo, 'html', v_html),
          jsonb_build_object('Authorization', 'Bearer ' || v_chave, 'Content-Type', 'application/json');
  update avisos set enviado_em = now() where id = new.id;
  return null;
exception when others then
  return null;
end $$;
drop trigger if exists envia_aviso_email on public.avisos;
create trigger envia_aviso_email after insert on public.avisos for each row execute function public.envia_aviso_email();

revoke execute on function public.registra_aviso() from public, anon, authenticated;
revoke execute on function public.envia_aviso_email() from public, anon, authenticated;
revoke execute on function public.protege_aviso() from public, anon, authenticated;
