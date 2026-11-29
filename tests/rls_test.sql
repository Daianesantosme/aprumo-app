\set ON_ERROR_STOP 1
-- IDs fixos
\set adm  '''00000000-0000-0000-0000-00000000000a'''
\set fis  '''00000000-0000-0000-0000-0000000000f1'''
\set fis2 '''00000000-0000-0000-0000-0000000000f2'''
\set nut  '''00000000-0000-0000-0000-0000000000b1'''
\set at1  '''00000000-0000-0000-0000-0000000000c1'''
\set at2  '''00000000-0000-0000-0000-0000000000c2'''
\set intr '''00000000-0000-0000-0000-0000000000ee'''

-- convites e cadastros feitos ANTES do primeiro login
insert into convites(email,nome,papel) values ('dai@aprumo.com','Daiane','admin');
insert into convites(email,nome,papel,area) values
 ('linaldo@x.com','Linaldo','profissional','fisio'),
 ('fisio2@x.com','Fisio Dois','profissional','fisio'),
 ('moacir@x.com','Moacir','profissional','nutri');
insert into atletas(nome,email,condicao) values ('Atleta Um','um@x.com','probono'),('Atleta Dois','dois@x.com','probono');
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';

-- primeiros logins
insert into auth.users values (:adm,'dai@aprumo.com'),(:fis,'LINALDO@x.com'),(:fis2,'fisio2@x.com'),
 (:nut,'moacir@x.com'),(:at1,'um@x.com'),(:at2,'dois@x.com'),(:intr,'curioso@x.com');
select email, papel, area from perfis order by email;

-- ADMIN monta vínculos, briefings, diagnóstico
set role authenticated; set request.jwt.claim.sub = :adm;
insert into vinculos(atleta_id,profissional_id,area) select id, :fis::uuid,'fisio' from atletas where nome='Atleta Um';
insert into vinculos(atleta_id,profissional_id,area) select id, :nut::uuid,'nutri' from atletas where nome='Atleta Um';
insert into vinculos(atleta_id,profissional_id,area) select id, :fis2::uuid,'fisio' from atletas where nome='Atleta Dois';
insert into briefings(atleta_id,area,conteudo) select id,'fisio','BRIEF FISIO A1' from atletas where nome='Atleta Um';
insert into briefings(atleta_id,area,conteudo) select id,'nutri','BRIEF NUTRI A1' from atletas where nome='Atleta Um';
insert into diagnosticos(atleta_id,tipo,notas_internas) select id,'8 social','SEGREDO' from atletas where nome='Atleta Um';
insert into planos(atleta_id,titulo,conteudo) select id,'Temporada 2027','plano' from atletas where nome='Atleta Um';
insert into planos(atleta_id,titulo,conteudo,visivel_atleta) select id,'Rascunho','x',false from atletas where nome='Atleta Um';
insert into provas(atleta_id,nome) select id,'UTMB Paraty' from atletas where nome='Atleta Um';
reset role;

\echo '--- FISIO (Linaldo, vinculado A1) ---'
set role authenticated; set request.jwt.claim.sub = :fis;
select 'atletas' t, string_agg(nome, ',') from atletas
union all select 'briefings', string_agg(conteudo, ',') from briefings
union all select 'diagnosticos', count(*)::text from diagnosticos
union all select 'planos', count(*)::text from planos
union all select 'perfis', string_agg(email, ',') from perfis;
insert into relatorios(atleta_id,area,resumo,compartilhar_equipe,visivel_atleta)
  select id,'fisio','Sessão 1 joelho',true,true from atletas where nome='Atleta Um';
select autor_nome, lido_admin_em from relatorios;
\echo 'fisio tentando relatório de nutri (deve falhar):'
\set ON_ERROR_STOP 0
insert into relatorios(atleta_id,area,resumo) select id,'nutri','fake' from atletas where nome='Atleta Um';
\echo 'fisio tentando virar admin (deve falhar):'
update perfis set papel='admin' where id = auth.uid();
\echo 'fisio tentando atleta 2 (deve inserir 0):'
insert into relatorios(atleta_id,area,resumo) select id,'fisio','x' from atletas where nome='Atleta Dois';
\set ON_ERROR_STOP 1
reset role;

