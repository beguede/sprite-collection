-- Sprite Collection: catálogo e progresso individual por conta.
-- Seguro para reexecução: seeds atualizam apenas metadados do catálogo;
-- nenhum registro de player_progress é apagado ou sobrescrito.

create table if not exists public.collections (
  id text primary key,
  game_mode text not null,
  chapter text,
  season text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.rarities (
  id text primary key,
  name text not null unique,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.sprite_families (
  id text primary key,
  name text not null unique,
  created_at timestamptz not null default now()
);

insert into public.sprite_families (id, name) values
  ('water-elemental', 'Elemental da Água'),
  ('zero-point-elemental', 'Elemental do Ponto Zero'),
  ('aura-elemental', 'Elemental do Aura'),
  ('air-elemental', 'Elemental do Ar'),
  ('seven-elemental', 'Elemental dos Sete')
on conflict (id) do update set name = excluded.name;

insert into public.rarities (id, name, sort_order) values
  ('rare', 'Raro', 10),
  ('gelatinous', 'Gelatinoso', 20),
  ('epic', 'Épico', 30),
  ('legendary', 'Lendário', 40),
  ('mythic', 'Mítico', 45),
  ('infinite', 'Infinito', 50),
  ('frozen', 'Congelado', 60)
on conflict (id) do update set name = excluded.name, sort_order = excluded.sort_order;

create table if not exists public.sprites (
  id text primary key,
  collection_id text not null references public.collections(id) on delete restrict,
  code text not null,
  name text not null,
  family_id text references public.sprite_families(id) on delete set null,
  rarity_id text references public.rarities(id) on delete set null,
  direct_from_vault boolean not null default false,
  has_battle_royale_win boolean not null default true,
  has_match_capture boolean not null default true,
  has_level_5 boolean not null default true,
  image_path text,
  exit_date date,
  created_at timestamptz not null default now(),
  constraint sprites_collection_code_name_unique unique (collection_id, code, name)
);

alter table public.sprites add column if not exists exit_date date;

create table if not exists public.player_progress (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sprite_id text not null references public.sprites(id) on delete cascade,
  owned boolean not null default false,
  match_capture boolean not null default false,
  battle_royale_win boolean not null default false,
  level_5 boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, sprite_id)
);

create index if not exists sprites_collection_code_idx
  on public.sprites (collection_id, code);
create index if not exists player_progress_sprite_id_idx
  on public.player_progress (sprite_id);

alter table public.collections enable row level security;
alter table public.sprite_families enable row level security;
alter table public.sprites enable row level security;
alter table public.player_progress enable row level security;

grant select on public.collections, public.sprites to anon, authenticated;
grant select on public.sprite_families to anon, authenticated;
grant select on public.rarities to anon, authenticated;
grant select, insert, update on public.player_progress to authenticated;
grant update (name, rarity_id, direct_from_vault, has_battle_royale_win, has_match_capture, has_level_5, image_path, exit_date) on public.sprites to authenticated;
grant update (name, family_id, rarity_id, direct_from_vault, has_battle_royale_win, has_match_capture, has_level_5, image_path, exit_date) on public.sprites to authenticated;
revoke all on public.player_progress from anon;

-- Catálogos são públicos para leitura; somente o proprietário do projeto
-- Supabase deve cadastrar ou editar coleções e sprites.
drop policy if exists "Collections are readable by everyone" on public.collections;
create policy "Collections are readable by everyone"
  on public.collections for select using (true);

drop policy if exists "Sprite families are readable by everyone" on public.sprite_families;
create policy "Sprite families are readable by everyone"
  on public.sprite_families for select using (true);

drop policy if exists "Sprites are readable by everyone" on public.sprites;
create policy "Sprites are readable by everyone"
  on public.sprites for select using (true);

drop policy if exists "Rarities are readable by everyone" on public.rarities;
create policy "Rarities are readable by everyone"
  on public.rarities for select using (true);

drop policy if exists "Admins can update sprite characteristics" on public.sprites;
create policy "Admins can update sprite characteristics"
  on public.sprites for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true');

drop policy if exists "Players can read own progress" on public.player_progress;
create policy "Players can read own progress"
  on public.player_progress for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Players can insert own progress" on public.player_progress;
create policy "Players can insert own progress"
  on public.player_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Players can update own progress" on public.player_progress;
create policy "Players can update own progress"
  on public.player_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function public.set_player_progress_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_player_progress_updated_at on public.player_progress;
create trigger set_player_progress_updated_at
  before update on public.player_progress
  for each row execute function public.set_player_progress_updated_at();

-- O capítulo é nulo porque o catálogo atual não informa um capítulo.
-- A coluna fica pronta para coleções futuras sem inventar essa classificação.
insert into public.collections (id, game_mode, chapter, season)
values ('fortnite-infinito-temporada-1', 'Fortnite Infinito', null, 'Temporada 1')
on conflict (id) do update set
  game_mode = excluded.game_mode,
  chapter = excluded.chapter,
  season = excluded.season;

-- IDs iguais às chaves já usadas no localStorage: code-name.
-- As 35 variantes são vinculadas somente à coleção atual.
insert into public.sprites (id, collection_id, code, name) values
  ('001-Elemental de Água', 'fortnite-infinito-temporada-1', '001', 'Elemental de Água'),
  ('001-Elemental de Água Gelatinoso', 'fortnite-infinito-temporada-1', '001', 'Elemental de Água Gelatinoso'),
  ('001-Elemental de Água Dourado', 'fortnite-infinito-temporada-1', '001', 'Elemental de Água Dourado'),
  ('001-Elemental de Pato de Água', 'fortnite-infinito-temporada-1', '001', 'Elemental de Pato de Água'),
  ('001-Elemental de Água Galáctico', 'fortnite-infinito-temporada-1', '001', 'Elemental de Água Galáctico'),
  ('001-Elemental de Água de Gema', 'fortnite-infinito-temporada-1', '001', 'Elemental de Água de Gema'),
  ('001-Elemental de Água Metalizado', 'fortnite-infinito-temporada-1', '001', 'Elemental de Água Metalizado'),
  ('005-Elemental Fantasma', 'fortnite-infinito-temporada-1', '005', 'Elemental Fantasma'),
  ('005-Elemental Fantasma Gelatinoso', 'fortnite-infinito-temporada-1', '005', 'Elemental Fantasma Gelatinoso'),
  ('005-Elemental Fantasma Dourado', 'fortnite-infinito-temporada-1', '005', 'Elemental Fantasma Dourado'),
  ('005-Elemental Fantasma Galáctico', 'fortnite-infinito-temporada-1', '005', 'Elemental Fantasma Galáctico'),
  ('005-Elemental Fantasma Metalizado', 'fortnite-infinito-temporada-1', '005', 'Elemental Fantasma Metalizado'),
  ('024-Elemental Embananado Bisbilhoteiro', 'fortnite-infinito-temporada-1', '024', 'Elemental Embananado Bisbilhoteiro'),
  ('024-Elemental Embananado Dourado', 'fortnite-infinito-temporada-1', '024', 'Elemental Embananado Dourado'),
  ('024-Elemental Embananado Gelatinoso', 'fortnite-infinito-temporada-1', '024', 'Elemental Embananado Gelatinoso'),
  ('024-Elemental Embananado Galáctico', 'fortnite-infinito-temporada-1', '024', 'Elemental Embananado Galáctico'),
  ('024-Elemental Embananado Metalizado', 'fortnite-infinito-temporada-1', '024', 'Elemental Embananado Metalizado'),
  ('070-Box', 'fortnite-infinito-temporada-1', '070', 'Box'),
  ('070-Box (Sem Tempo)', 'fortnite-infinito-temporada-1', '070', 'Box (Sem Tempo)'),
  ('071-Sabichinho', 'fortnite-infinito-temporada-1', '071', 'Sabichinho'),
  ('071-Sabichinho Infinito', 'fortnite-infinito-temporada-1', '071', 'Sabichinho Infinito'),
  ('072-Médico', 'fortnite-infinito-temporada-1', '072', 'Médico'),
  ('072-Médico Infinito', 'fortnite-infinito-temporada-1', '072', 'Médico Infinito'),
  ('073-Mecânico', 'fortnite-infinito-temporada-1', '073', 'Mecânico'),
  ('073-Mecânico Infinito', 'fortnite-infinito-temporada-1', '073', 'Mecânico Infinito'),
  ('074-Piupiu', 'fortnite-infinito-temporada-1', '074', 'Piupiu'),
  ('074-Piupiu Infinito', 'fortnite-infinito-temporada-1', '074', 'Piupiu Infinito'),
  ('075-Cavaleiro', 'fortnite-infinito-temporada-1', '075', 'Cavaleiro'),
  ('075-Cavaleiro Infinito', 'fortnite-infinito-temporada-1', '075', 'Cavaleiro Infinito'),
  ('076-Durrr', 'fortnite-infinito-temporada-1', '076', 'Durrr'),
  ('076-Durrr Infinito', 'fortnite-infinito-temporada-1', '076', 'Durrr Infinito'),
  ('077-Guerrilheiro', 'fortnite-infinito-temporada-1', '077', 'Guerrilheiro'),
  ('077-Guerrilheiro Infinito', 'fortnite-infinito-temporada-1', '077', 'Guerrilheiro Infinito'),
  ('078-Sombrio', 'fortnite-infinito-temporada-1', '078', 'Sombrio'),
  ('078-Sombrio Infinito', 'fortnite-infinito-temporada-1', '078', 'Sombrio Infinito')
on conflict (id) do update set
  collection_id = excluded.collection_id,
  code = excluded.code,
  name = excluded.name;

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

insert into public.rarities (id, name, sort_order) values ('frozen', 'Congelado', 60)
on conflict (id) do update set name = excluded.name, sort_order = excluded.sort_order;

insert into public.sprites (id, collection_id, code, name, rarity_id, image_path) values
  ('070-Nox Congelado', 'fortnite-infinito-temporada-1', '070', 'Nox Congelado', 'frozen', 'sprites/070/nox-congelado.webp'),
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

update public.sprites
set family_id = 'water-elemental'
where code = '001' and name ilike '%água%';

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
  image_path = coalesce(nullif(public.sprites.image_path, ''), excluded.image_path);

-- Padrão Storage: sprites/<código>/<nome-em-kebab-case>.webp
update public.sprites as sprite
set image_path = image_paths.image_path
from (values
  ('001-Elemental de Água', 'sprites/001/elemental-de-agua.webp'),
  ('001-Elemental de Água Gelatinoso', 'sprites/001/elemental-de-agua-gelatinoso.webp'),
  ('001-Elemental de Água Dourado', 'sprites/001/elemental-de-agua-dourado.webp'),
  ('001-Elemental de Pato de Água', 'sprites/001/elemental-de-pato-de-agua.webp'),
  ('001-Elemental de Água Galáctico', 'sprites/001/elemental-de-agua-galactico.webp'),
  ('001-Elemental de Água de Gema', 'sprites/001/elemental-de-agua-de-gema.webp'),
  ('001-Elemental de Água Metalizado', 'sprites/001/elemental-de-agua-metalizado.webp'),
  ('005-Elemental Fantasma', 'sprites/005/elemental-fantasma.webp'),
  ('005-Elemental Fantasma Gelatinoso', 'sprites/005/elemental-fantasma-gelatinoso.webp'),
  ('005-Elemental Fantasma Dourado', 'sprites/005/elemental-fantasma-dourado.webp'),
  ('005-Elemental Fantasma Galáctico', 'sprites/005/elemental-fantasma-galactico.webp'),
  ('005-Elemental Fantasma Metalizado', 'sprites/005/elemental-fantasma-metalizado.webp'),
  ('024-Elemental Embananado Bisbilhoteiro', 'sprites/024/elemental-embananado-bisbilhoteiro.webp'),
  ('024-Elemental Embananado Dourado', 'sprites/024/elemental-embananado-dourado.webp'),
  ('024-Elemental Embananado Gelatinoso', 'sprites/024/elemental-embananado-gelatinoso.webp'),
  ('024-Elemental Embananado Galáctico', 'sprites/024/elemental-embananado-galactico.webp'),
  ('024-Elemental Embananado Metalizado', 'sprites/024/elemental-embananado-metalizado.webp'),
  ('070-Box', 'sprites/070/box.webp'),
  ('070-Box (Sem Tempo)', 'sprites/070/box-sem-tempo.webp'),
  ('071-Sabichinho', 'sprites/071/sabichinho.webp'),
  ('071-Sabichinho Infinito', 'sprites/071/sabichinho-infinito.webp'),
  ('072-Médico', 'sprites/072/medico.webp'),
  ('072-Médico Infinito', 'sprites/072/medico-infinito.webp'),
  ('073-Mecânico', 'sprites/073/mecanico.webp'),
  ('073-Mecânico Infinito', 'sprites/073/mecanico-infinito.webp'),
  ('074-Piupiu', 'sprites/074/piupiu.webp'),
  ('074-Piupiu Infinito', 'sprites/074/piupiu-infinito.webp'),
  ('075-Cavaleiro', 'sprites/075/cavaleiro.webp'),
  ('075-Cavaleiro Infinito', 'sprites/075/cavaleiro-infinito.webp'),
  ('076-Durrr', 'sprites/076/durrr.webp'),
  ('076-Durrr Infinito', 'sprites/076/durrr-infinito.webp'),
  ('077-Guerrilheiro', 'sprites/077/guerrilheiro.webp'),
  ('077-Guerrilheiro Infinito', 'sprites/077/guerrilheiro-infinito.webp'),
  ('078-Sombrio', 'sprites/078/sombrio.webp'),
  ('078-Sombrio Infinito', 'sprites/078/sombrio-infinito.webp')
) as image_paths(id, image_path)
where sprite.id = image_paths.id
  and (sprite.image_path is null or sprite.image_path = '');
