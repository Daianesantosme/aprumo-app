\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set fis '''00000000-0000-0000-0000-0000000000f1'''
\set son '''00000000-0000-0000-0000-0000000000d1'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('f@x.com','Linaldo','profissional','fisio'),('s@x.com','Ernesto','profissional','sono');
insert into atletas(nome,email) values ('A1','a1@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:fis,'f@x.com'),(:son,'s@x.com'),(:at1,'a1@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:fis::uuid,'fisio' from atletas;
insert into vinculos(atleta_id,profissional_id,area) select id,:son::uuid,'sono' from atletas;
reset role;
set role authenticated; set request.jwt.claim.sub = :fis;
insert into avaliacoes_fisio(atleta_id,queixa,liberacao,forca) select id,'Dor lateral do joelho','restricoes','[{"teste":"Panturrilha","dir":25,"esq":18,"un":"reps"}]' from atletas;
insert into notas_profissionais(atleta_id,alvo_tipo,alvo_id,para,texto) select atleta_id,'avaliacao_fisio',id,'atleta','Liberada com restrição de descida.' from avaliacoes_fisio;
select 'fisio gravou', count(*)::text, max(autor_nome) from avaliacoes_fisio; reset role;
set role authenticated; set request.jwt.claim.sub = :son; select 'sono lê (0)', count(*)::text from avaliacoes_fisio; reset role;
set role authenticated; set request.jwt.claim.sub = :at1; select 'atleta lê', count(*)::text from avaliacoes_fisio; reset role;
\set ON_ERROR_STOP 0
\echo 'sono tenta escrever (deve falhar):'
set role authenticated; set request.jwt.claim.sub = :son;
insert into avaliacoes_fisio(atleta_id,queixa) select id,'x' from atletas;
reset role;
