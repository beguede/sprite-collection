-- Corrige a data de saída dos sprites Direto do Cofre.
-- De: 08/07/2027 (2027-07-08)
-- Para: 08/01/2027 (2027-01-08)
-- Atualiza somente os registros que ainda estão com a data anterior.

begin;

select id, code, name, exit_date as data_atual
from public.sprites
where direct_from_vault is true
  and exit_date = date '2027-07-08'
order by code, name;

update public.sprites
set exit_date = date '2027-01-08'
where direct_from_vault is true
  and exit_date = date '2027-07-08'
returning id, code, name, exit_date as data_corrigida;

select count(*) as total_sprites_direto_do_cofre_em_08_01_2027
from public.sprites
where direct_from_vault is true
  and exit_date = date '2027-01-08';

commit;
