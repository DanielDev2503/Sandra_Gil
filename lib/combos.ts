export interface ComboMeta {
  slug: string;
  compareAtPrice: number;
  savingsBadge: string;
  savingsAmount: number;
  includedItems: readonly string[];
}

export const COMBO_META_BY_SLUG: Record<string, ComboMeta> = {
  'combo-ritual-hogar': {
    slug: 'combo-ritual-hogar',
    compareAtPrice: 98000,
    savingsBadge: '-15%',
    savingsAmount: 15000,
    includedItems: [
      '1 Vela en envase de 100% cera de soya',
      '1 Pebetero de cerámica artesanal con estrella calada',
      '1 Bolsa de wax melts aromáticos',
    ],
  },
  'combo-duo-regalo-bogota': {
    slug: 'combo-duo-regalo-bogota',
    compareAtPrice: 78000,
    savingsBadge: '-15%',
    savingsAmount: 12000,
    includedItems: [
      '1 Vela aromática en envase reutilizable',
      '1 Vela escultórica hecha a mano',
      'Caja de regalo lista para entregar',
    ],
  },
  'combo-spa-botanico': {
    slug: 'combo-spa-botanico',
    compareAtPrice: 62000,
    savingsBadge: '-16%',
    savingsAmount: 10000,
    includedItems: [
      '1 Vela aromática de cera de soya',
      '2 Jabones artesanales de glicerina vegetal suave',
      'Empaque de regalo listo para obsequiar',
    ],
  },
};

export function getComboMeta(slug?: string | null): ComboMeta | null {
  if (!slug) return null;
  return COMBO_META_BY_SLUG[slug.toLowerCase().trim()] ?? null;
}
