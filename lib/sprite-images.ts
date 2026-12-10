export const SPRITE_IMAGE_BUCKET = 'sprite-images';

export function getSpriteImagePath(code: string, name: string) {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `sprites/${code}/${slug}.webp`;
}
