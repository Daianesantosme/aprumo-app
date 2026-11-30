\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into atletas(nome,email,status) values ('A1','a1@x.com','ativo');
insert into auth.users values (:adm,'dai@x.com'),(:at1,'a1@x.com');
select 'distâncias' t, count(*)::text from provas_distancias union all select 'com D+', count(*)::text from provas_distancias where dplus is not null;
select c.nome, d.nome, d.km, d.dplus from provas_distancias d join provas_catalogo c on c.id=d.catalogo_id where c.nome like 'WTR Floresta%' order by d.ordem;
set role authenticated; set request.jwt.claim.sub = :at1;
select 'atleta lê' t, count(*)::text from provas_distancias;
\set ON_ERROR_STOP 0
\echo '--- atleta tenta editar (0 linhas)'
update provas_distancias set dplus = 1;
