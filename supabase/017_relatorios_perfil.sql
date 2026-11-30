-- 017 — Relatórios do perfil: lugares fixos para os PDFs, campos que faltavam e a parte do atleta.

-- 1) Documentos: dois tipos novos com lugar fixo no app
alter table public.documentos drop constraint if exists documentos_tipo_check;
alter table public.documentos add constraint documentos_tipo_check
  check (tipo in ('planilha','dieta','laudo','exame','relatorio','plano_prova','outro','diagnostico','ficha_tecnica'));

-- 2) Perfil exato (só admin): forças, comunicação e decisão
alter table public.diagnosticos add column if not exists forcas text;
alter table public.diagnosticos add column if not exists comunicacao text;
alter table public.diagnosticos add column if not exists decisao text;

-- 3) Ficha Técnica: instrução para quem conduz os Círculos de Performance
alter table public.perfil_equipe add column if not exists instrucao_circulos text;

-- 4) Parte do Diagnóstico que o atleta vê dentro do app (descrição, nunca o tipo)
create table if not exists public.perfil_atleta (
  atleta_id          uuid primary key references public.atletas(id) on delete cascade,
  motivacao          text,   -- motivação central
  tendencia_pressao  text,   -- tendência automática sob pressão
  recurso            text,   -- recurso mais elevado
  padrao_atencao     text,   -- padrão de atenção
  reacao_sobrecarga  text,   -- como tende a reagir sob sobrecarga
  sinal_abertura     text,   -- sinal de que está se abrindo
  perguntas_pre      text,   -- perguntas de autorreflexão antes da prova (uma por linha)
  perguntas_pos      text,   -- depois da prova (uma por linha)
  atualizado_em      timestamptz not null default now()
);
alter table public.perfil_atleta enable row level security;
drop policy if exists pa2_sel on public.perfil_atleta;
create policy pa2_sel on public.perfil_atleta for select using (eh_admin() or meu_atleta() = atleta_id);
drop policy if exists pa2_w on public.perfil_atleta;
create policy pa2_w on public.perfil_atleta for all using (eh_admin()) with check (eh_admin());
drop trigger if exists toca_perfil_atleta on public.perfil_atleta;
create trigger toca_perfil_atleta before update on public.perfil_atleta for each row execute function public.toca_atualizado();
revoke all on public.perfil_atleta from anon;
grant select, insert, update, delete on public.perfil_atleta to authenticated;

-- 5) Lista de inscritos do coletivo traz a instrução dos Círculos para quem conduz
drop function if exists public.lista_inscritos(uuid);
create function public.lista_inscritos(p_evento uuid)
returns table (atleta_id uuid, nome text, status text, presente boolean, instrucao text)
language sql stable security definer set search_path = public as $$
  select i.atleta_id, a.nome, i.status, i.presente, pe.instrucao_circulos
    from inscricoes i join atletas a on a.id = i.atleta_id
    left join perfil_equipe pe on pe.atleta_id = i.atleta_id
   where i.evento_id = p_evento and (eh_admin() or conduz(p_evento))
   order by i.status, a.nome;
$$;
revoke execute on function public.lista_inscritos(uuid) from public, anon;
grant execute on function public.lista_inscritos(uuid) to authenticated;
