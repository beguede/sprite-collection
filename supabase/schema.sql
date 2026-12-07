-- Execute no SQL Editor do Supabase na etapa de autenticação/sincronização.
create table if not exists public.sprites (id text primary key, code text not null, name text not null, created_at timestamptz not null default now());
create table if not exists public.player_progress (user_id uuid not null references auth.users(id) on delete cascade, sprite_id text not null references public.sprites(id) on delete cascade, owned boolean not null default false, crown boolean not null default false, phase boolean not null default false, battle boolean not null default false, updated_at timestamptz not null default now(), primary key (user_id, sprite_id));
alter table public.player_progress enable row level security;
create policy "Players can read own progress" on public.player_progress for select using (auth.uid() = user_id);
create policy "Players can insert own progress" on public.player_progress for insert with check (auth.uid() = user_id);
create policy "Players can update own progress" on public.player_progress for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
