-- 021 — La Misión Brasil: km e altimetria pela ITRA (25/35/55/110 km da edição 2026; 80 km da edição 2025).
update public.provas_distancias d set km = v.km, dplus = v.dplus, fonte = v.fonte
from (values
  ('25k', 26.09, 1746, 'ITRA 2026'),
  ('35k', 38.06, 2520, 'ITRA 2026'),
  ('55k', 55.73, 3592, 'ITRA 2026'),
  ('80k', 81.30, 4970, 'ITRA 2025'),
  ('110k', 109.30, 6180, 'ITRA 2026')
) v(nome, km, dplus, fonte), public.provas_catalogo c
where c.nome = 'La Misión Brasil' and d.catalogo_id = c.id and d.nome = v.nome;
