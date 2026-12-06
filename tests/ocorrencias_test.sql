\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set fis '''00000000-0000-0000-0000-0000000000f1'''
\set son '''00000000-0000-0000-0000-0000000000d1'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
\set at2 '''00000000-0000-0000-0000-0000000000c2'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('f@x.com','Linaldo','profissional','fisio'),('s@x.com','Ernesto','profissional','sono');
insert into atletas(nome,email) values ('A1','a1@x.com'),('A2','a2@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:fis,'f@x.com'),(:son,'s@x.com'),(:at1,'a1@x.com'),(:at2,'a2@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:fis::uuid,'fisio' from atletas where nome='A1';
insert into vinculos(atleta_id,profissional_id,area) select id,:son::uuid,'sono' from atletas where nome='A1';
reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
insert into ocorrencias(atleta_id,tipo,descricao,gravidade,afeta_treino) select id,'doenca','Gripe forte, febre desde ontem','forte','parar' from atletas where nome='A1';
update ocorrencias set resolvido_em = now();
reset role;
select 'avisos', d.email, a.titulo from avisos a join auth.users d on d.id=a.destinatario order by a.criado_em, d.email;
\set ON_ERROR_STOP 0
\echo 'A2 tenta avisar pelo A1 (deve falhar):'
set role authenticated; set request.jwt.claim.sub = :at2;
insert into ocorrencias(atleta_id,tipo,descricao) select id,'outro','x' from atletas where nome='A1';
select 'A2 vê ocorrências do A1 (0)', count(*)::text from ocorrencias;
reset role;
