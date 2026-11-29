\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set nut '''00000000-0000-0000-0000-0000000000b1'''
\set tre '''00000000-0000-0000-0000-0000000000e1'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('moacir@x.com','Moacir','profissional','nutri'),('tre@x.com','Bruno','profissional','treino');
insert into atletas(nome,email) values ('A1','a1@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:nut,'moacir@x.com'),(:tre,'tre@x.com'),(:at1,'a1@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:nut::uuid,'nutri' from atletas;
insert into vinculos(atleta_id,profissional_id,area) select id,:tre::uuid,'treino' from atletas;
insert into avaliacoes_fisicas(atleta_id,peso_kg,triceps,coxa) select id,58,12,18 from atletas;
select 'catalogo' t, count(*)::text from provas_catalogo;
reset role;
set role authenticated; set request.jwt.claim.sub = :nut;
insert into avaliacoes_fisicas(atleta_id,peso_kg) select id,57.5 from atletas;
select 'nutri vê', count(*)::text, string_agg(avaliador_nome, ',') from avaliacoes_fisicas;
reset role;
set role authenticated; set request.jwt.claim.sub = :tre;
select 'treinador vê', count(*)::text from avaliacoes_fisicas;
\set ON_ERROR_STOP 0
\echo 'treinador tenta lançar (deve falhar):'
insert into avaliacoes_fisicas(atleta_id,peso_kg) select id,1 from atletas;
\set ON_ERROR_STOP 1
reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
select 'atleta vê', count(*)::text from avaliacoes_fisicas union all select 'atleta vê catálogo', count(*)::text from provas_catalogo;
