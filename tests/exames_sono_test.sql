\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set son '''00000000-0000-0000-0000-0000000000d1'''
\set fis '''00000000-0000-0000-0000-0000000000f1'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('s@x.com','Ernesto','profissional','sono'),('f@x.com','Lin','profissional','fisio');
insert into atletas(nome,email) values ('A1','a1@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:son,'s@x.com'),(:fis,'f@x.com'),(:at1,'a1@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:son::uuid,'sono' from atletas;
insert into vinculos(atleta_id,profissional_id,area) select id,:fis::uuid,'fisio' from atletas;
reset role;
set role authenticated; set request.jwt.claim.sub = :son;
insert into exames_sono(atleta_id,data,indicadores,conclusao,leitura) select id,'2025-09-15','{"ido":3.1,"eficiencia":89}','Exame normal','Sono sem apneia.' from atletas;
select 'sono registrou, autor', autor_nome from exames_sono; reset role;
set role authenticated; set request.jwt.claim.sub = :fis; select 'fisio vê', count(*)::text from exames_sono;
\set ON_ERROR_STOP 0
\echo 'fisio tenta registrar exame (deve falhar):'
insert into exames_sono(atleta_id,data) select id,'2025-10-01' from atletas;
\set ON_ERROR_STOP 1
reset role;
set role authenticated; set request.jwt.claim.sub = :at1; select 'atleta vê', count(*)::text, max(leitura) from exames_sono;
\set ON_ERROR_STOP 0
\echo 'atleta tenta editar (0 linhas):'
update exames_sono set leitura='x';
\set ON_ERROR_STOP 1
select 'leitura intacta', max(leitura) from exames_sono; reset role;
set role authenticated; set request.jwt.claim.sub = :adm; select 'aviso', count(*)::text, max(titulo) from avisos where tabela='exames_sono'; reset role;
