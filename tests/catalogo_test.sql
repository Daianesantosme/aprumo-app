select modalidade, count(*), count(data_proxima) com_data from provas_catalogo where ativo group by 1 order by 1;
select count(*) k42 from provas_catalogo where nome='K42 Brasil';
select nome, local from provas_catalogo where nome in ('XTerra Costa Verde','WTR Serra do Mar');
