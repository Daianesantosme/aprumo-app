\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set tre '''00000000-0000-0000-0000-0000000000e1'''
\set son '''00000000-0000-0000-0000-0000000000d1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('t@x.com','Treinador','profissional','treino'),('s@x.com','Sono','profissional','sono');
insert into atletas(nome,email) values ('A1','a1@x.com'),('A2','a2@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:tre,'t@x.com'),(:son,'s@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:tre::uuid,'treino' from atletas where nome='A1';
insert into vinculos(atleta_id,profissional_id,area) select id,:son::uuid,'sono' from atletas where nome='A1';
reset role;
set role authenticated; set request.jwt.claim.sub = :tre;
insert into avaliacoes_fisicas(atleta_id,data,peso_kg) select id,'2026-12-09',70 from atletas where nome='A1';
select 'treinador lançou avaliação do vinculado', count(*) from avaliacoes_fisicas;
reset role;
\set ON_ERROR_STOP 0
\echo 'treinador em atleta não vinculado (deve falhar):'
set role authenticated; set request.jwt.claim.sub = :tre;
insert into avaliacoes_fisicas(atleta_id,data,peso_kg) select id,'2026-12-09',70 from atletas where nome='A2';
reset role;
\echo 'sono lança (deve falhar):'
set role authenticated; set request.jwt.claim.sub = :son;
insert into avaliacoes_fisicas(atleta_id,data,peso_kg) select id,'2026-12-09',70 from atletas where nome='A1';
