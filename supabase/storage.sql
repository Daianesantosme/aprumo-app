-- =====================================================================
-- APRUMO — Armazenamento de arquivos (rodar depois do schema.sql)
-- Bucket privado. Caminho dos arquivos: <atleta_id>/<aleatório>-<nome>
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit)
values ('documentos', 'documentos', false, 20971520)   -- 20 MB por arquivo
on conflict (id) do nothing;

-- Ler: só quem enxerga o registro em public.documentos (respeita as regras dele)
drop policy if exists "aprumo_ler" on storage.objects;
create policy "aprumo_ler" on storage.objects for select to authenticated
using (
  bucket_id = 'documentos'
  and exists (select 1 from public.documentos d where d.caminho = storage.objects.name)
);

-- Enviar: admin, profissional vinculado ou o próprio atleta, na pasta do atleta
drop policy if exists "aprumo_enviar" on storage.objects;
create policy "aprumo_enviar" on storage.objects for insert to authenticated
with check (
  bucket_id = 'documentos'
  and (
    public.eh_admin()
    or public.vinculado(((storage.foldername(name))[1])::uuid)
    or public.meu_atleta() = ((storage.foldername(name))[1])::uuid
  )
);

-- Apagar: admin ou quem enviou
drop policy if exists "aprumo_apagar" on storage.objects;
create policy "aprumo_apagar" on storage.objects for delete to authenticated
using (bucket_id = 'documentos' and (public.eh_admin() or owner = auth.uid()));
