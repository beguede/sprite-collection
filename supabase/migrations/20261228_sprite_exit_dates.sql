-- Adiciona data de saída prevista aos sprites.
begin;

alter table public.sprites
  add column if not exists exit_date date;

grant update (exit_date) on public.sprites to authenticated;

comment on column public.sprites.exit_date is
  'Data em que o sprite deixa de estar disponível na temporada; nulo significa sem data informada.';

commit;
