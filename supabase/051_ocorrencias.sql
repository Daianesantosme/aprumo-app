-- 051 — "Avisar a equipe" (pedido da Daiane, 06/12/2026): o atleta notifica lesão, dor, doença (gripe etc.),
-- outro problema de saúde ou um imprevisto que afeta o treino. Todos os profissionais vinculados e a admin recebem
-- o aviso no sininho do app. Quando melhora, o atleta (ou a admin) marca "Já estou bem" e a equipe é avisada de novo.

create table if not exists public.ocorrencias (
  id            uuid primary key default gen_random_uuid(),
  atleta_id     uuid not null references public.atletas(id) on delete cascade,
  tipo          text not null check (tipo in ('lesao', 'doenca', 'saude', 'pessoal', 'outro')),
  descricao     text not null,
  gravidade     text not null default 'moderada' check (gravidade in ('leve', 'moderada', 'forte')),
  afeta_treino  text not null default 'reduzir' check (afeta_treino in ('nao', 'reduzir', 'parar')),
  desde         date not null default current_date,
  resolvido_em  timestamptz,
  autor_id      uuid default auth.uid(),
  criado_em     timestamptz not null default now()
);
create index if not exists ocorr_atleta on public.ocorrencias (atleta_id, criado_em desc);

alter table public.ocorrencias enable row level security;
drop policy if exists ocorr_sel on public.ocorrencias;
create policy ocorr_sel on public.ocorrencias for select using (eh_admin() or vinculado(atleta_id) or atleta_id = meu_atleta());
drop policy if exists ocorr_ins on public.ocorrencias;
create policy ocorr_ins on public.ocorrencias for insert with check (eh_admin() or atleta_id = meu_atleta());
drop policy if exists ocorr_upd on public.ocorrencias;
create policy ocorr_upd on public.ocorrencias for update using (eh_admin() or atleta_id = meu_atleta()) with check (eh_admin() or atleta_id = meu_atleta());
drop policy if exists ocorr_del on public.ocorrencias;
create policy ocorr_del on public.ocorrencias for delete using (eh_admin());
grant select, insert, update on public.ocorrencias to authenticated;
grant delete on public.ocorrencias to authenticated;

-- Aviso para toda a equipe do atleta (profissionais com vínculo ativo) e para as admins.
create or replace function public.avisa_ocorrencia() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_nome text; v_tit text; v_det text;
  v_tipo text := case new.tipo when 'lesao' then 'lesão ou dor' when 'doenca' then 'doença' when 'saude' then 'saúde' when 'pessoal' then 'imprevisto' else 'algo adverso' end;
  v_treino text := case new.afeta_treino when 'parar' then 'precisa parar de treinar' when 'reduzir' then 'precisa reduzir o treino' else 'treino segue normal' end;
begin
  select nome into v_nome from atletas where id = new.atleta_id;
  if tg_op = 'INSERT' then
    v_tit := v_nome || ' avisou: ' || v_tipo || ' (' || new.gravidade || ')';
    v_det := concat_ws(' · ', left(new.descricao, 240), v_treino, 'desde ' || to_char(new.desde, 'DD/MM'));
  elsif new.resolvido_em is not null and old.resolvido_em is null then
    v_tit := v_nome || ' está bem de novo';
    v_det := 'Resolvido: ' || left(new.descricao, 200);
  else
    return new;
  end if;
  insert into avisos (destinatario, atleta_id, tabela, operacao, titulo, detalhe, link, autor_nome)
  select distinct d.id, new.atleta_id, 'ocorrencias', lower(tg_op), v_tit, v_det, '#/a/' || new.atleta_id || '/visao', v_nome
  from (
    select v.profissional_id as id from vinculos v where v.atleta_id = new.atleta_id and v.ativo
    union select p.id from perfis p where p.papel = 'admin' and p.ativo
  ) d
  where d.id is distinct from auth.uid();
  return new;
end $$;
revoke execute on function public.avisa_ocorrencia() from public, anon, authenticated;
drop trigger if exists avisa_ocorrencia on public.ocorrencias;
create trigger avisa_ocorrencia after insert or update on public.ocorrencias for each row execute function public.avisa_ocorrencia();
