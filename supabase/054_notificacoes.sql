-- 054 — Notificações no celular (Daiane, 08/12/2026). Web Push: cada pessoa ativa no próprio aparelho.
-- A admin (e o profissional que recebe aviso) é notificada de cada aviso novo; o atleta é notificado quando a equipe
-- atualiza algo dele (manual, planejamento, treino da semana, documento, relatório, prova, prescrição, avaliação).
-- As chaves de envio (VAPID) são geradas pela própria função "push" e ficam em push_config, que só ela lê.

create table if not exists public.push_inscricoes (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid not null default auth.uid() references public.perfis(id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  aparelho    text,
  criado_em   timestamptz not null default now()
);
alter table public.push_inscricoes enable row level security;
drop policy if exists pi_sel on public.push_inscricoes;
create policy pi_sel on public.push_inscricoes for select using (usuario_id = auth.uid());
drop policy if exists pi_ins on public.push_inscricoes;
create policy pi_ins on public.push_inscricoes for insert with check (usuario_id = auth.uid());
drop policy if exists pi_del on public.push_inscricoes;
create policy pi_del on public.push_inscricoes for delete using (usuario_id = auth.uid());
revoke all on public.push_inscricoes from anon;
grant select, insert, delete on public.push_inscricoes to authenticated;

-- Configuração privada (sem políticas: nem atleta, nem equipe, nem admin leem pelo app; só a função com a chave de serviço)
create table if not exists public.push_config (
  id            int primary key default 1 check (id = 1),
  vapid_publica text,
  vapid_privada text,
  segredo       text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;
insert into public.push_config (id) values (1) on conflict (id) do nothing;

-- Cada aviso novo chama a função "push" (pg_net, assíncrono). Nunca impede o trabalho.
create or replace function public.dispara_push() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare v_seg text;
begin
  if not exists (select 1 from push_inscricoes where usuario_id = new.destinatario) then return null; end if;
  select segredo into v_seg from push_config where id = 1;
  perform net.http_post(
    url := 'https://cqjcpgniicqwkbvzfbef.supabase.co/functions/v1/push',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('acao', 'enviar', 'aviso_id', new.id, 'segredo', v_seg));
  return null;
exception when others then
  return null;
end $$;
revoke execute on function public.dispara_push() from public, anon, authenticated;
drop trigger if exists dispara_push on public.avisos;
create trigger dispara_push after insert on public.avisos for each row execute function public.dispara_push();

-- Avisos para o atleta: alguém da equipe (ou a admin) atualizou algo que ele vê. Ações do próprio atleta não avisam.
-- Mesmo assunto do mesmo atleta em menos de 30 minutos vira um aviso só (lançar a semana não gera 7 avisos).
create or replace function public.avisa_atleta() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r jsonb := to_jsonb(new);
  r_old jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
  v_atleta uuid := nullif(r->>'atleta_id', '')::uuid;
  v_usuario uuid; v_titulo text; v_link text;
begin
  if auth.uid() is null then return null; end if;
  select usuario_id into v_usuario from atletas where id = v_atleta;
  if v_usuario is null or v_usuario = auth.uid() then return null; end if;
  if tg_op = 'UPDATE' and (r - 'atualizado_em' - 'lido_admin_em') = (r_old - 'atualizado_em' - 'lido_admin_em') then return null; end if;
  -- só o que o atleta vê
  if tg_table_name in ('planos', 'documentos', 'relatorios') and coalesce((r->>'visivel_atleta')::boolean, false) is not true then return null; end if;
  if tg_table_name = 'sessoes_treino' and tg_op = 'UPDATE'
     and (r - 'feito' - 'adaptado' - 'adaptacao_tipo' - 'comentario_atleta' - 'adaptacao_ok') = (r_old - 'feito' - 'adaptado' - 'adaptacao_tipo' - 'comentario_atleta' - 'adaptacao_ok')
     and (r->>'adaptacao_ok') is not distinct from (r_old->>'adaptacao_ok') then return null; end if;
  v_titulo := case tg_table_name
    when 'perfil_atleta' then 'Seu manual foi atualizado'
    when 'planos' then 'Seu planejamento foi atualizado'
    when 'semanas_treino' then 'Treino da semana atualizado'
    when 'sessoes_treino' then case when r->>'adaptacao_ok' is distinct from r_old->>'adaptacao_ok' and r->>'adaptacao_ok' is not null then 'A equipe avaliou a sua adaptação' else 'Treino atualizado' end
    when 'documentos' then 'Novo documento para você'
    when 'relatorios' then 'Novo relatório da equipe'
    when 'provas' then 'Sua prova foi atualizada'
    when 'prescricoes' then 'Nova orientação da equipe'
    when 'avaliacoes_fisio' then 'Nova avaliação fisioterapêutica'
    when 'avaliacoes_fisicas' then 'Nova avaliação física'
    else 'Atualização da equipe' end;
  v_link := case tg_table_name
    when 'perfil_atleta' then '#/eu/seuperfil' when 'planos' then '#/eu/plano' when 'semanas_treino' then '#/eu/treino' when 'sessoes_treino' then '#/eu/treino'
    when 'documentos' then '#/eu/documentos' when 'relatorios' then '#/eu/documentos' when 'provas' then '#/eu/provas'
    when 'prescricoes' then '#/eu/inicio' when 'avaliacoes_fisio' then '#/eu/avaliacao' when 'avaliacoes_fisicas' then '#/eu/avaliacao' else '#/eu/inicio' end;
  if v_titulo <> 'A equipe avaliou a sua adaptação' and exists (select 1 from avisos where destinatario = v_usuario
       and tabela = any (case when tg_table_name in ('semanas_treino', 'sessoes_treino') then array['semanas_treino', 'sessoes_treino'] else array[tg_table_name] end)
       and criado_em > now() - interval '30 minutes') then return null; end if;
  insert into avisos (destinatario, atleta_id, tabela, operacao, titulo, link, autor_nome)
  values (v_usuario, v_atleta, tg_table_name, tg_op, v_titulo, v_link, (select nome from perfis where id = auth.uid()));
  return null;
exception when others then
  return null;
end $$;
revoke execute on function public.avisa_atleta() from public, anon, authenticated;
do $$
declare t text;
begin
  foreach t in array array['perfil_atleta','planos','semanas_treino','sessoes_treino','documentos','relatorios','provas','prescricoes','avaliacoes_fisio','avaliacoes_fisicas']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists avisa_atleta on public.%I', t);
      execute format('create trigger avisa_atleta after insert or update on public.%I for each row execute function public.avisa_atleta()', t);
    end if;
  end loop;
end $$;

-- A função push usa a chave de serviço; neste projeto as tabelas novas não dão esses direitos a ela por padrão.
grant select, insert, update, delete on public.push_config, public.push_inscricoes to service_role;
grant select on public.avisos to service_role;
