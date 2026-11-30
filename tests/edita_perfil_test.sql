\set ON_ERROR_STOP 1
\set adm '''00000000-0000-0000-0000-00000000000a'''
\set at1 '''00000000-0000-0000-0000-0000000000c1'''
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into atletas(nome,email,status,plano) values ('A1','a1@x.com','ativo','temporada');
insert into auth.users values (:adm,'dai@x.com'),(:at1,'a1@x.com');
set role authenticated; set request.jwt.claim.sub = :at1;
update atletas set cidade='Niterói', saude='Dor no joelho voltou', treinador_nome='Novo treinador' where id=meu_atleta();
select cidade, saude, perfil_atualizado_em is not null atualizou from atletas;
\set ON_ERROR_STOP 0
\echo 'atleta tenta mudar o plano (deve falhar):'
update atletas set plano='anual' where id=meu_atleta();
\echo 'atleta tenta mudar o objetivo da entrevista (deve falhar):'
update atletas set objetivo='x' where id=meu_atleta();
\set ON_ERROR_STOP 1
\echo '012: atleta informa relógio e intervals.icu:'
update atletas set relogio='garmin', intervals_id='i123456' where id=meu_atleta();
select relogio, intervals_id from atletas;
\set ON_ERROR_STOP 0
\echo 'ID inválido (deve falhar):'
update atletas set intervals_id='abc' where id=meu_atleta();
\set ON_ERROR_STOP 1
\echo '027: atleta informa as próprias marcas:'
set role authenticated; set request.jwt.claim.sub = :at1;
update atletas set marcas='{"testes":{"3k":{"tempo":"12:40","data":"2026-10"}},"rua":{"10k":{"tempo":"47:10","data":"2026-05","tipo":"oficial"}}}' where id=meu_atleta();
select marcas->'testes'->'3k'->>'tempo' teste3k, marcas->'rua'->'10k'->>'tempo' dez from atletas;
update atletas set marcas='{"rua":{"10k":{"tempo":"45:30","data":"2027-02"}}}' where id=meu_atleta();
select marcas->'rua'->'10k'->>'tempo' atual, marcas_cadastro->'rua'->'10k'->>'tempo' cadastro from atletas;
\set ON_ERROR_STOP 0
\echo 'atleta tenta mexer no marco zero (deve falhar):'
update atletas set marcas_cadastro=null where id=meu_atleta();
