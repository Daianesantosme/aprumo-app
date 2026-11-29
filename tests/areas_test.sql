\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set lin '''00000000-0000-0000-0000-0000000000b2'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,areas) values ('linaldo@x.com','Linaldo','profissional','{fisio,recuperacao}');
insert into atletas(nome,email) values ('Atleta Um','um@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:lin,'linaldo@x.com'),(:at1,'um@x.com');
\echo '--- perfis criados (admin herda as 3 áreas? Linaldo herda as 2 do convite?)'
update perfis set areas = '{planejamento,mentoria,perfil}' where papel='admin';
select nome, papel, area, areas from perfis order by nome;
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
select direitos(id) from atletas;
\echo '--- vincular Linaldo em fisio e em recuperacao (as duas áreas dele):'
insert into vinculos(atleta_id,profissional_id,area) select id,:lin::uuid,'fisio' from atletas;
\set ON_ERROR_STOP 0
insert into vinculos(atleta_id,profissional_id,area) select id,:lin::uuid,'recuperacao' from atletas;
\echo '--- vincular Linaldo em nutri (deve falhar: não é área dele):'
insert into vinculos(atleta_id,profissional_id,area) select id,:lin::uuid,'nutri' from atletas;
\set ON_ERROR_STOP 1
\echo '--- equipe vista pelo atleta (deve listar Daiane nas áreas dela contratadas + Linaldo):'
reset role; set role authenticated; set request.jwt.claim.sub = :at1;
select area, nome from equipe((select id from atletas limit 1));
\echo '--- Linaldo tenta se dar a área de nutri (deve falhar):'
reset role; set role authenticated; set request.jwt.claim.sub = :lin;
\set ON_ERROR_STOP 0
update perfis set areas = '{fisio,nutri}' where id = :lin;
\set ON_ERROR_STOP 1
\echo '--- admin troca a área principal do Linaldo (area acompanha areas[1]):'
reset role; set role authenticated; set request.jwt.claim.sub = :adm;
update perfis set areas = '{recuperacao,fisio}' where id = :lin;
select nome, area, areas from perfis where id = :lin;
