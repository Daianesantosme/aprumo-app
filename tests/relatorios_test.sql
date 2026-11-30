\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set fis '''00000000-0000-0000-0000-0000000000b2'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
\set at2 '''00000000-0000-0000-0000-0000000000c2'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,areas) values ('lin@x.com','Linaldo','profissional','{fisio}');
insert into atletas(nome,email) values ('A1','a1@x.com'),('A2','a2@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:fis,'lin@x.com'),(:at1,'a1@x.com'),(:at2,'a2@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:fis::uuid,'fisio' from atletas where nome='A1';
insert into perfil_atleta(atleta_id,motivacao,perguntas_pre) select id,'Viver a experiência por inteiro','Esse ritmo é o meu plano?' from atletas;
insert into perfil_equipe(atleta_id,perfil_comportamental,instrucao_circulos) select id,'Move-se pela experiência','Rende mais em grupo' from atletas where nome='A1';
insert into documentos(atleta_id,tipo,titulo,caminho,visivel_atleta,visivel_equipe) select id,'diagnostico','Diag','x/d.pdf',true,false from atletas where nome='A1';
insert into documentos(atleta_id,tipo,titulo,caminho,visivel_atleta,visivel_equipe) select id,'ficha_tecnica','Ficha','x/f.pdf',false,true from atletas where nome='A1';
update diagnosticos set forcas='x' where false;
insert into diagnosticos(atleta_id,tipo,forcas,comunicacao,decisao) select id,'7','Leitura de cenário','Direto','Rápido' from atletas where nome='A1';
\echo '--- ATLETA A1'
reset role; set role authenticated; set request.jwt.claim.sub = :at1;
select 'perfil_atleta (só o seu: 1)' t, count(*)::text from perfil_atleta
union all select 'documentos (só diagnóstico)', string_agg(tipo, ',') from documentos
union all select 'diagnosticos (0)', count(*)::text from diagnosticos
union all select 'perfil_equipe (0)', count(*)::text from perfil_equipe;
\echo '--- PROFISSIONAL (fisio de A1)'
reset role; set role authenticated; set request.jwt.claim.sub = :fis;
select 'perfil_atleta (0)' t, count(*)::text from perfil_atleta
union all select 'documentos (só ficha técnica)', string_agg(tipo, ',') from documentos
union all select 'diagnosticos (0)', count(*)::text from diagnosticos
union all select 'perfil_equipe (1, com instrução)', count(*)::text || ' ' || max(instrucao_circulos) from perfil_equipe;
\set ON_ERROR_STOP 0
\echo '--- atleta tenta escrever na própria ficha rápida (deve falhar)'
reset role; set role authenticated; set request.jwt.claim.sub = :at1;
update perfil_atleta set motivacao='hack' where atleta_id = meu_atleta();
select motivacao from perfil_atleta;
