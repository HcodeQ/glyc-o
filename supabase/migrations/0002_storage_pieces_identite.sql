-- Bucket privé pour les pièces d'identité des médecins (vérification par l'admin).

insert into storage.buckets (id, name, public)
values ('pieces-identite', 'pieces-identite', false)
on conflict (id) do nothing;

-- Un médecin dépose sa pièce dans un dossier à son nom (= son uid).
create policy "medecin depose sa piece"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'pieces-identite'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Lecture : le propriétaire ou un admin.
create policy "lecture piece proprietaire ou admin"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'pieces-identite'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
