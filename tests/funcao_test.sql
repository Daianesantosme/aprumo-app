\set ON_ERROR_STOP 1
insert into atletas(nome,email,status) values ('A1','a1@x.com','ativo');
insert into provas(atleta_id,nome,data,prioridade) select id,'Antiga','2027-01-10','B' from atletas;
insert into provas(atleta_id,nome,data,funcao) select id,'Macro','2027-06-26','alvo' from atletas;
insert into provas(atleta_id,nome,data,funcao) select id,'Leve','2027-09-25','vivencia' from atletas;
select nome, prioridade, funcao from provas order by data;
update provas set prioridade = 'C' where nome = 'Antiga';
select 'antiga depois' t, prioridade, funcao from provas where nome = 'Antiga';
select 'tijuca 42K' t, count(*)::text from provas_distancias d join provas_catalogo c on c.id=d.catalogo_id where c.nome='WTR Floresta da Tijuca' and d.nome='42K';
