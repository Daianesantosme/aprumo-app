-- 018 — Questionários de perfil antes da entrevista (Riso-Hudson e Investigando a Personalidade).
--        O texto das perguntas fica só no banco (não vai para o repositório público).
--        O atleta responde e vê só as próprias letras; o resultado é calculado só na tela da admin.

create table if not exists public.questionario_itens (
  questionario  text not null check (questionario in ('riso','investigando')),
  ordem         int  not null,           -- pergunta (investigando 1..7) ou grupo (riso 1..2); 0 = instruções
  rotulo        text,                    -- título da pergunta / do grupo
  letra         text not null,           -- A..I, A..C, X..Z ('-' para instruções)
  texto         text not null,
  primary key (questionario, ordem, letra)
);
alter table public.questionario_itens enable row level security;
drop policy if exists qi_sel on public.questionario_itens;
create policy qi_sel on public.questionario_itens for select using (eh_membro());
drop policy if exists qi_w on public.questionario_itens;
create policy qi_w on public.questionario_itens for all using (eh_admin()) with check (eh_admin());

create table if not exists public.questionario_respostas (
  atleta_id     uuid not null references public.atletas(id) on delete cascade,
  questionario  text not null check (questionario in ('riso','investigando')),
  respostas     jsonb not null default '{}'::jsonb,   -- {"1":["C"], "2":["A"]...}
  concluido_em  timestamptz,
  atualizado_em timestamptz not null default now(),
  primary key (atleta_id, questionario)
);
alter table public.questionario_respostas enable row level security;
drop policy if exists qr_sel on public.questionario_respostas;
create policy qr_sel on public.questionario_respostas for select using (eh_admin() or meu_atleta() = atleta_id);
drop policy if exists qr_ins on public.questionario_respostas;
create policy qr_ins on public.questionario_respostas for insert with check (eh_admin() or meu_atleta() = atleta_id);
drop policy if exists qr_upd on public.questionario_respostas;
create policy qr_upd on public.questionario_respostas for update using (eh_admin() or meu_atleta() = atleta_id) with check (eh_admin() or meu_atleta() = atleta_id);
drop policy if exists qr_del on public.questionario_respostas;
create policy qr_del on public.questionario_respostas for delete using (eh_admin());

-- Depois de concluído, só a admin altera (ela pode reabrir apagando concluido_em).
create or replace function public.protege_questionario() returns trigger
language plpgsql set search_path = public as $$
begin
  new.atualizado_em := now();
  if current_user in ('authenticated','anon') and not eh_admin() and old.concluido_em is not null then
    raise exception 'Questionário já concluído. Para refazer, fale com a Daiane.';
  end if;
  return new;
end $$;
drop trigger if exists protege_questionario on public.questionario_respostas;
create trigger protege_questionario before update on public.questionario_respostas
  for each row execute function public.protege_questionario();
revoke execute on function public.protege_questionario() from public, anon, authenticated;

revoke all on public.questionario_itens, public.questionario_respostas from anon;
grant select, insert, update, delete on public.questionario_itens, public.questionario_respostas to authenticated;

-- Chave de pontuação: só a admin lê (o conteúdo é inserido direto no banco, fora do repositório).
create table if not exists public.questionario_chave (
  questionario text not null check (questionario in ('riso','investigando')),
  chave        text not null,     -- riso: 'AX'..'CZ'; investigando: 'A'..'I'
  perfil       int  not null check (perfil between 1 and 9),
  primary key (questionario, chave)
);
alter table public.questionario_chave enable row level security;
drop policy if exists qc_all on public.questionario_chave;
create policy qc_all on public.questionario_chave for all using (eh_admin()) with check (eh_admin());
revoke all on public.questionario_chave from anon;
grant select, insert, update, delete on public.questionario_chave to authenticated;
