\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set nut '''00000000-0000-0000-0000-0000000000b1'''
\set tre '''00000000-0000-0000-0000-0000000000e1'''
\set fis '''00000000-0000-0000-0000-0000000000f1'''
\set son '''00000000-0000-0000-0000-0000000000d1'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('n@x.com','Moacir','profissional','nutri'),('t@x.com','Bruno','profissional','treino'),('f@x.com','Lin','profissional','fisio'),('s@x.com','Ern','profissional','sono');
insert into atletas(nome,email) values ('A1','a1@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:nut,'n@x.com'),(:tre,'t@x.com'),(:fis,'f@x.com'),(:son,'s@x.com'),(:at1,'a1@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:nut::uuid,'nutri' from atletas;
insert into vinculos(atleta_id,profissional_id,area) select id,:tre::uuid,'treino' from atletas;
insert into vinculos(atleta_id,profissional_id,area) select id,:fis::uuid,'fisio' from atletas;
insert into vinculos(atleta_id,profissional_id,area) select id,:son::uuid,'sono' from atletas;
reset role;
set role authenticated; set request.jwt.claim.sub = :fis;
insert into prescricoes(atleta_id,area,titulo,itens) select id,'fisio','Excêntrico tibial','[{"nome":"Elevação de panturrilha excêntrica","series":"3","reps":"15","frequencia":3}]' from atletas;
select 'fisio lançou, autor', autor_nome from prescricoes;
\set ON_ERROR_STOP 0
\echo 'fisio tenta prescrever nutrição (deve falhar):'
insert into prescricoes(atleta_id,area,titulo) select id,'nutri','x' from atletas;
\set ON_ERROR_STOP 1
reset role;
set role authenticated; set request.jwt.claim.sub = :nut;
insert into prescricoes(atleta_id,area,titulo,texto) select id,'nutri','Plano base','Café antes do treino.' from atletas;
select 'nutri vê', count(*)::text from prescricoes; reset role;
set role authenticated; set request.jwt.claim.sub = :tre; select 'treino vê', count(*)::text from prescricoes;
\set ON_ERROR_STOP 0
\echo 'treino tenta prescrever (deve falhar):'
insert into prescricoes(atleta_id,area,titulo) select id,'fisio','x' from atletas;
\set ON_ERROR_STOP 1
reset role;
set role authenticated; set request.jwt.claim.sub = :son; select 'sono vê', count(*)::text from prescricoes; reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
select 'atleta vê', count(*)::text from prescricoes;
insert into prescricao_registros(prescricao_id,atleta_id,data) select id,atleta_id,current_date from prescricoes where area='fisio';
select 'atleta marcou', count(*)::text from prescricao_registros;
\set ON_ERROR_STOP 0
\echo 'atleta tenta editar a prescrição (deve falhar silencioso: 0 linhas):'
update prescricoes set titulo='hack';
\set ON_ERROR_STOP 1
select 'título intacto', string_agg(titulo, ',' order by titulo) from prescricoes;
reset role;
set role authenticated; set request.jwt.claim.sub = :fis; select 'fisio vê adesão', count(*)::text from prescricao_registros;
\set ON_ERROR_STOP 0
\echo 'fisio tenta marcar pelo atleta (deve falhar):'
insert into prescricao_registros(prescricao_id,atleta_id,data) select id,atleta_id,current_date-1 from prescricoes where area='fisio';
\set ON_ERROR_STOP 1
reset role;
set role authenticated; set request.jwt.claim.sub = :adm;
select 'avisos de prescrição', count(*)::text, string_agg(titulo, ' | ') from avisos where tabela='prescricoes';
reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
insert into prescricao_registros(prescricao_id,atleta_id,data,item) select id,atleta_id,current_date,0 from prescricoes where area='nutri';
insert into prescricao_registros(prescricao_id,atleta_id,data,item) select id,atleta_id,current_date,1 from prescricoes where area='nutri';
select 'refeições marcadas hoje', count(*)::text from prescricao_registros r join prescricoes p on p.id=r.prescricao_id where p.area='nutri';
\set ON_ERROR_STOP 0
\echo 'marcar a mesma refeição duas vezes (deve falhar):'
insert into prescricao_registros(prescricao_id,atleta_id,data,item) select id,atleta_id,current_date,0 from prescricoes where area='nutri';
\set ON_ERROR_STOP 1
reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
insert into prescricao_comentarios(prescricao_id,atleta_id,evento,texto) select id,atleta_id,'Longão 25 km','Gel a cada 40 min funcionou; enjoei no fim.' from prescricoes where area='nutri';
reset role;
set role authenticated; set request.jwt.claim.sub = :nut; select 'nutri lê comentário', count(*)::text from prescricao_comentarios;
\set ON_ERROR_STOP 0
\echo 'nutri tenta comentar pelo atleta (deve falhar):'
insert into prescricao_comentarios(prescricao_id,atleta_id,texto) select id,atleta_id,'x' from prescricoes where area='nutri';
\set ON_ERROR_STOP 1
reset role;
