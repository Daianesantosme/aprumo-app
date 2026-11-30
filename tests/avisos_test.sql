\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set fis '''00000000-0000-0000-0000-0000000000b2'''
\set nut '''00000000-0000-0000-0000-0000000000b3'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,areas) values ('lin@x.com','Linaldo','profissional','{fisio}'), ('moc@x.com','Moacir','profissional','{nutri}');
insert into auth.users values (:adm,'dai@x.com'),(:fis,'lin@x.com'),(:nut,'moc@x.com'),(:at1,'a1@x.com');
insert into produtos(nome,tipo,direitos) values ('P','pacote','{planejamento,fisio}');
insert into atletas(nome,email,status) values ('Atleta Um','a1@x.com','ativo');
insert into atleta_produtos(atleta_id,produto_id,inicio) select a.id,p.id,current_date from atletas a, produtos p;
\echo '--- ADMIN escreve história e recado (sem aviso para ela mesma)'
set role authenticated; set request.jwt.claim.sub = :adm;
insert into vinculos(atleta_id,profissional_id,area) select id, :fis, 'fisio' from atletas;
insert into historia_atleta(atleta_id,resumo,importancia) select id,'Corre desde 2017','Lugar de identidade' from atletas;
insert into historia_marcos(atleta_id,tipo,quando,titulo,impacto,intensidade,importancia,areas) select id,'marco','2025','Quebra no km 35','negativo',5,'Medo de repetir','{fisio}' from atletas;
insert into recados(atleta_id,texto) select id,'Bem-vindo ao mural' from atletas;
select 'avisos da admin (0)' t, count(*)::text from avisos;
\echo '--- FISIO vinculado: lê história e mural, escreve recado e relatório'
reset role; set role authenticated; set request.jwt.claim.sub = :fis;
select 'historia (1)' t, count(*)::text from historia_atleta union all select 'marcos (1)', count(*)::text from historia_marcos union all select 'recados (1)', count(*)::text from recados;
insert into recados(atleta_id,texto,autor_nome) select id,'Joelho ok, liberar subida','Falsificado' from atletas;
select autor_nome, autor_area from recados where texto like 'Joelho%';
insert into relatorios(atleta_id,area,resumo) select id,'fisio','Sessão 1' from atletas;
\set ON_ERROR_STOP 0
\echo '--- fisio tenta escrever na história (deve falhar)'
insert into historia_marcos(atleta_id,titulo) select id,'x' from atletas;
\set ON_ERROR_STOP 1
\echo '--- NUTRI não vinculado: não vê nada'
reset role; set role authenticated; set request.jwt.claim.sub = :nut;
select 'historia (0)' t, count(*)::text from historia_atleta union all select 'recados (0)', count(*)::text from recados;
\echo '--- ATLETA: não vê história nem mural; check-in com dor gera aviso'
reset role; set role authenticated; set request.jwt.claim.sub = :at1;
select 'historia (0)' t, count(*)::text from historia_marcos union all select 'recados (0)', count(*)::text from recados;
insert into checkins(atleta_id,sono,energia,dor) values (meu_atleta(),3,3,6);
\echo '--- ADMIN: avisos recebidos'
reset role; set role authenticated; set request.jwt.claim.sub = :adm;
select titulo, autor_nome, link like '#/a/%' link_ok from avisos order by criado_em;
update avisos set lido_em = now(), titulo = 'hackeado';
select 'lidos' t, count(*)::text from avisos where lido_em is not null union all select 'titulo intacto', count(*)::text from avisos where titulo <> 'hackeado';
\echo '--- fisio não vê avisos da admin'
reset role; set role authenticated; set request.jwt.claim.sub = :fis;
select 'avisos fisio (0)' t, count(*)::text from avisos;
