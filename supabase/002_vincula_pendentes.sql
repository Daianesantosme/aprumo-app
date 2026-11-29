-- =====================================================================
-- 002 — Liberar quem entrou ANTES de ser cadastrado
-- Caso: a pessoa tenta entrar, fica "pendente"; depois a admin cadastra
-- o atleta ou registra o convite com o mesmo e-mail → acesso liberado na hora.
-- =====================================================================

create or replace function public.vincula_atleta_existente() returns trigger
language plpgsql security definer set search_path = public as $$
declare p_id uuid;
begin
  if new.usuario_id is null and new.email is not null then
    select id into p_id from perfis where lower(email) = lower(new.email) and papel = 'pendente';
    if found then
      new.usuario_id := p_id;
      update perfis set papel = 'atleta', nome = coalesce(nullif(nome, ''), new.nome) where id = p_id;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists vincula_atleta_existente on public.atletas;
create trigger vincula_atleta_existente before insert or update of email on public.atletas
  for each row execute function public.vincula_atleta_existente();

create or replace function public.aplica_convite_existente() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update perfis set papel = new.papel, area = new.area, organizacao = new.organizacao,
         nome = coalesce(nullif(nome, ''), new.nome)
   where lower(email) = lower(new.email) and papel = 'pendente';
  if found then new.usado_em := now(); end if;
  return new;
end $$;

drop trigger if exists aplica_convite_existente on public.convites;
create trigger aplica_convite_existente before insert on public.convites
  for each row execute function public.aplica_convite_existente();
