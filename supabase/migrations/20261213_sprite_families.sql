-- Organiza variantes por família do sprite, sem confundir com coleção de temporada.
begin;

create table if not exists public.sprite_families (
  id text primary key,
  name text not null unique,
  created_at timestamptz not null default now()
);

insert into public.sprite_families (id, name) values
  ('water-elemental', 'Elemental da Água'),
  ('air-elemental', 'Elemental do Ar'),
  ('aura-elemental', 'Elemental de Aura')
on conflict (id) do update set name = excluded.name;

alter table public.sprites
  add column if not exists family_id text references public.sprite_families(id) on delete set null;

update public.sprites
set family_id = 'water-elemental'
where code = '001' and name ilike '%água%';

alter table public.sprite_families enable row level security;
grant select on public.sprite_families to anon, authenticated;
grant update (family_id) on public.sprites to authenticated;

drop policy if exists "Sprite families are readable by everyone" on public.sprite_families;
create policy "Sprite families are readable by everyone"
  on public.sprite_families for select using (true);

comment on table public.sprite_families is 'Famílias temáticas de sprites; não representa temporada ou capítulo do Fortnite.';
comment on column public.sprites.family_id is 'Família temática da variante, como Elemental da Água, do Ar ou de Aura.';

commit;
