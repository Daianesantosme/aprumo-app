\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
\set fis '''00000000-0000-0000-0000-0000000000f1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('fis@x.com','Linaldo','profissional','fisio');
insert into auth.users values (:adm,'dai@x.com'),(:fis,'fis@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atletas(nome,email,status) values ('novo','novo@x.com','pre_cadastro');
reset role;
insert into auth.users values (:at1,'novo@x.com');
set role authenticated; set request.jwt.claim.sub = :at1;
update atletas set consentimento_lgpd_em=now(), nome='Maria Teste', nascimento='1988-02-02', sexo='F', objetivo='Sub 4h maratona', saude='Condromalácia joelho D', status='em_analise' where id=meu_atleta();
select nome, status, cadastro_enviado_em is not null enviado from atletas;
\set ON_ERROR_STOP 0
\echo 'depois de enviado, atleta tenta mudar objetivo (deve falhar):'
update atletas set objetivo='outro' where id=meu_atleta();
\echo 'atleta tenta se aprovar (deve falhar):'
update atletas set status='ativo' where id=meu_atleta();
\set ON_ERROR_STOP 1
reset role;
set role authenticated; set request.jwt.claim.sub = :adm;
update atletas set status='ativo', aprovado_em=now(), plano='temporada' where email='novo@x.com';
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:fis::uuid,'fisio' from atletas;
insert into perfil_equipe(atleta_id,contexto,pontos_atencao) select id,'Contexto X','Ponto Y' from atletas;
reset role;
set role authenticated; set request.jwt.claim.sub = :fis;
select 'fisio vê perfil_equipe' t, contexto from perfil_equipe;
reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
select 'atleta vê perfil_equipe' t, count(*) from perfil_equipe;
