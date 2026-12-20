-- Adiciona os novos sprites e a raridade Mítico.
begin;

insert into public.rarities (id, name, sort_order) values
  ('mythic', 'Mítico', 45)
on conflict (id) do update set
  name = excluded.name,
  sort_order = excluded.sort_order;

insert into public.sprites (id, collection_id, code, name, rarity_id) values
  ('080-Pimento', 'fortnite-infinito-temporada-1', '080', 'Pimento', 'rare'),
  ('080-Pimento Infinito', 'fortnite-infinito-temporada-1', '080', 'Pimento Infinito', 'infinite'),
  ('081-Pompom', 'fortnite-infinito-temporada-1', '081', 'Pompom', 'epic'),
  ('081-Pompom Infinito', 'fortnite-infinito-temporada-1', '081', 'Pompom Infinito', 'infinite'),
  ('082-Nevuxo', 'fortnite-infinito-temporada-1', '082', 'Nevuxo', 'legendary'),
  ('082-Nevuxo Infinito', 'fortnite-infinito-temporada-1', '082', 'Nevuxo Infinito', 'infinite'),
  ('083-Bugado', 'fortnite-infinito-temporada-1', '083', 'Bugado', 'mythic'),
  ('083-Bugado Infinito', 'fortnite-infinito-temporada-1', '083', 'Bugado Infinito', 'infinite')
on conflict (id) do update set
  rarity_id = coalesce(public.sprites.rarity_id, excluded.rarity_id);

commit;
