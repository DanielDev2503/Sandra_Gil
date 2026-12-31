export const WHATSAPP_NUMBER = '573175752029';
export const WHATSAPP_DISPLAY = '+57 317 575 2029';
export const BUSINESS_HOURS = 'Lunes a Sábado, 8:00 a.m. – 6:00 p.m.';
export const BRAND_NAME = 'Sandra Gil Velas Artesanales';
export const BRAND_SHORT_NAME = 'Sandra Gil';
export const INSTAGRAM_HANDLE = '@sgcandle.bta';
export const INSTAGRAM_URL = 'https://www.instagram.com/sgcandle.bta';
export const TIKTOK_HANDLE = '@SgCandle.bta';
export const TIKTOK_URL = 'https://www.tiktok.com/@SgCandle.bta';

/**
 * Cobertura oficial de Envío Gratis ($0 COP):
 * Bogotá D.C. + 15 municipios de la Sabana cercana (16 destinos en total).
 */
export const FREE_SHIPPING_CITY_IDS = [
  'bogota',
  'cajica',
  'chia',
  'cota',
  'facatativa',
  'funza',
  'la-calera',
  'madrid',
  'mosquera',
  'sibate',
  'soacha',
  'sopo',
  'tabio',
  'tenjo',
  'tocancipa',
  'zipaquira',
] as const;

export const FREE_SHIPPING_MUNICIPALITIES = [
  'Bogotá D.C.',
  'Chía',
  'Cajicá',
  'Cota',
  'Zipaquirá',
  'Sopó',
  'La Calera',
  'Soacha',
  'Funza',
  'Mosquera',
  'Madrid',
  'Facatativá',
  'Tabio',
  'Tenjo',
  'Tocancipá',
  'Sibaté',
] as const;

export const FREE_SHIPPING_SHORT_TEXT =
  'Envío GRATIS en Bogotá D.C. y Sabana';

export const FREE_SHIPPING_LIST_TEXT =
  FREE_SHIPPING_MUNICIPALITIES.join(', ');

/**
 * Tiempo global estándar entre elaboración artesanal y envío.
 */
export const DELIVERY_TIME_MIN_DAYS = 4;
export const DELIVERY_TIME_MAX_DAYS = 6;
export const DELIVERY_TIMELINE_SHORT = '4 a 6 días hábiles';
export const DELIVERY_TIMELINE_LONG =
  '4 a 6 días hábiles entre elaboración artesanal y envío (puede variar según temporada y volumen de pedidos)';
export const DELIVERY_SEASON_NOTE =
  'El tiempo estimado varía según temporada.';

/**
 * Tarifas oficiales de envío (COP).
 */
export const SHIPPING_RATE_LOCAL = 0;
export const SHIPPING_RATE_NATIONAL = 9000;
export const SHIPPING_RATE_SPECIAL = 24000;

/**
 * Políticas legales y de cuidado unificadas.
 */
export const DAMAGE_REPORT_HOURS = 48;
export const RETRACT_BUSINESS_DAYS = 5;
export const MAX_BURN_HOURS = 2;
export const WICK_TRIM_MM = 5;

export const UNIFIED_CARE_INSTRUCTIONS = [
  `Recorta el pabilo a ${WICK_TRIM_MM} mm antes de cada encendido para una llama limpia y sin hollín.`,
  `Deja la vela encendida máximo ${MAX_BURN_HOURS} horas continuas en cada uso.`,
  'Colócala siempre sobre una superficie plana, resistente al calor y lejos de corrientes de aire.',
  'Mantenla fuera del alcance de niños y mascotas y nunca la dejes encendida sin supervisión.',
] as const;
