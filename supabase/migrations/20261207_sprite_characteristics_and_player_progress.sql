-- Execute uma vez no SQL Editor do Supabase para atualizar o banco já criado.
-- Migração aditiva e reexecutável; copia os valores antigos de crown/phase/battle
-- e mantém as colunas antigas sem apagá-las nesta etapa.

begin;

alter table public.sprites
  add column if not exists rarity text,
  add column if not exists direct_from_vault boolean not null default false;

alter table public.player_progress
  add column if not exists match_capture boolean,
  add column if not exists battle_royale_win boolean,
  add column if not exists level_5 boolean;

update public.player_progress
set match_capture = coalesce(match_capture, phase, false),
    battle_royale_win = coalesce(battle_royale_win, battle, false),
    level_5 = coalesce(level_5, crown, false);

alter table public.player_progress
  alter column match_capture set default false,
  alter column match_capture set not null,
  alter column battle_royale_win set default false,
  alter column battle_royale_win set not null,
  alter column level_5 set default false,
  alter column level_5 set not null;

comment on column public.sprites.rarity is
  'Raridade ou classificação fixa do sprite no catálogo. Texto aberto para aceitar novas categorias.';
comment on column public.sprites.direct_from_vault is
  'Indica que esta variante do catálogo tem a característica Direto do Cofre.';
comment on column public.player_progress.match_capture is
  'O jogador capturou o sprite gerado durante a própria partida.';
comment on column public.player_progress.battle_royale_win is
  'O jogador venceu uma partida de Battle Royale com o sprite.';
comment on column public.player_progress.level_5 is
  'O jogador conquistou o nível 5 com o sprite.';

commit;
