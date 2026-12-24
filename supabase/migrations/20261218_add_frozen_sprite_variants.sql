-- Cadastra as variantes Congelado dos sprites ativos desta temporada.
begin;

insert into public.rarities (id, name, sort_order) values
  ('frozen', 'Congelado', 60)
on conflict (id) do update set
  name = excluded.name,
  sort_order = excluded.sort_order;

insert into public.sprites (id, collection_id, code, name, rarity_id, image_path) values
  ('071-Sabichinho Congelado', 'fortnite-infinito-temporada-1', '071', 'Sabichinho Congelado', 'frozen', 'sprites/071/sabichinho-congelado.webp'),
  ('072-Médico Congelado', 'fortnite-infinito-temporada-1', '072', 'Médico Congelado', 'frozen', 'sprites/072/medico-congelado.webp'),
  ('073-Mecânico Congelado', 'fortnite-infinito-temporada-1', '073', 'Mecânico Congelado', 'frozen', 'sprites/073/mecanico-congelado.webp'),
  ('074-Piupiu Congelado', 'fortnite-infinito-temporada-1', '074', 'Piupiu Congelado', 'frozen', 'sprites/074/piupiu-congelado.webp'),
  ('075-Cavaleiro Congelado', 'fortnite-infinito-temporada-1', '075', 'Cavaleiro Congelado', 'frozen', 'sprites/075/cavaleiro-congelado.webp'),
  ('076-Durrr Congelado', 'fortnite-infinito-temporada-1', '076', 'Durrr Congelado', 'frozen', 'sprites/076/durrr-congelado.webp'),
  ('077-Guerrilheiro Congelado', 'fortnite-infinito-temporada-1', '077', 'Guerrilheiro Congelado', 'frozen', 'sprites/077/guerrilheiro-congelado.webp'),
  ('078-Sombrio Congelado', 'fortnite-infinito-temporada-1', '078', 'Sombrio Congelado', 'frozen', 'sprites/078/sombrio-congelado.webp'),
  ('080-Pimento Congelado', 'fortnite-infinito-temporada-1', '080', 'Pimento Congelado', 'frozen', 'sprites/080/pimento-congelado.webp'),
  ('081-Pompom Congelado', 'fortnite-infinito-temporada-1', '081', 'Pompom Congelado', 'frozen', 'sprites/081/pompom-congelado.webp'),
  ('082-Nevuxo Congelado', 'fortnite-infinito-temporada-1', '082', 'Nevuxo Congelado', 'frozen', 'sprites/082/nevuxo-congelado.webp'),
  ('083-Bugado Congelado', 'fortnite-infinito-temporada-1', '083', 'Bugado Congelado', 'frozen', 'sprites/083/bugado-congelado.webp')
on conflict (id) do update set
  rarity_id = coalesce(public.sprites.rarity_id, excluded.rarity_id),
  image_path = coalesce(nullif(public.sprites.image_path, ''), excluded.image_path);

commit;
