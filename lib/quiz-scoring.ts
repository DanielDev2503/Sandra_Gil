import { getAromaFamily, type AromaFamilyId } from './aromas';

export interface QuizProduct {
  id: string;
  nombre: string;
  slug: string;
  precio: number | null;
  url_imagen: string | null;
  tipo: string | null;
  aroma: string | null;
  stock: number;
}

export type OccasionId = 'regalo' | 'relajar' | 'decoracion' | 'sin-llama';
export type BudgetId = 'low' | 'mid' | 'high';

export const OCCASIONS: Array<{ id: OccasionId; label: string; hint: string }> = [
  { id: 'regalo', label: 'Regalo especial', hint: 'Cumpleaños, fechas o detalles' },
  { id: 'relajar', label: 'Relajar mi hogar', hint: 'Dormitorio, baño o descanso' },
  { id: 'decoracion', label: 'Decoración y mesa', hint: 'Salas, repisas y centros de mesa' },
  { id: 'sin-llama', label: 'Aroma sin llama', hint: 'Wax melts y pebeteros' },
];

export const BUDGETS: Array<{
  id: BudgetId;
  label: string;
  check: (price: number) => boolean;
}> = [
  { id: 'low', label: 'Hasta $30.000', check: (p) => p <= 30000 },
  { id: 'mid', label: '$30.000 – $50.000', check: (p) => p > 30000 && p <= 50000 },
  { id: 'high', label: 'Más de $50.000', check: (p) => p > 50000 },
];

const VALID_OCCASIONS = new Set<string>(OCCASIONS.map((o) => o.id));
const VALID_FAMILIES = new Set<string>([
  'relajantes',
  'frescos-citricos',
  'dulces-calidos',
  'florales',
]);
const VALID_BUDGETS = new Set<string>(BUDGETS.map((b) => b.id));

export function parseOccasionId(value: string | null | undefined): OccasionId | null {
  if (!value) return null;
  return VALID_OCCASIONS.has(value) ? (value as OccasionId) : null;
}

export function parseAromaFamilyId(value: string | null | undefined): AromaFamilyId | null {
  if (!value) return null;
  return VALID_FAMILIES.has(value) ? (value as AromaFamilyId) : null;
}

export function parseBudgetId(value: string | null | undefined): BudgetId | null {
  if (!value) return null;
  return VALID_BUDGETS.has(value) ? (value as BudgetId) : null;
}

export interface QuizScoreCriteria {
  occasion: OccasionId | null;
  family: AromaFamilyId | null;
  budget: BudgetId | null;
}

/**
 * Scores in-stock, positively priced products using the exact CandleFinderQuiz
 * weights and price tie-breaker, returning the top `limit` (default 3) matches.
 */
export function scoreQuizProducts(
  products: QuizProduct[],
  criteria: QuizScoreCriteria,
  limit = 3
): QuizProduct[] {
  if (!products.length) return [];

  const { occasion, family, budget } = criteria;
  const budgetDef = BUDGETS.find((b) => b.id === budget);

  const scored = products
    .filter((p) => (p.precio ?? 0) > 0 && p.stock > 0)
    .map((p) => {
      let score = 0;
      const tipoLower = (p.tipo || '').toLowerCase();

      if (occasion === 'sin-llama') {
        if (tipoLower === 'waxmell' || tipoLower === 'pebetero') score += 5;
      } else if (occasion === 'decoracion') {
        if (tipoLower === 'vela_esculpida') score += 4;
        if (tipoLower === 'vela_envase') score += 2;
      } else if (occasion === 'relajar') {
        if (tipoLower === 'vela_envase') score += 4;
        if (tipoLower === 'waxmell') score += 2;
      } else if (occasion === 'regalo') {
        if (tipoLower === 'vela_envase') score += 3;
        if (tipoLower === 'vela_esculpida') score += 3;
        if (tipoLower === 'jabon') score += 2;
      }

      if (family && p.aroma && getAromaFamily(p.aroma).id === family) {
        score += 4;
      }

      if (budgetDef && p.precio && budgetDef.check(p.precio)) {
        score += 3;
      }

      return { product: p, score };
    })
    .sort((a, b) => b.score - a.score || (a.product.precio ?? 0) - (b.product.precio ?? 0));

  return scored.slice(0, limit).map((s) => s.product);
}
