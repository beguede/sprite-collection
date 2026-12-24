export type Sprite = { code: string; name: string; initiallyOwned: boolean };
export const catalog: Sprite[] = [
{code:'001',name:'Elemental de Água',initiallyOwned:true},{code:'001',name:'Elemental de Água Gelatinoso',initiallyOwned:true},{code:'001',name:'Elemental de Água Dourado',initiallyOwned:false},{code:'001',name:'Elemental de Pato de Água',initiallyOwned:false},{code:'001',name:'Elemental de Água Galáctico',initiallyOwned:false},{code:'001',name:'Elemental de Água de Gema',initiallyOwned:false},{code:'001',name:'Elemental de Água Metalizado',initiallyOwned:false},
{code:'005',name:'Elemental Fantasma',initiallyOwned:true},{code:'005',name:'Elemental Fantasma Gelatinoso',initiallyOwned:true},{code:'005',name:'Elemental Fantasma Dourado',initiallyOwned:false},{code:'005',name:'Elemental Fantasma Galáctico',initiallyOwned:false},{code:'005',name:'Elemental Fantasma Metalizado',initiallyOwned:false},
{code:'024',name:'Elemental Embananado Bisbilhoteiro',initiallyOwned:true},{code:'024',name:'Elemental Embananado Dourado',initiallyOwned:false},{code:'024',name:'Elemental Embananado Gelatinoso',initiallyOwned:false},{code:'024',name:'Elemental Embananado Galáctico',initiallyOwned:false},{code:'024',name:'Elemental Embananado Metalizado',initiallyOwned:false},
{code:'070',name:'Box',initiallyOwned:true},{code:'070',name:'Box (Sem Tempo)',initiallyOwned:true},{code:'070',name:'Nox Congelado',initiallyOwned:false},{code:'071',name:'Sabichinho',initiallyOwned:true},{code:'071',name:'Sabichinho Infinito',initiallyOwned:false},{code:'072',name:'Médico',initiallyOwned:true},{code:'072',name:'Médico Infinito',initiallyOwned:true},{code:'073',name:'Mecânico',initiallyOwned:true},{code:'073',name:'Mecânico Infinito',initiallyOwned:false},{code:'074',name:'Piupiu',initiallyOwned:true},{code:'074',name:'Piupiu Infinito',initiallyOwned:false},{code:'075',name:'Cavaleiro',initiallyOwned:true},{code:'075',name:'Cavaleiro Infinito',initiallyOwned:false},{code:'076',name:'Durrr',initiallyOwned:true},{code:'076',name:'Durrr Infinito',initiallyOwned:false},{code:'077',name:'Guerrilheiro',initiallyOwned:false},{code:'077',name:'Guerrilheiro Infinito',initiallyOwned:false},{code:'078',name:'Sombrio',initiallyOwned:true},{code:'078',name:'Sombrio Infinito',initiallyOwned:false},
{code:'011',name:'Elemental do Ponto Zero',initiallyOwned:false},{code:'011',name:'Elemental do Ponto Zero Dourado',initiallyOwned:false},{code:'011',name:'Elemental do Pato Zero',initiallyOwned:false},{code:'011',name:'Elemental do Ponto Zero Gelatinoso',initiallyOwned:false},{code:'011',name:'Elemental do Ponto Zero Galáctico',initiallyOwned:false},{code:'011',name:'Elemental Cubico do Ponto Zero',initiallyOwned:false},{code:'011',name:'Elemental do Ponto Zero Gema',initiallyOwned:false},{code:'011',name:'Elemental do Ponto Zero Metalizado',initiallyOwned:false},
{code:'014',name:'Elemental do Aura',initiallyOwned:false},{code:'014',name:'Elemental do Aura Dourado',initiallyOwned:false},{code:'014',name:'Elemental do Aura Gelatinoso',initiallyOwned:false},{code:'014',name:'Elemental do Aura Galáctico',initiallyOwned:false},{code:'014',name:'Elemental do Aura de Gema',initiallyOwned:false},
{code:'017',name:'Elemental de Ar',initiallyOwned:false},{code:'017',name:'Elemental de Ar Dourado',initiallyOwned:false},{code:'017',name:'Elemental de Ar Gelatinoso',initiallyOwned:false},{code:'017',name:'Elemental de Ar Galáctico',initiallyOwned:false},{code:'017',name:'Elemental de Ar Metalizado',initiallyOwned:false},
{code:'018',name:'Elemental dos Sete',initiallyOwned:false},{code:'018',name:'Elemental dos Sete Dourado',initiallyOwned:false},{code:'018',name:'Elemental dos Sete Gelatinoso',initiallyOwned:false},{code:'018',name:'Elemental dos Sete Galáctico',initiallyOwned:false},{code:'018',name:'Elemental dos Sete Metalizado',initiallyOwned:false},
{code:'080',name:'Pimento',initiallyOwned:false},{code:'080',name:'Pimento Infinito',initiallyOwned:false},
{code:'081',name:'Pompom',initiallyOwned:false},{code:'081',name:'Pompom Infinito',initiallyOwned:false},
{code:'082',name:'Nevuxo',initiallyOwned:false},{code:'082',name:'Nevuxo Infinito',initiallyOwned:false},
{code:'083',name:'Bugado',initiallyOwned:false},{code:'083',name:'Bugado Infinito',initiallyOwned:false},
{code:'071',name:'Sabichinho Congelado',initiallyOwned:false},
{code:'072',name:'Médico Congelado',initiallyOwned:false},
{code:'073',name:'Mecânico Congelado',initiallyOwned:false},
{code:'074',name:'Piupiu Congelado',initiallyOwned:false},
{code:'075',name:'Cavaleiro Congelado',initiallyOwned:false},
{code:'076',name:'Durrr Congelado',initiallyOwned:false},
{code:'077',name:'Guerrilheiro Congelado',initiallyOwned:false},
{code:'078',name:'Sombrio Congelado',initiallyOwned:false},
{code:'080',name:'Pimento Congelado',initiallyOwned:false},
{code:'081',name:'Pompom Congelado',initiallyOwned:false},
{code:'082',name:'Nevuxo Congelado',initiallyOwned:false},
{code:'083',name:'Bugado Congelado',initiallyOwned:false}
];

const groupNameByCode: Record<string, string> = {
  '070': 'Nox',
};

export function getDefaultSpriteName(code: string): string | undefined {
  return groupNameByCode[code] ?? catalog.find((sprite) => sprite.code === code)?.name;
}
