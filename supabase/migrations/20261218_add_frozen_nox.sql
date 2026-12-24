-- Cadastra Nox Congelado, variante de código 070.
begin;

insert into public.rarities (id, name, sort_order)
values ('frozen', 'Congelado', 60)
on conflict (id) do update set
  name = excluded.name,
  sort_order = excluded.sort_order;

insert into public.sprites (id, collection_id, code, name, rarity_id, image_path)
values (
  '070-Nox Congelado',
  'fortnite-infinito-temporada-1',
  '070',
  'Nox Congelado',
  'frozen',
  'sprites/070/nox-congelado.webp'
)
on conflict (id) do update set
  collection_id = excluded.collection_id,
  code = excluded.code,
  name = excluded.name,
  rarity_id = excluded.rarity_id,
  image_path = excluded.image_path;

commit;
