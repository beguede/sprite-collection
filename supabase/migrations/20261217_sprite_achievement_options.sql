-- Define quais conquistas podem ser acompanhadas para cada sprite.
-- O estado individual do jogador continua armazenado em player_progress.
begin;

alter table public.sprites
  add column if not exists has_battle_royale_win boolean not null default true,
  add column if not exists has_match_capture boolean not null default true,
  add column if not exists has_level_5 boolean not null default true;

grant update (has_battle_royale_win, has_match_capture, has_level_5)
  on public.sprites to authenticated;

comment on column public.sprites.has_battle_royale_win is 'Indica se a conquista Vitória Royale se aplica a este sprite.';
comment on column public.sprites.has_match_capture is 'Indica se a conquista Conquista na Partida se aplica a este sprite.';
comment on column public.sprites.has_level_5 is 'Indica se a conquista Nível 5 se aplica a este sprite.';

commit;
