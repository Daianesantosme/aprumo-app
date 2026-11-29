-- 015 — Catálogo de provas ampliado (pedido da Daiane em 29/11/2026), separado em asfalto e trail.
--        Datas só onde a edição de 2027 já foi anunciada por fonte consistente; o resto fica em branco
--        para a admin conferir. Distâncias conforme a última edição publicada.

delete from public.provas_catalogo where nome = 'K42 Brasil';   -- Bombinhas/SC: retirada a pedido

insert into public.provas_catalogo (nome, local, distancias, modalidade, data_proxima) values
  -- ASFALTO
  ('Maratona do Rio', 'Rio de Janeiro/RJ', '5k · 10k · 21k · 42k · Desafio 21k+42k', 'asfalto', '2027-05-27'),
  ('Meia Maratona Internacional do Rio', 'Rio de Janeiro/RJ', '5k · 10k · 21k', 'asfalto', '2027-08-15'),
  ('Corrida de São Sebastião', 'Rio de Janeiro/RJ (Aterro do Flamengo)', '5k · 10k', 'asfalto', null),
  ('Circuito das Estações — Rio de Janeiro', 'Rio de Janeiro/RJ (4 etapas: Outono, Inverno, Primavera, Verão)', '5k · 10k · 18k', 'asfalto', null),
  ('Hoka Speed Run Rio', 'Rio de Janeiro/RJ (Marina da Glória)', '7,5k · 15k · 30k', 'asfalto', null),
  ('Maratona Internacional de Porto Alegre', 'Porto Alegre/RS', '5k · 10k · 21k · 42k', 'asfalto', null),
  ('Maratona Internacional de Buenos Aires', 'Buenos Aires/Argentina', '42k', 'asfalto', '2027-09-19'),
  ('Meia Maratona de Buenos Aires (21K Buenos Aires)', 'Buenos Aires/Argentina', '21k', 'asfalto', '2027-08-22'),
  ('Maratona Internacional de São Paulo', 'São Paulo/SP', '7k · 10k · 21k · 42k', 'asfalto', null),
  ('Corrida Internacional de São Silvestre', 'São Paulo/SP', '15k', 'asfalto', null),
  -- TRAIL: WTR (World Trail Races), uma linha por etapa
  ('WTR Floresta da Tijuca', 'Rio de Janeiro/RJ', 'Short 6k · Mid 13k · Long 23k', 'trail', null),
  ('WTR Nova Lima', 'Nova Lima/MG', 'Short · Mid 18k · Long 28k', 'trail', null),
  ('WTR Pipa', 'Tibau do Sul/RN', 'Short · Mid · Long', 'trail', null),
  ('WTR Arraial do Cabo', 'Arraial do Cabo/RJ', 'Short 6k · Mid 21k · Long 30k', 'trail', null),
  ('WTR Agulhas Negras', 'Itatiaia e Resende/RJ', 'Short 7k · Mid 21k · Long 33k', 'trail', null),
  ('WTR Serra Pelada', 'Curionópolis/PA', 'Short · Mid · Long', 'trail', null),
  ('WTR Rota Vulcânica', 'Poços de Caldas/MG', 'Short · Mid · Long', 'trail', null),
  ('WTR Campos do Jordão', 'Campos do Jordão/SP', 'Short 6k · Mid 20k · Long 36k · Ultra 48k', 'trail', null),
  ('WTR Serra do Mar', 'Petrópolis/RJ (Vale das Videiras)', 'Short 8k · Mid 17k · Long · Ultra', 'trail', null),
  -- TRAIL: outras
  ('La Misión Brasil', 'Passa Quatro/MG (Serra Fina)', '7k · 15k · 25k · 35k · 55k · 80k · 110k', 'trail', '2027-08-11'),
  ('Indomit Pedra do Baú', 'São Bento do Sapucaí/SP', '7k · 12k · 21k · 35k · 50k · 80k', 'trail', null),
  ('Indomit Bombinhas', 'Bombinhas/SC', '12k · 2x21k (dupla) · 42k', 'trail', null),
  ('XTerra Ilha Grande', 'Ilha Grande, Angra dos Reis/RJ', '5k · 10k · 21k · 50k', 'trail', '2027-05-14'),
  ('XTerra Ilhabela', 'Ilhabela/SP', '5k · 10k · 21k · 50k · Stage Run 80k (2 dias)', 'trail', null),
  ('XTerra Costa Verde', 'Mangaratiba/RJ (Portobello)', '5k · 10k · 21k · 50k', 'trail', null),
  ('XTerra Búzios', 'Búzios/RJ', 'a confirmar', 'trail', null),
  ('Paraty Brazil by UTMB', 'Paraty/RJ', '25k · 53k · 108k', 'trail', null),
  ('XC Run Búzios', 'Búzios/RJ', '42k', 'trail', null)
on conflict (nome) do update set
  local = excluded.local, distancias = excluded.distancias, modalidade = excluded.modalidade,
  data_proxima = coalesce(excluded.data_proxima, public.provas_catalogo.data_proxima), ativo = true;
