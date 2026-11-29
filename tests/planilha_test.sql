\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set tre '''00000000-0000-0000-0000-0000000000e1'''
\set fis '''00000000-0000-0000-0000-0000000000f1'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
\set at2 '''00000000-0000-0000-0000-0000000000c2'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('tre@x.com','Bruno','profissional','treino'),('fis@x.com','Linaldo','profissional','fisio');
insert into atletas(nome,email,treino_origem) values ('Externo','ext@x.com','externo'),('Auto','auto@x.com','autoprescrito');
insert into auth.users values (:adm,'dai@x.com'),(:tre,'tre@x.com'),(:fis,'fis@x.com'),(:at1,'ext@x.com'),(:at2,'auto@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:fis::uuid,'fisio' from atletas where nome='Externo';
-- admin lança em nome do Márcio
insert into semanas_treino(atleta_id,inicio,prescrito_tipo,prescrito_por) select id,'2026-11-30','externo','Márcio Souza' from atletas where nome='Externo';
insert into sessoes_treino(semana_id,atleta_id,data,tipo,descricao) select s.id,s.atleta_id,'2026-11-30','intervalado','6x1km' from semanas_treino s;
reset role;
\echo '--- atleta externo ---'
set role authenticated; set request.jwt.claim.sub = :at1;
select prescrito_tipo, prescrito_por, lancado_por_nome from semanas_treino;
update sessoes_treino set feito=true, comentario_atleta='ok, pesado' where atleta_id=meu_atleta();
\set ON_ERROR_STOP 0
\echo 'atleta externo tenta mudar a prescrição (deve falhar):'
update sessoes_treino set descricao='3x1km' where atleta_id=meu_atleta();
\echo 'atleta externo tenta criar semana (deve falhar):'
insert into semanas_treino(atleta_id,inicio) values (meu_atleta(),'2026-12-07');
\set ON_ERROR_STOP 1
reset role;
\echo '--- fisio vinculado vê ---'
set role authenticated; set request.jwt.claim.sub = :fis;
select descricao, feito, comentario_atleta from sessoes_treino;
\set ON_ERROR_STOP 0
\echo 'fisio tenta lançar treino (deve falhar):'
insert into semanas_treino(atleta_id,inicio) select id,'2026-12-07' from atletas;
\set ON_ERROR_STOP 1
reset role;
\echo '--- autoprescrito ---'
set role authenticated; set request.jwt.claim.sub = :at2;
insert into semanas_treino(atleta_id,inicio,prescrito_tipo,prescrito_por) values (meu_atleta(),'2026-11-30','externo','Tentando fingir');
select prescrito_tipo, prescrito_por from semanas_treino;
insert into sessoes_treino(semana_id,atleta_id,data,descricao) select id, atleta_id, '2026-12-01','Rodagem 10k' from semanas_treino;
update sessoes_treino set descricao='Rodagem 12k';
select descricao from sessoes_treino;
reset role;
\echo '--- treinador vinculado ao autoprescrito? não; vincula ao Externo e lança ---'
set role authenticated; set request.jwt.claim.sub = :adm;
insert into vinculos(atleta_id,profissional_id,area) select id,:tre::uuid,'treino' from atletas where nome='Externo';
reset role;
set role authenticated; set request.jwt.claim.sub = :tre;
insert into semanas_treino(atleta_id,inicio) select id,'2026-12-07' from atletas;
select inicio, prescrito_tipo, prescrito_por from semanas_treino order by inicio;
