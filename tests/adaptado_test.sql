\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set tre '''00000000-0000-0000-0000-0000000000e1'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('t@x.com','Treinador','profissional','treino');
insert into atletas(nome,email) values ('A1','a1@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:tre,'t@x.com'),(:at1,'a1@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:tre::uuid,'treino' from atletas;
reset role;
set role authenticated; set request.jwt.claim.sub = :tre;
insert into semanas_treino(atleta_id,inicio) select id,'2026-12-07' from atletas;
insert into sessoes_treino(semana_id,atleta_id,data,tipo,descricao) select s.id,s.atleta_id,'2026-12-08','intervalado','6x1km' from semanas_treino s;
reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
update sessoes_treino set feito = true, adaptado = true, comentario_atleta = 'Fiz 40 min leves, panturrilha travada';
select 'atleta adaptou', feito::text, adaptado::text, comentario_atleta from sessoes_treino; reset role;
\set ON_ERROR_STOP 0
\echo 'atleta tenta mudar a descrição (deve falhar):'
set role authenticated; set request.jwt.claim.sub = :at1;
update sessoes_treino set descricao = 'nada';
reset role;
