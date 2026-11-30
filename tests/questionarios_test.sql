\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set fis '''00000000-0000-0000-0000-0000000000b2'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,areas) values ('lin@x.com','Linaldo','profissional','{fisio}');
insert into atletas(nome,email,status) values ('A1','a1@x.com','em_analise');
insert into auth.users values (:adm,'dai@x.com'),(:fis,'lin@x.com'),(:at1,'a1@x.com');
\i /tmp/aprumo/conteudo.sql
\echo '--- ATLETA em análise'
set role authenticated; set request.jwt.claim.sub = :at1;
select 'itens visíveis (70)' t, count(*)::text from questionario_itens union all select 'chave (0)', count(*)::text from questionario_chave;
insert into questionario_respostas(atleta_id,questionario,respostas) values (meu_atleta(),'riso','{"1":["A"],"2":["X"]}');
update questionario_respostas set respostas='{"1":["A"],"2":["Y"]}', concluido_em=now() where atleta_id=meu_atleta() and questionario='riso';
\set ON_ERROR_STOP 0
\echo '--- atleta tenta mudar depois de concluir (deve falhar)'
update questionario_respostas set respostas='{"1":["C"],"2":["Z"]}' where atleta_id=meu_atleta();
\set ON_ERROR_STOP 1
\echo '--- PROFISSIONAL'
reset role; set role authenticated; set request.jwt.claim.sub = :fis;
select 'respostas (0)' t, count(*)::text from questionario_respostas union all select 'chave (0)', count(*)::text from questionario_chave;
\echo '--- ADMIN'
reset role; set role authenticated; set request.jwt.claim.sub = :adm;
select r.respostas, c.perfil from questionario_respostas r join questionario_chave c on c.questionario='riso' and c.chave = (r.respostas->'1'->>0)||(r.respostas->'2'->>0);
\echo '--- interpretação: admin lê 9, atleta e profissional leem 0'
reset role; \i /tmp/aprumo/interpretacao.sql
set role authenticated; set request.jwt.claim.sub = :adm;
select 'admin tipos (9)' t, count(*)::text from eneagrama_tipos;
reset role; set role authenticated; set request.jwt.claim.sub = :at1;
select 'atleta tipos (0)' t, count(*)::text from eneagrama_tipos;
reset role; set role authenticated; set request.jwt.claim.sub = :fis;
select 'prof tipos (0)' t, count(*)::text from eneagrama_tipos;
