\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set son '''00000000-0000-0000-0000-0000000000d1'''
\set tre '''00000000-0000-0000-0000-0000000000e1'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into convites(email,nome,papel,area) values ('s@x.com','Ernesto','profissional','sono'),('t@x.com','Treinador','profissional','treino');
insert into atletas(nome,email,sexo) values ('A1','a1@x.com','F');
insert into auth.users values (:adm,'dai@x.com'),(:son,'s@x.com'),(:tre,'t@x.com'),(:at1,'a1@x.com');
set role authenticated; set request.jwt.claim.sub = :adm;
insert into atleta_produtos(atleta_id,produto_id) select a.id,p.id from atletas a, produtos p where p.nome='Piloto pro bono';
insert into vinculos(atleta_id,profissional_id,area) select id,:son::uuid,'sono' from atletas;
insert into vinculos(atleta_id,profissional_id,area) select id,:tre::uuid,'treino' from atletas;
reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
insert into ciclo_perfil(atleta_id,duracao_ciclo,duracao_menstruacao) select id,28,5 from atletas;
insert into ciclo_registros(atleta_id,inicio,colica,sintomas,impacto) select id,'2026-11-10',7,'{colica,cansaco}','reduzir' from atletas;
select 'atleta vê', count(*)::text from ciclo_registros; reset role;
set role authenticated; set request.jwt.claim.sub = :tre; select 'treinador sem autorização vê 0', count(*)::text from ciclo_registros; reset role;
set role authenticated; set request.jwt.claim.sub = :at1; update ciclo_perfil set compartilhar = true; reset role;
set role authenticated; set request.jwt.claim.sub = :tre; select 'treinador autorizado vê 1', count(*)::text from ciclo_registros; reset role;
set role authenticated; set request.jwt.claim.sub = :son; select 'sono vê 0', count(*)::text from ciclo_registros; reset role;
\set ON_ERROR_STOP 0
\echo 'treinador tenta escrever (deve falhar):'
set role authenticated; set request.jwt.claim.sub = :tre;
insert into ciclo_registros(atleta_id,inicio) select id,'2026-12-01' from atletas;
reset role;
\set ON_ERROR_STOP 1
-- observação de refeição
set role authenticated; set request.jwt.claim.sub = :adm;
insert into prescricoes(atleta_id,area,titulo,inicio) select id,'nutri','Plano','2026-12-01' from atletas;
reset role;
set role authenticated; set request.jwt.claim.sub = :at1;
insert into prescricao_registros(prescricao_id,atleta_id,data,item,feito,obs) select p.id,p.atleta_id,'2026-12-02',0,false,'Comi na padaria' from prescricoes p;
update prescricao_registros set feito = true;
select 'obs gravada', obs, feito::text from prescricao_registros; reset role;
