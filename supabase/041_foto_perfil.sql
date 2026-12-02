-- 041 — Foto de perfil (pedido do Caio, 02/12/2026).
-- Cada pessoa envia a própria foto em Meu perfil ou Minha conta. A foto aparece no lugar das iniciais.
-- Quem vê: qualquer pessoa logada no app (atletas, equipe e administração), como em qualquer app de equipe.
-- Antes do envio o app recorta em quadrado, reduz para 512 px e regrava em JPEG (sai a localização e os dados do aparelho).
-- Caminho fixo: avatares/<id do usuário>.jpg — trocar a foto substitui o arquivo; tirar a foto apaga.

alter table public.perfis add column if not exists foto_em timestamptz;

do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('avatares', 'avatares', false, 1048576, array['image/jpeg'])
      on conflict (id) do nothing;
  end if;
end $$;

-- Ver: qualquer pessoa logada (abre só por link temporário)
drop policy if exists "avatares_ler" on storage.objects;
create policy "avatares_ler" on storage.objects for select to authenticated
using (bucket_id = 'avatares');

-- Enviar, trocar e apagar: só a própria foto (ou a administração)
drop policy if exists "avatares_enviar" on storage.objects;
create policy "avatares_enviar" on storage.objects for insert to authenticated
with check (bucket_id = 'avatares' and (name = auth.uid()::text || '.jpg' or public.eh_admin()));

drop policy if exists "avatares_trocar" on storage.objects;
create policy "avatares_trocar" on storage.objects for update to authenticated
using (bucket_id = 'avatares' and (name = auth.uid()::text || '.jpg' or public.eh_admin()))
with check (bucket_id = 'avatares' and (name = auth.uid()::text || '.jpg' or public.eh_admin()));

drop policy if exists "avatares_apagar" on storage.objects;
create policy "avatares_apagar" on storage.objects for delete to authenticated
using (bucket_id = 'avatares' and (name = auth.uid()::text || '.jpg' or public.eh_admin()));
