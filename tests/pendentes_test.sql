\set ON_ERROR_STOP 1
insert into convites(email,nome,papel) values ('dai@x.com','Daiane','admin');
insert into auth.users values ('00000000-0000-0000-0000-00000000000a','dai@x.com');
-- duas pessoas entram ANTES de cadastradas
insert into auth.users values ('00000000-0000-0000-0000-0000000000c9','atleta.cedo@x.com'),('00000000-0000-0000-0000-0000000000f9','treinador.cedo@x.com'),('00000000-0000-0000-0000-0000000000e9','estranho@x.com');
select email,papel from perfis order by email;
set role authenticated; set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
insert into atletas(nome,email) values ('Atleta Cedo','Atleta.Cedo@x.com');
insert into convites(email,nome,papel,area,organizacao) values ('treinador.cedo@x.com','Treinador Cedo','profissional','treino','Assessoria Y');
reset role;
\echo '--- depois do cadastro pela admin ---'
select p.email,p.papel,p.area,p.organizacao,a.nome atleta from perfis p left join atletas a on a.usuario_id=p.id order by p.email;
