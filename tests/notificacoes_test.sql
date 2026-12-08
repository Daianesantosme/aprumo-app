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
insert into perfil_atleta(atleta_id,quem_voce_e) select id,'texto' from atletas;
reset role;
set role authenticated; set request.jwt.claim.sub = :tre;
insert into semanas_treino(atleta_id,inicio) select id,'2026-12-07' from atletas;
insert into sessoes_treino(semana_id,atleta_id,data,tipo,descricao) select s.id,s.atleta_id,d,'rodagem','8 km' from semanas_treino s, (values ('2026-12-08'::date),('2026-12-09'),('2026-12-10')) v(d);
reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
select 'atleta recebeu avisos', titulo from avisos order by criado_em;
insert into push_inscricoes(endpoint,p256dh,auth) values ('https://push.x/1','k','a');
select 'atleta vê a própria inscrição', count(*) from push_inscricoes;
update sessoes_treino set feito = true where data = '2026-12-08';
reset role;
select 'avisos para o atleta (sem os dele mesmo)', count(*) from avisos a join atletas t on t.usuario_id = a.destinatario;
set role authenticated; set request.jwt.claim.sub = :tre;
select 'treinador não vê inscrição do atleta', count(*) from push_inscricoes;
reset role;
\set ON_ERROR_STOP 0
\echo 'admin tenta ler push_config (deve falhar):'
set role authenticated; set request.jwt.claim.sub = :adm;
select * from push_config;
