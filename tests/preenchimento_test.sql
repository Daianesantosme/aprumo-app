\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set tre '''00000000-0000-0000-0000-0000000000e1'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('t@x.com','Treinador','profissional','treino');
insert into atletas(nome,email) values ('A1','a1@x.com');
insert into auth.users values (:adm,'dai@x.com'),(:tre,'t@x.com'),(:at1,'a1@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:tre::uuid,'treino' from atletas;
insert into perfil_atleta(atleta_id,quem_voce_e,voce_na_prova) select id,'Quem é','Na prova' from atletas;
insert into perfil_equipe(atleta_id,por_fase,padrao_adesao,perfil_terceira) select id,'F1: base','faz_mais','{"quem_voce_e":"Ela entra inteira"}' from atletas;
insert into diagnosticos(atleta_id,matriz_temporada) select id,'[{"fase":"F1","risco":"x","como_aparece":"y","conduta":"z"}]' from atletas;
insert into historia_atleta(atleta_id,resumo,importancia) select id,'Resumo','segredo' from atletas;
insert into historia_marcos(atleta_id,titulo,descricao,importancia,impacto) select id,'Maratona','quebrou','segredo da equipe','negativo' from atletas;
reset role;
set role authenticated; set request.jwt.claim.sub = :tre;
insert into semanas_treino(atleta_id,inicio) select id,'2026-12-07' from atletas;
insert into sessoes_treino(semana_id,atleta_id,data,tipo,descricao,observacao) select s.id,s.atleta_id,'2026-12-08','intervalado','15 min leve + 6 x 1 km + 10 min leve','Se a dor passar de 2, troque por 40 min leves' from semanas_treino s;
select 'treinador vê por_fase e adesão', por_fase, padrao_adesao from perfil_equipe;
select 'treinador não vê matriz', count(*) from diagnosticos;
select 'treinador lê o perfil em terceira pessoa', perfil_terceira->>'quem_voce_e' from perfil_equipe;
select 'treinador não lê o texto do atleta', count(*) from perfil_atleta;
reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
select 'atleta lê perfil', quem_voce_e, voce_na_prova from perfil_atleta;
select 'atleta não lê perfil_equipe', count(*) from perfil_equipe;
select 'atleta lê treino', descricao, observacao from sessoes_treino;
select 'atleta não lê tabelas da história', (select count(*) from historia_marcos), (select count(*) from historia_atleta);
select 'história do atleta', minha_historia();
select 'sem segredo', minha_historia()::text not like '%segredo%' and minha_historia()::text not like '%negativo%';
update sessoes_treino set feito = true;
reset role;
\set ON_ERROR_STOP 0
\echo 'padrão de adesão inválido (deve falhar):'
set role authenticated; set request.jwt.claim.sub = :adm;
update perfil_equipe set padrao_adesao = 'outro';
\echo 'atleta tenta mudar a observação (deve falhar):'
set role authenticated; set request.jwt.claim.sub = :at1;
update sessoes_treino set observacao = 'nada';
reset role;
\echo 'treinador chama minha_historia (deve vir vazio):'
set role authenticated; set request.jwt.claim.sub = :tre;
select minha_historia() is null as vazio;
