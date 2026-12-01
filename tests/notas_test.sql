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
insert into notas_profissionais(atleta_id,alvo_tipo,alvo_id,para,texto) select id,'documento',gen_random_uuid(),'atleta','Seu sono está bom.' from atletas;
insert into notas_profissionais(atleta_id,alvo_tipo,alvo_id,para,texto) select id,'documento',(select alvo_id from notas_profissionais limit 1),'equipe','Ansiedade pré-prova mexe no sono.' from atletas;
select 'sono gravou', count(*)::text, max(autor_nome) from notas_profissionais; reset role;
set role authenticated; set request.jwt.claim.sub = :fis; select 'fisio vê as duas', count(*)::text from notas_profissionais; reset role;
set role authenticated; set request.jwt.claim.sub = :at1; select 'atleta vê só a dele', count(*)::text, max(para) from notas_profissionais;
\set ON_ERROR_STOP 0
\echo 'atleta tenta escrever (deve falhar):'
insert into notas_profissionais(atleta_id,alvo_tipo,alvo_id,para,texto) select id,'documento',gen_random_uuid(),'atleta','x' from atletas;
\set ON_ERROR_STOP 1
reset role;
