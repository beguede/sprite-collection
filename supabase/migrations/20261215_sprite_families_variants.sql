-- Cadastra as variantes encontradas para Ponto Zero, Aura, Ar e Sete.
begin;

create table if not exists public.sprite_families (
  id text primary key,
  name text not null unique,
  created_at timestamptz not null default now()
);

alter table public.sprites
  add column if not exists family_id text references public.sprite_families(id) on delete set null;

insert into public.sprite_families (id, name) values
  ('water-elemental', 'Elemental da Água'),
  ('zero-point-elemental', 'Elemental do Ponto Zero'),
  ('aura-elemental', 'Elemental do Aura'),
  ('air-elemental', 'Elemental de Ar'),
  ('seven-elemental', 'Elemental dos Sete')
on conflict (id) do update set name = excluded.name;

insert into public.sprites (id, collection_id, code, name, family_id, image_path) values
  ('011-Elemental do Ponto Zero', 'fortnite-infinito-temporada-1', '011', 'Elemental do Ponto Zero', 'zero-point-elemental', 'sprites/011/elemental-do-ponto-zero.webp'),
  ('011-Elemental do Ponto Zero Dourado', 'fortnite-infinito-temporada-1', '011', 'Elemental do Ponto Zero Dourado', 'zero-point-elemental', 'sprites/011/elemental-do-ponto-zero-dourado.webp'),
  ('011-Elemental do Pato Zero', 'fortnite-infinito-temporada-1', '011', 'Elemental do Pato Zero', 'zero-point-elemental', 'sprites/011/elemental-do-pato-zero.webp'),
  ('011-Elemental do Ponto Zero Gelatinoso', 'fortnite-infinito-temporada-1', '011', 'Elemental do Ponto Zero Gelatinoso', 'zero-point-elemental', 'sprites/011/elemental-do-ponto-zero-gelatinoso.webp'),
  ('011-Elemental do Ponto Zero Galáctico', 'fortnite-infinito-temporada-1', '011', 'Elemental do Ponto Zero Galáctico', 'zero-point-elemental', 'sprites/011/elemental-do-ponto-zero-galactico.webp'),
  ('011-Elemental Cubico do Ponto Zero', 'fortnite-infinito-temporada-1', '011', 'Elemental Cubico do Ponto Zero', 'zero-point-elemental', 'sprites/011/elemental-cubico-do-ponto-zero.webp'),
  ('011-Elemental do Ponto Zero Gema', 'fortnite-infinito-temporada-1', '011', 'Elemental do Ponto Zero Gema', 'zero-point-elemental', 'sprites/011/elemental-do-ponto-zero-gema.webp'),
  ('011-Elemental do Ponto Zero Metalizado', 'fortnite-infinito-temporada-1', '011', 'Elemental do Ponto Zero Metalizado', 'zero-point-elemental', 'sprites/011/elemental-do-ponto-zero-metalizado.webp'),
  ('014-Elemental do Aura', 'fortnite-infinito-temporada-1', '014', 'Elemental do Aura', 'aura-elemental', 'sprites/014/elemental-do-aura.webp'),
  ('014-Elemental do Aura Dourado', 'fortnite-infinito-temporada-1', '014', 'Elemental do Aura Dourado', 'aura-elemental', 'sprites/014/elemental-do-aura-dourado.webp'),
  ('014-Elemental do Aura Gelatinoso', 'fortnite-infinito-temporada-1', '014', 'Elemental do Aura Gelatinoso', 'aura-elemental', 'sprites/014/elemental-do-aura-gelatinoso.webp'),
  ('014-Elemental do Aura Galáctico', 'fortnite-infinito-temporada-1', '014', 'Elemental do Aura Galáctico', 'aura-elemental', 'sprites/014/elemental-do-aura-galactico.webp'),
  ('014-Elemental do Aura de Gema', 'fortnite-infinito-temporada-1', '014', 'Elemental do Aura de Gema', 'aura-elemental', 'sprites/014/elemental-do-aura-de-gema.webp'),
  ('017-Elemental de Ar', 'fortnite-infinito-temporada-1', '017', 'Elemental de Ar', 'air-elemental', 'sprites/017/elemental-de-ar.webp'),
  ('017-Elemental de Ar Dourado', 'fortnite-infinito-temporada-1', '017', 'Elemental de Ar Dourado', 'air-elemental', 'sprites/017/elemental-de-ar-dourado.webp'),
  ('017-Elemental de Ar Gelatinoso', 'fortnite-infinito-temporada-1', '017', 'Elemental de Ar Gelatinoso', 'air-elemental', 'sprites/017/elemental-de-ar-gelatinoso.webp'),
  ('017-Elemental de Ar Galáctico', 'fortnite-infinito-temporada-1', '017', 'Elemental de Ar Galáctico', 'air-elemental', 'sprites/017/elemental-de-ar-galactico.webp'),
  ('017-Elemental de Ar Metalizado', 'fortnite-infinito-temporada-1', '017', 'Elemental de Ar Metalizado', 'air-elemental', 'sprites/017/elemental-de-ar-metalizado.webp'),
  ('018-Elemental dos Sete', 'fortnite-infinito-temporada-1', '018', 'Elemental dos Sete', 'seven-elemental', 'sprites/018/elemental-dos-sete.webp'),
  ('018-Elemental dos Sete Dourado', 'fortnite-infinito-temporada-1', '018', 'Elemental dos Sete Dourado', 'seven-elemental', 'sprites/018/elemental-dos-sete-dourado.webp'),
  ('018-Elemental dos Sete Gelatinoso', 'fortnite-infinito-temporada-1', '018', 'Elemental dos Sete Gelatinoso', 'seven-elemental', 'sprites/018/elemental-dos-sete-gelatinoso.webp'),
  ('018-Elemental dos Sete Galáctico', 'fortnite-infinito-temporada-1', '018', 'Elemental dos Sete Galáctico', 'seven-elemental', 'sprites/018/elemental-dos-sete-galactico.webp'),
  ('018-Elemental dos Sete Metalizado', 'fortnite-infinito-temporada-1', '018', 'Elemental dos Sete Metalizado', 'seven-elemental', 'sprites/018/elemental-dos-sete-metalizado.webp')
on conflict (id) do update set
  collection_id = excluded.collection_id,
  code = excluded.code,
  name = excluded.name,
  family_id = excluded.family_id,
  image_path = coalesce(public.sprites.image_path, excluded.image_path);

alter table public.sprite_families enable row level security;
grant select on public.sprite_families to anon, authenticated;
grant select on public.sprites to anon, authenticated;
grant update (family_id) on public.sprites to authenticated;

drop policy if exists "Sprite families are readable by everyone" on public.sprite_families;
create policy "Sprite families are readable by everyone"
  on public.sprite_families for select using (true);

commit;
