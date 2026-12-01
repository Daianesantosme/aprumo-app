\set ON_ERROR_STOP 1
\set adm  '''00000000-0000-0000-0000-00000000000a'''
\set fis  '''00000000-0000-0000-0000-0000000000f1'''
\set at1  '''00000000-0000-0000-0000-0000000000c1'''
\set at2  '''00000000-0000-0000-0000-0000000000c2'''
insert into convites(email,nome,papel) values ('dai@aprumo.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('linaldo@x.com','Linaldo','profissional','fisio');
insert into atletas(nome,email,condicao) values ('Atleta Um','um@x.com','probono'),('Atleta Dois','dois@x.com','probono');
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into auth.users values (:adm,'dai@aprumo.com'),(:fis,'linaldo@x.com'),(:at1,'um@x.com'),(:at2,'dois@x.com');

set role authenticated; set request.jwt.claim.sub = :adm;
insert into vinculos(atleta_id,profissional_id,area) select id, :fis::uuid,'fisio' from atletas where nome='Atleta Um';
insert into planos(atleta_id,titulo,conteudo) select id,'Temporada','x' from atletas where nome='Atleta Um';
insert into planos(atleta_id,titulo,conteudo,visivel_atleta) select id,'Rascunho','x',false from atletas where nome='Atleta Um';
insert into planos_marcos(plano_id,chave) select id,'DEZ/26|admin marcou' from planos where titulo='Temporada';
reset role;

\echo '--- atleta 1 marca e desmarca no plano visível ---'
set role authenticated; set request.jwt.claim.sub = :at1;
insert into planos_marcos(plano_id,chave) select id,'DEZ/26|Avaliação física' from planos where titulo='Temporada';
select 'at1 vê' t, count(*)::text from planos_marcos;
delete from planos_marcos where chave='DEZ/26|admin marcou';
select 'at1 depois de desmarcar' t, count(*)::text from planos_marcos;
\echo '--- atleta 1 não marca no rascunho (erro esperado) ---'
\set ON_ERROR_STOP 0
insert into planos_marcos(plano_id,chave) select id,'X' from planos where titulo='Rascunho';
\set ON_ERROR_STOP 1
reset role;

\echo '--- fisio vinculado lê mas não marca ---'
set role authenticated; set request.jwt.claim.sub = :fis;
select 'fis vê' t, count(*)::text from planos_marcos;
\set ON_ERROR_STOP 0
insert into planos_marcos(plano_id,chave) select id,'Y' from planos where titulo='Temporada';
\set ON_ERROR_STOP 1
delete from planos_marcos;
reset role;
select 'depois do fis tentar apagar' t, count(*)::text from planos_marcos;

\echo '--- atleta 2 não vê nem marca ---'
set role authenticated; set request.jwt.claim.sub = :at2;
select 'at2 vê' t, count(*)::text from planos_marcos;
reset role;

\echo '--- apagar o plano apaga os marcos ---'
delete from planos where titulo='Temporada';
select 'restantes' t, count(*)::text from planos_marcos;