\echo '--- NUTRI (Moacir, vinculado A1) ---'
set role authenticated; set request.jwt.claim.sub = :nut;
select 'briefings' t, string_agg(conteudo, ',') from briefings
union all select 'relatorios (vê o do fisio?)', string_agg(resumo, ',') from relatorios
union all select 'equipe', string_agg(nome||':'||area, ',') from equipe((select id from atletas where nome='Atleta Um'));
insert into relatorios(atleta_id,area,resumo,compartilhar_equipe,visivel_atleta)
  select id,'nutri','Nutri privado',false,false from atletas where nome='Atleta Um';
reset role;

\echo '--- FISIO2 (vinculado só A2) ---'
set role authenticated; set request.jwt.claim.sub = :fis2;
select 'atletas' t, string_agg(nome, ',') from atletas
union all select 'relatorios', count(*)::text from relatorios
union all select 'briefings', count(*)::text from briefings;
reset role;

\echo '--- ATLETA UM ---'
set role authenticated; set request.jwt.claim.sub = :at1;
select 'atletas' t, string_agg(nome, ',') from atletas
union all select 'briefings', count(*)::text from briefings
union all select 'diagnosticos', count(*)::text from diagnosticos
union all select 'planos', string_agg(titulo, ',') from planos
union all select 'relatorios', string_agg(resumo, ',') from relatorios
union all select 'provas', string_agg(nome, ',') from provas
union all select 'vinculos', count(*)::text from vinculos
union all select 'equipe', string_agg(nome||':'||area, ',') from equipe((select id from atletas limit 1));
update atletas set consentimento_lgpd_em = now(), telefone='219999' where id = meu_atleta();
insert into checkins(atleta_id,sono,energia,dor) values (meu_atleta(),4,3,2);
\set ON_ERROR_STOP 0
\echo 'atleta tentando mudar o próprio plano/condição (deve falhar):'
update atletas set condicao='pago' where id = meu_atleta();
\echo 'atleta tentando check-in no atleta 2 (deve falhar):'
insert into checkins(atleta_id,sono) select id,1 from atletas where nome='Atleta Dois';
\set ON_ERROR_STOP 1
reset role;

\echo '--- ATLETA DOIS ---'
set role authenticated; set request.jwt.claim.sub = :at2;
select 'atletas' t, string_agg(nome, ',') from atletas
union all select 'relatorios', count(*)::text from relatorios
union all select 'checkins', count(*)::text from checkins
union all select 'equipe A1 (deve vazio)', count(*)::text from equipe((select id from atletas where nome='Atleta Um'));
reset role;

\echo '--- INTRUSO (pendente) ---'
set role authenticated; set request.jwt.claim.sub = :intr;
select 'atletas' t, count(*)::text from atletas union all select 'relatorios', count(*)::text from relatorios
union all select 'perfis', count(*)::text from perfis union all select 'convites', count(*)::text from convites;
reset role;

\echo '--- ANON ---'
set role anon;
\set ON_ERROR_STOP 0
select count(*) from atletas;
\set ON_ERROR_STOP 1
reset role;

\echo '--- TROCA DE FISIO: A1 passa de Linaldo para Fisio2; histórico deve ir junto ---'
set role authenticated; set request.jwt.claim.sub = :adm;
update vinculos set ativo=false, fim=current_date, motivo_troca='atleta pediu' where area='fisio' and atleta_id=(select id from atletas where nome='Atleta Um');
insert into vinculos(atleta_id,profissional_id,area) select id, :fis2::uuid,'fisio' from atletas where nome='Atleta Um';
select 'admin vê relatórios', count(*)::text from relatorios;
reset role;
set role authenticated; set request.jwt.claim.sub = :fis2;
select 'fisio2 vê relatorios de A1', string_agg(resumo, ',') from relatorios where atleta_id=(select id from atletas where nome='Atleta Um')
union all select 'fisio2 briefing', string_agg(conteudo, ',') from briefings;
reset role;
set role authenticated; set request.jwt.claim.sub = :fis;
select 'linaldo após troca: atletas', count(*)::text from atletas
union all select 'linaldo após troca: relatórios próprios', string_agg(resumo, ',') from relatorios;
reset role;
