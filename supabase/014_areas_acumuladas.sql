-- 014 — Áreas acumuladas: cada pessoa tem um papel (admin, profissional, parceiro, atleta)
--        e pode responder por várias áreas. A Daiane é admin E responsável por Planejamento,
--        Pilar Mental e Identificação de perfil. Um profissional pode somar áreas (ex.: Fisio + Recuperação).
--        A coluna antiga "area" vira a área principal (a primeira da lista), mantida por compatibilidade.

alter table public.perfis   add column if not exists areas public.area[] not null default '{}';
alter table public.convites add column if not exists areas public.area[] not null default '{}';

update public.perfis set areas = array[area] where area is not null and cardinality(areas) = 0;
update public.convites set areas = array[area] where area is not null and cardinality(areas) = 0;
update public.perfis set areas = array['planejamento','mentoria','perfil']::public.area[]
 where papel = 'admin' and cardinality(areas) = 0;

-- Mantém "area" = primeira das "areas". Se ninguém informou "areas", herda do convite ou da área antiga.
create or replace function public.sincroniza_areas() returns trigger
language plpgsql set search_path = public as $$
declare c_areas public.area[];
begin
  if cardinality(new.areas) = 0 and (tg_op = 'INSERT' or new.areas is not distinct from old.areas) then
    select c.areas into c_areas from convites c where lower(c.email) = lower(new.email) and cardinality(c.areas) > 0;
    if c_areas is not null then new.areas := c_areas;
    elsif new.area is not null then new.areas := array[new.area];
    end if;
  end if;
  new.area := case when cardinality(new.areas) > 0 then new.areas[1] else null end;
  return new;
end $$;
drop trigger if exists sincroniza_areas on public.perfis;
create trigger sincroniza_areas before insert or update on public.perfis
  for each row execute function public.sincroniza_areas();

create or replace function public.sincroniza_areas_convite() returns trigger
language plpgsql set search_path = public as $$
begin
  if cardinality(new.areas) = 0 and new.area is not null then new.areas := array[new.area]; end if;
  new.area := case when cardinality(new.areas) > 0 then new.areas[1] else null end;
  return new;
end $$;
drop trigger if exists sincroniza_areas_convite on public.convites;
create trigger sincroniza_areas_convite before insert or update on public.convites
  for each row execute function public.sincroniza_areas_convite();

-- Só a admin muda papel e áreas
create or replace function public.protege_perfil() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated','anon') and not eh_admin() then
    if new.papel is distinct from old.papel or new.area is distinct from old.area or new.areas is distinct from old.areas
       or new.ativo is distinct from old.ativo or new.organizacao is distinct from old.organizacao
       or new.email is distinct from old.email or new.id is distinct from old.id then
      raise exception 'Somente a administração altera papel, área ou status.';
    end if;
  end if;
  return new;
end $$;

-- Vínculo: o profissional precisa ter a área entre as suas
create or replace function public.checa_vinculo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from perfis where id = new.profissional_id and papel = 'profissional' and new.area = any (areas)) then
    raise exception 'O profissional escolhido não atende a área %.', new.area;
  end if;
  if new.ativo and not (new.area::text = any (direitos(new.atleta_id))) then
    raise exception 'Este atleta não tem o serviço % contratado. Adicione o produto na aba Serviços antes de vincular.', new.area;
  end if;
  return new;
end $$;

-- Equipe do atleta: profissionais vinculados + admin(s) nas áreas que ela atende e o atleta contratou
create or replace function public.equipe(p_atleta uuid)
returns table (area public.area, nome text, organizacao text, desde date)
language sql stable security definer set search_path = public as $$
  select x.area, x.nome, x.organizacao, x.desde from (
    select v.area, p.nome, p.organizacao, v.inicio as desde
      from vinculos v join perfis p on p.id = v.profissional_id
     where v.atleta_id = p_atleta and v.ativo
    union all
    select ar, p.nome, p.organizacao, null::date
      from perfis p cross join lateral unnest(p.areas) as ar
     where p.papel = 'admin' and p.ativo and ar::text = any (direitos(p_atleta))
  ) x
  where (eh_admin() or meu_atleta() = p_atleta or vinculado(p_atleta))
  order by array_position(array['planejamento','mentoria','perfil','treino','fisio','nutri','sono','recuperacao'], x.area::text), x.nome;
$$;

revoke execute on function public.sincroniza_areas() from public, anon, authenticated;
revoke execute on function public.sincroniza_areas_convite() from public, anon, authenticated;
