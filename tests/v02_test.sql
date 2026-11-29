\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set nut '''00000000-0000-0000-0000-0000000000b1'''
\set par '''00000000-0000-0000-0000-0000000000d1'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
\set at2 '''00000000-0000-0000-0000-0000000000c2'''
\set tre '''00000000-0000-0000-0000-0000000000e1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('moacir@x.com','Moacir','profissional','nutri'),('treino@x.com','Bruno','profissional','treino');
insert into convites(email,nome,papel,area,organizacao) values ('nutri.parceiro@x.com','Nutri Parceiro','parceiro','nutri','Assessoria Z');
insert into atletas(nome,email) values ('Atleta Um','um@x.com'),('Atleta Dois','dois@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:nut,'moacir@x.com'),(:par,'nutri.parceiro@x.com'),(:at1,'um@x.com'),(:at2,'dois@x.com'),(:tre,'treino@x.com');
select email,papel,area from perfis order by email;

set role authenticated; set request.jwt.claim.sub = :adm;
-- A1 só comprou Planejamento anual + Exame do sono; A2 comprou o pacote piloto
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where a.nome='Atleta Um' and p.nome in ('Planejamento anual','Exame do sono');
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where a.nome='Atleta Dois' and p.nome='Piloto pro bono';
select a.nome, direitos(a.id) from atletas a order by a.nome;
\set ON_ERROR_STOP 0
\echo 'vincular nutri ao A1 sem direito (deve falhar):'
insert into vinculos(atleta_id,profissional_id,area) select id,:nut::uuid,'nutri' from atletas where nome='Atleta Um';
\echo 'vincular treinador na área errada (deve falhar):'
insert into vinculos(atleta_id,profissional_id,area) select id,:tre::uuid,'nutri' from atletas where nome='Atleta Dois';
\set ON_ERROR_STOP 1
insert into vinculos(atleta_id,profissional_id,area) select id,:nut::uuid,'nutri' from atletas where nome='Atleta Dois';
insert into parceiros_atleta(atleta_id,parceiro_id,resumo) select id,:par::uuid,'Objetivo: maratona sub 3h30. Fase de base.' from atletas where nome='Atleta Um';
insert into provas(atleta_id,nome,data) select id,'Maratona do Rio',current_date+180 from atletas where nome='Atleta Um';
insert into relatorios(atleta_id,area,resumo) select id,'mentoria','sessão mentoria' from atletas where nome='Atleta Um';
insert into eventos(titulo,data,vagas,condutor_id) values ('In-trail Tijuca', current_date+7, 1, :adm);
insert into eventos(titulo,data,condutor_id) values ('Treino de subida', current_date+10, :tre);
reset role;

\echo '--- PARCEIRO ---'
set role authenticated; set request.jwt.claim.sub = :par;
select 'atletas (tabela)' t, count(*)::text from atletas union all select 'relatorios', count(*)::text from relatorios
union all select 'provas (tabela)', count(*)::text from provas union all select 'checkins', count(*)::text from checkins;
select nome, resumo, provas from parceiro_painel();
insert into atualizacoes_parceiro(atleta_id,texto) select atleta_id,'Dieta atualizada' from parceiro_painel();
select parceiro_nome, texto, lido_em from atualizacoes_parceiro;
\set ON_ERROR_STOP 0
\echo 'parceiro manda atualização de atleta que não é dele (deve falhar):'
insert into atualizacoes_parceiro(atleta_id,texto) select id,'x' from atletas where nome='Atleta Dois';
insert into atualizacoes_parceiro(atleta_id,texto) values ((select atleta_id from atleta_produtos limit 0), 'x');
\set ON_ERROR_STOP 1
reset role;

\echo '--- ATLETA UM (sem coletivo) ---'
set role authenticated; set request.jwt.claim.sub = :at1;
select 'direitos' t, direitos(meu_atleta())::text v union all select 'eventos visiveis', count(*)::text from eventos union all select 'produtos (vitrine)', count(*)::text from produtos
union all select 'atualizacoes parceiro', count(*)::text from atualizacoes_parceiro union all select 'meus produtos', count(*)::text from atleta_produtos;
\set ON_ERROR_STOP 0
\echo 'A1 tenta se inscrever sem direito (deve falhar):'
insert into inscricoes(evento_id,atleta_id) select id, meu_atleta() from eventos where titulo='In-trail Tijuca';
\set ON_ERROR_STOP 1
reset role;

\echo '--- ATLETA DOIS (com coletivo) ---'
set role authenticated; set request.jwt.claim.sub = :at2;
insert into inscricoes(evento_id,atleta_id) select id, meu_atleta() from eventos where titulo='In-trail Tijuca';
select 'vagas restantes', vagas_restantes(id) from eventos where titulo='In-trail Tijuca';
\set ON_ERROR_STOP 0
\echo 'A2 tenta marcar a própria presença (deve falhar):'
update inscricoes set presente=true where atleta_id=meu_atleta();
\set ON_ERROR_STOP 1
update inscricoes set status='cancelado' where atleta_id=meu_atleta();
update inscricoes set status='confirmado' where atleta_id=meu_atleta();
reset role;

\echo '--- TREINADOR (conduz o treino de subida, não o in-trail) ---'
set role authenticated; set request.jwt.claim.sub = :tre;
select titulo from eventos order by titulo;
select count(*) as inscritos_intrail from lista_inscritos((select id from eventos where titulo='In-trail Tijuca' limit 1));
reset role;

\echo '--- ADMIN marca presença ---'
set role authenticated; set request.jwt.claim.sub = :adm;
update inscricoes set presente=true;
select nome,status,presente from lista_inscritos((select id from eventos where titulo='In-trail Tijuca'));
select texto, parceiro_nome from atualizacoes_parceiro;
reset role;

\echo '--- ANON chamando funções ---'
set role anon;
\set ON_ERROR_STOP 0
select direitos('00000000-0000-0000-0000-000000000000');
select * from parceiro_painel();
