\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set fis '''00000000-0000-0000-0000-0000000000f1'''
\set son '''00000000-0000-0000-0000-0000000000d1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('f@x.com','Fisio','profissional','fisio'),('s@x.com','Sono','profissional','sono');
insert into atletas(nome,email) values ('A1','a1@x.com'),('A2','a2@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:fis,'f@x.com'),(:son,'s@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:fis::uuid,'fisio' from atletas where nome='A1';
insert into vinculos(atleta_id,profissional_id,area) select id,:son::uuid,'sono' from atletas where nome='A1';
insert into diagnosticos(atleta_id,tipo,notas_internas) select id,'7','x' from atletas;
insert into questionario_respostas(atleta_id,questionario,respostas) select id,'riso','{}' from atletas;
reset role;
set role authenticated; set request.jwt.claim.sub = :fis;
select 'fisio sem permissão vê diag (0)', count(*)::text from diagnosticos;
update perfis set ve_eneagrama = true where id = :fis;
select 'fisio tentou se dar permissão (f)', ve_eneagrama::text from perfis where id = :fis;
reset role;
set role authenticated; set request.jwt.claim.sub = :adm;
update perfis set ve_eneagrama = true where id = :fis;
reset role;
set role authenticated; set request.jwt.claim.sub = :fis;
select 'fisio com permissão vê diag só do vinculado (1)', count(*)::text from diagnosticos;
select 'fisio vê respostas do vinculado (1)', count(*)::text from questionario_respostas;
\set ON_ERROR_STOP 0
update diagnosticos set tipo = '1';
select 'tipo continua 7', string_agg(tipo,',') from diagnosticos;
reset role;
set role authenticated; set request.jwt.claim.sub = :son;
select 'sono não vê diag (0)', count(*)::text from diagnosticos;
reset role;
