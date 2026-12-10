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

insert into public.rarities (id, name, sort_order) values
  ('rare', 'Raro', 10),
  ('gelatinous', 'Gelatinoso', 20),
  ('epic', 'Épico', 30),
  ('legendary', 'Lendário', 40),
  ('infinite', 'Infinito', 50)
on conflict (id) do update set name = excluded.name, sort_order = excluded.sort_order;

create table if not exists public.sprites (
  id text primary key,
  collection_id text not null references public.collections(id) on delete restrict,
  code text not null,
  name text not null,
  rarity_id text references public.rarities(id) on delete set null,
  direct_from_vault boolean not null default false,
  image_path text,
  created_at timestamptz not null default now(),
  constraint sprites_collection_code_name_unique unique (collection_id, code, name)
);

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
alter table public.sprites enable row level security;
alter table public.player_progress enable row level security;

grant select on public.collections, public.sprites to anon, authenticated;
grant select on public.rarities to anon, authenticated;
grant select, insert, update on public.player_progress to authenticated;
grant update (name, rarity_id, direct_from_vault, image_path) on public.sprites to authenticated;
revoke all on public.player_progress from anon;

-- Catálogos são públicos para leitura; somente o proprietário do projeto
-- Supabase deve cadastrar ou editar coleções e sprites.
drop policy if exists "Collections are readable by everyone" on public.collections;
create policy "Collections are readable by everyone"
  on public.collections for select using (true);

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
