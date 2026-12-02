\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set dpf '''00000000-0000-0000-0000-0000000000b1'''
\set son '''00000000-0000-0000-0000-0000000000d1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('pro@x.com','Daiane Pro','profissional','planejamento'),('s@x.com','Ernesto','profissional','sono');
insert into atletas(nome,email) values ('A1','a1@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:dpf,'pro@x.com'),(:son,'s@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
update perfis set areas = '{planejamento,perfil,mentoria}' where id = :dpf;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:dpf::uuid,'planejamento' from atletas;
insert into vinculos(atleta_id,profissional_id,area) select id,:dpf::uuid,'perfil' from atletas;
insert into vinculos(atleta_id,profissional_id,area) select id,:son::uuid,'sono' from atletas;
reset role;
set role authenticated; set request.jwt.claim.sub = :dpf;
insert into provas(atleta_id,nome,data) select id,'Prova X','2027-03-13' from atletas;
insert into briefings(atleta_id,area,conteudo) select id,'sono','x' from atletas;
insert into perfil_atleta(atleta_id) select id from atletas;
select 'pro escreveu', (select count(*) from provas)::text, (select count(*) from briefings)::text, (select count(*) from perfil_atleta)::text; reset role;
\set ON_ERROR_STOP 0
\echo 'sono tenta escrever prova (deve falhar):'
set role authenticated; set request.jwt.claim.sub = :son;
insert into provas(atleta_id,nome,data) select id,'Y','2027-01-01' from atletas;
select 'sono vê perfil_atleta (0)', count(*)::text from perfil_atleta;
reset role;
