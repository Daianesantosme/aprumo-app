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
set role authenticated; set request.jwt.claim.sub = :at1;
update sessoes_treino set feito = true, adaptado = true, adaptacao_tipo = 'mais', comentario_atleta = 'Fiz 12 km, estava bem';
update sessoes_treino set adaptacao_ok = true;
select 'atleta não aprova a própria adaptação', adaptacao_ok is null from sessoes_treino; reset role;
set role authenticated; set request.jwt.claim.sub = :tre;
update sessoes_treino set adaptacao_ok = false;
select 'treinador avaliou', adaptacao_ok::text, adaptacao_tipo from sessoes_treino; reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
update sessoes_treino set comentario_atleta = 'Fiz 12 km, estava bem e sem dor';
select 'atleta mudou: volta a avaliar', adaptacao_ok is null from sessoes_treino; reset role;
\set ON_ERROR_STOP 0
\echo 'tipo inválido (deve falhar):'
set role authenticated; set request.jwt.claim.sub = :at1;
update sessoes_treino set adaptacao_tipo = 'outro';
\set ON_ERROR_STOP 1
set role authenticated; set request.jwt.claim.sub = :at1;
update sessoes_treino set feito_km = 8.2, feito_tempo_s = 2700;
select 'atleta registrou km e tempo', feito_km, feito_tempo_s from sessoes_treino; reset role;
