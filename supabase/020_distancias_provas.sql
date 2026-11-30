-- 020 — Distâncias de cada prova do catálogo, com km e altimetria (D+) para preencher a aba Provas.
--        Altimetria só onde há fonte (ITRA ou site oficial); o resto fica em branco para a admin completar.
create table if not exists public.provas_distancias (
  id           uuid primary key default gen_random_uuid(),
  catalogo_id  uuid not null references public.provas_catalogo(id) on delete cascade,
  nome         text not null,           -- ex.: 'Long', 'PTR 55', '21k'
  km           numeric,
  dplus        integer,                 -- ganho de elevação em metros
  fonte        text,                    -- de onde veio a altimetria
  ordem        int not null default 0,
  unique (catalogo_id, nome)
);
alter table public.provas_distancias enable row level security;
drop policy if exists pd_sel on public.provas_distancias;
create policy pd_sel on public.provas_distancias for select using (eh_membro());
drop policy if exists pd_w on public.provas_distancias;
create policy pd_w on public.provas_distancias for all using (eh_admin()) with check (eh_admin());
revoke all on public.provas_distancias from anon;
grant select, insert, update, delete on public.provas_distancias to authenticated;

-- Correções do catálogo com base nas fontes abaixo
update public.provas_catalogo set distancias = 'PTR 100 (101k) · PTR 55 (53k) · PTR 34 · PTR 25 · PTR 17 · Night 10 · Run 7', data_proxima = '2027-09-25' where nome = 'Paraty Brazil by UTMB';
update public.provas_catalogo set distancias = 'Short 6k · Mid 13k · Long 21k' where nome = 'WTR Floresta da Tijuca';
update public.provas_catalogo set distancias = 'Short 7k · Mid 21k · Long 33k · Ultra 75k' where nome = 'WTR Agulhas Negras';
update public.provas_catalogo set distancias = 'Short 6k · Mid 19k · Long 36k · Ultra 48k' where nome = 'WTR Campos do Jordão';
update public.provas_catalogo set distancias = 'Short 7k · Mid 16k · Long 30k' where nome = 'WTR Rota Vulcânica';
update public.provas_catalogo set distancias = 'Short 6k · Mid 21k · Long 29k' where nome = 'WTR Arraial do Cabo';
update public.provas_catalogo set distancias = 'Short 8,6k · Mid 17k · Long 30k · Ultra 51k' where nome = 'WTR Serra do Mar';

