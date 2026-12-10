-- Adiciona o caminho determinístico das imagens no bucket público sprite-images.
-- Execute depois das migrações anteriores de sprites e progresso.

begin;

alter table public.sprites add column if not exists image_path text;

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

comment on column public.sprites.image_path is
  'Caminho relativo ao bucket público sprite-images; padrão sprites/<código>/<nome-em-kebab-case>.webp.';

commit;
