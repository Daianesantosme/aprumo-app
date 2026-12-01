\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set nut '''00000000-0000-0000-0000-0000000000b1'''
\set tre '''00000000-0000-0000-0000-0000000000e1'''
\set fis '''00000000-0000-0000-0000-0000000000f1'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('n@x.com','Moacir','profissional','nutri'),('t@x.com','Bruno','profissional','treino'),('f@x.com','Lin','profissional','fisio');
insert into atletas(nome,email) values ('A1','a1@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:nut,'n@x.com'),(:tre,'t@x.com'),(:fis,'f@x.com'),(:at1,'a1@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:nut::uuid,'nutri' from atletas;
insert into vinculos(atleta_id,profissional_id,area) select id,:tre::uuid,'treino' from atletas;
insert into vinculos(atleta_id,profissional_id,area) select id,:fis::uuid,'fisio' from atletas;
\set ON_ERROR_STOP 0
\echo 'admin envia sem autorização (deve falhar):'
insert into avaliacao_fotos(atleta_id,caminho) select id,'x/1.jpg' from atletas;
\set ON_ERROR_STOP 1
reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
update atletas set consentimento_fotos_em = now();
select 'atleta autorizou', (consentimento_fotos_em is not null)::text from atletas;
reset role;
set role authenticated; set request.jwt.claim.sub = :adm;
insert into avaliacao_fotos(atleta_id,caminho,angulo) select id,'x/1.jpg','frente' from atletas;
insert into avaliacao_fotos(atleta_id,caminho,angulo) select id,'x/2.jpg','costas' from atletas;
select 'admin vê', count(*)::text from avaliacao_fotos;
select 'aviso de autorização', count(*)::text from avisos where titulo like 'Fotos da avaliação autorizadas%';
reset role;
set role authenticated; set request.jwt.claim.sub = :nut;  select 'nutri vê', count(*)::text from avaliacao_fotos; reset role;
set role authenticated; set request.jwt.claim.sub = :tre;  select 'treino vê', count(*)::text from avaliacao_fotos;
\set ON_ERROR_STOP 0
\echo 'treino tenta enviar (deve falhar):'
insert into avaliacao_fotos(atleta_id,caminho) select id,'x/3.jpg' from atletas;
\set ON_ERROR_STOP 1
reset role;
set role authenticated; set request.jwt.claim.sub = :fis;  select 'fisio vê (0)', count(*)::text from avaliacao_fotos; reset role;
set role authenticated; set request.jwt.claim.sub = :at1;  select 'atleta vê', count(*)::text from avaliacao_fotos;
update atletas set consentimento_fotos_em = null;
select 'atleta após retirar (0)', count(*)::text from avaliacao_fotos; reset role;
set role authenticated; set request.jwt.claim.sub = :nut;  select 'nutri após retirada (0)', count(*)::text from avaliacao_fotos; reset role;
set role authenticated; set request.jwt.claim.sub = :adm;
select 'admin ainda vê p/ apagar', count(*)::text from avaliacao_fotos;
select 'aviso de retirada', count(*)::text from avisos where titulo like 'Autorização de fotos RETIRADA%';
delete from avaliacao_fotos; select 'apagadas', count(*)::text from avaliacao_fotos;
reset role;