insert into public.provas_distancias (catalogo_id, nome, km, dplus, fonte, ordem)
select c.id, v.nome, v.km, v.dplus, v.fonte, v.ordem
from (values
  -- TRAIL com altimetria de fonte
  ('WTR Floresta da Tijuca', 'Short', 6, null::int, null, 1),
  ('WTR Floresta da Tijuca', 'Mid', 13.08, 668, 'ITRA 2026', 2),
  ('WTR Floresta da Tijuca', 'Long', 21.28, 1090, 'ITRA 2026', 3),
  ('WTR Agulhas Negras', 'Short', 6.88, 236, 'ITRA 2026', 1),
  ('WTR Agulhas Negras', 'Mid', 20.53, 799, 'ITRA 2026', 2),
  ('WTR Agulhas Negras', 'Long', 33.02, 1422, 'ITRA 2026', 3),
  ('WTR Agulhas Negras', 'Ultra', 75, null, null, 4),
  ('WTR Serra do Mar', 'Short', 8.6, 341, 'ITRA 2026', 1),
  ('WTR Serra do Mar', 'Mid', 17.31, 808, 'ITRA 2026', 2),
  ('WTR Serra do Mar', 'Long', 30.13, 1914, 'ITRA 2026', 3),
  ('WTR Serra do Mar', 'Ultra', 51.19, 2706, 'ITRA 2026', 4),
  ('WTR Arraial do Cabo', 'Short', 6.1, null, null, 1),
  ('WTR Arraial do Cabo', 'Mid', 21, 740, 'ITRA 2022', 2),
  ('WTR Arraial do Cabo', 'Long', 28.6, null, null, 3),
  ('WTR Campos do Jordão', 'Short', 6, null, null, 1),
  ('WTR Campos do Jordão', 'Mid', 19, null, null, 2),
  ('WTR Campos do Jordão', 'Long', 36, null, null, 3),
  ('WTR Campos do Jordão', 'Ultra', 48, null, null, 4),
  ('WTR Rota Vulcânica', 'Short', 7, null, null, 1),
  ('WTR Rota Vulcânica', 'Mid', 16, null, null, 2),
  ('WTR Rota Vulcânica', 'Long', 30, null, null, 3),
  ('Paraty Brazil by UTMB', 'PTR 100', 101, 4850, 'site oficial, edição 2027', 1),
  ('Paraty Brazil by UTMB', 'PTR 55', 53, 3200, 'site oficial, edição 2027', 2),
  ('Paraty Brazil by UTMB', 'PTR 34', 34, 1100, 'site oficial, edição 2027', 3),
  ('Paraty Brazil by UTMB', 'PTR 25', 25, 750, 'site oficial, edição 2027', 4),
  ('Paraty Brazil by UTMB', 'PTR 17', 17, 550, 'site oficial, edição 2027', 5),
  ('Paraty Brazil by UTMB', 'Night 10', 10, 270, 'site oficial, edição 2027', 6),
  ('Paraty Brazil by UTMB', 'Run 7', 7, 50, 'site oficial, edição 2027', 7),
  -- TRAIL só com km (altimetria a completar)
  ('La Misión Brasil', '7k', 7, null, null, 1), ('La Misión Brasil', '15k', 15, null, null, 2), ('La Misión Brasil', '25k', 25, null, null, 3),
  ('La Misión Brasil', '35k', 35, null, null, 4), ('La Misión Brasil', '55k', 55, null, null, 5), ('La Misión Brasil', '80k', 80, null, null, 6), ('La Misión Brasil', '110k', 110, null, null, 7),
  ('Indomit Pedra do Baú', '7k', 7, null, null, 1), ('Indomit Pedra do Baú', '12k', 12, null, null, 2), ('Indomit Pedra do Baú', '21k', 21, null, null, 3),
  ('Indomit Pedra do Baú', '35k', 35, null, null, 4), ('Indomit Pedra do Baú', '50k', 50, null, null, 5), ('Indomit Pedra do Baú', '80k', 80, null, null, 6),
  ('Indomit Bombinhas', '12k', 12, null, null, 1), ('Indomit Bombinhas', '42k', 42, null, null, 2),
  ('XTerra Ilha Grande', '5k', 5, null, null, 1), ('XTerra Ilha Grande', '10k', 10, null, null, 2), ('XTerra Ilha Grande', '21k', 21, null, null, 3), ('XTerra Ilha Grande', '50k', 50, null, null, 4),
  ('XTerra Ilhabela', '5k', 5, null, null, 1), ('XTerra Ilhabela', '10k', 10, null, null, 2), ('XTerra Ilhabela', '21k', 21, null, null, 3), ('XTerra Ilhabela', '50k', 50, null, null, 4),
  ('XTerra Costa Verde', '5k', 5, null, null, 1), ('XTerra Costa Verde', '10k', 10, null, null, 2), ('XTerra Costa Verde', '21k', 21, null, null, 3), ('XTerra Costa Verde', '50k', 50, null, null, 4),
  ('XC Run Búzios', '42k', 42.2, null, null, 1),
  -- ASFALTO (distâncias oficiais; altimetria não se aplica ao planejamento)
  ('Maratona do Rio', '5k', 5, null, null, 1), ('Maratona do Rio', '10k', 10, null, null, 2), ('Maratona do Rio', '21k', 21.1, null, null, 3), ('Maratona do Rio', '42k', 42.195, null, null, 4),
  ('Meia Maratona Internacional do Rio', '5k', 5, null, null, 1), ('Meia Maratona Internacional do Rio', '10k', 10, null, null, 2), ('Meia Maratona Internacional do Rio', '21k', 21.1, null, null, 3),
  ('Corrida de São Sebastião', '5k', 5, null, null, 1), ('Corrida de São Sebastião', '10k', 10, null, null, 2),
  ('Circuito das Estações — Rio de Janeiro', '5k', 5, null, null, 1), ('Circuito das Estações — Rio de Janeiro', '10k', 10, null, null, 2), ('Circuito das Estações — Rio de Janeiro', '18k', 18, null, null, 3),
  ('Hoka Speed Run Rio', '7,5k', 7.5, null, null, 1), ('Hoka Speed Run Rio', '15k', 15, null, null, 2), ('Hoka Speed Run Rio', '30k', 30, null, null, 3),
  ('Maratona Internacional de Porto Alegre', '5k', 5, null, null, 1), ('Maratona Internacional de Porto Alegre', '10k', 10, null, null, 2), ('Maratona Internacional de Porto Alegre', '21k', 21.1, null, null, 3), ('Maratona Internacional de Porto Alegre', '42k', 42.195, null, null, 4),
  ('Maratona Internacional de Buenos Aires', '42k', 42.195, null, null, 1),
  ('Meia Maratona de Buenos Aires (21K Buenos Aires)', '21k', 21.1, null, null, 1),
  ('Maratona Internacional de São Paulo', '10k', 10, null, null, 1), ('Maratona Internacional de São Paulo', '21k', 21.1, null, null, 2), ('Maratona Internacional de São Paulo', '42k', 42.195, null, null, 3),
  ('Corrida Internacional de São Silvestre', '15k', 15, null, null, 1)
) v(prova, nome, km, dplus, fonte, ordem)
join public.provas_catalogo c on c.nome = v.prova
on conflict (catalogo_id, nome) do update set km = excluded.km, dplus = excluded.dplus, fonte = excluded.fonte, ordem = excluded.ordem;
