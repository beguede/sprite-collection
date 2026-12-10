-- Troca a raridade em texto por um catálogo relacionado e libera correções
-- administrativas do nome sem alterar o ID estável dos sprites.
begin;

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

-- Mantém também raridades antigas que não estejam entre as cinco iniciais.
insert into public.rarities (id, name, sort_order)
select 'legacy-' || md5(lower(trim(s.rarity))), trim(s.rarity), 100
from public.sprites s
where nullif(trim(s.rarity), '') is not null
  and not exists (
    select 1 from public.rarities r
    where lower(r.name) = lower(trim(s.rarity))
  )
on conflict (id) do nothing;

alter table public.sprites add column if not exists rarity_id text references public.rarities(id) on delete set null;

update public.sprites s
set rarity_id = r.id
from public.rarities r
where s.rarity_id is null
  and nullif(trim(s.rarity), '') is not null
  and lower(r.name) = lower(trim(s.rarity));

alter table public.sprites drop column if exists rarity;

alter table public.rarities enable row level security;
grant select on public.rarities to anon, authenticated;
grant update (name, rarity_id, direct_from_vault, image_path) on public.sprites to authenticated;

drop policy if exists "Rarities are readable by everyone" on public.rarities;
create policy "Rarities are readable by everyone"
  on public.rarities for select using (true);

comment on table public.rarities is 'Opções controladas de raridade para os sprites do catálogo.';
comment on column public.sprites.id is 'Identificador estável; não deve ser alterado quando o nome do sprite for corrigido.';

commit;
