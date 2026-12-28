-- Define 08/07/2027 (8 de julho de 2027) como data de saída
-- para todos os sprites marcados como Direto do Cofre.
begin;

select id, code, name, exit_date as data_atual
from public.sprites
where direct_from_vault is true
order by code, name;

update public.sprites
set exit_date = date '2027-07-08'
where direct_from_vault is true
  and exit_date is distinct from date '2027-07-08'
returning id, code, name, exit_date;

commit;
