-- Permite que somente usuários explicitamente marcados como administradores
-- alterem as características do catálogo. Configure app_metadata.is_admin=true
-- para cada conta administradora no Supabase Auth antes de usar /admin.

grant update (rarity, direct_from_vault, image_path) on public.sprites to authenticated;

drop policy if exists "Admins can update sprite characteristics" on public.sprites;
create policy "Admins can update sprite characteristics"
  on public.sprites for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true');
