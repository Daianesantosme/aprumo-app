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
insert into sessoes_treino(semana_id,atleta_id,data,tipo,descricao) select s.id,s.atleta_id,'2026-12-08','rodagem','8 km leve' from semanas_treino s;
reset role;
-- a função do relógio (service_role) marca
set role service_role;
update sessoes_treino set feito = true, feito_origem = 'relogio', feito_km = 8.1, feito_tempo_s = 2700 where feito is null and feito_origem is null;
select 'relógio marcou', feito, feito_origem from sessoes_treino; reset role;
-- o atleta desfaz: vira "desmarcado" e o relógio não marca de novo
set role authenticated; set request.jwt.claim.sub = :at1;
update sessoes_treino set feito = null, feito_km = null, feito_tempo_s = null;
select 'atleta desfez', feito is null, feito_origem from sessoes_treino; reset role;
set role service_role;
update sessoes_treino set feito = true, feito_origem = 'relogio' where feito is null and feito_origem is null;
select 'relógio não remarca', feito is null, feito_origem from sessoes_treino; reset role;
-- o atleta marca à mão: deixa de ser do relógio
set role authenticated; set request.jwt.claim.sub = :at1;
update sessoes_treino set feito = true;
select 'atleta marcou à mão', feito, feito_origem is null from sessoes_treino;
update sessoes_treino set feito_origem = 'relogio';
select 'atleta não forja origem', feito_origem is null from sessoes_treino; reset role;
