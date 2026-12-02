\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set rec '''00000000-0000-0000-0000-0000000000e2'''
\set son '''00000000-0000-0000-0000-0000000000d1'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('r@x.com','Massagista','profissional','recuperacao'),('s@x.com','Ernesto','profissional','sono');
insert into atletas(nome,email) values ('A1','a1@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:rec,'r@x.com'),(:son,'s@x.com'),(:at1,'a1@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:rec::uuid,'recuperacao' from atletas;
insert into vinculos(atleta_id,profissional_id,area) select id,:son::uuid,'sono' from atletas;
reset role;
set role authenticated; set request.jwt.claim.sub = :rec;
insert into recuperacao_sessoes(atleta_id,tipo,regioes) select id,'liberacao','panturrilhas' from atletas; reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
insert into recuperacao_sessoes(atleta_id,tipo,obs,origem) select id,'massagem','fora','profissional' from atletas;
select origem, autor_nome from recuperacao_sessoes order by criado_em; reset role;
\set ON_ERROR_STOP 0
\echo 'sono tenta registrar (deve falhar):'
set role authenticated; set request.jwt.claim.sub = :son;
insert into recuperacao_sessoes(atleta_id,tipo) select id,'botas' from atletas;
reset role;
