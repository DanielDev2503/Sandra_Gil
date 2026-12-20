export type CategorySlug =
  | 'velas-en-envase'
  | 'velas-esculpidas'
  | 'wax-melts'
  | 'pebeteros'
  | 'jabones-artesanales';

export type DbTipoProducto = 'VELA_ENVASE' | 'VELA_ESCULPIDA' | 'JABON' | 'pebetero' | 'waxmell';

export interface CategoryFaq {
  pregunta: string;
  respuesta: string;
}

export interface CategoryConfig {
  slug: CategorySlug;
  dbTipo: DbTipoProducto;
  label: string;
  singularLabel: string;
  shortDesc: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  googleCategory: string;
  productType: string;
  defaultMaterial: string;
  faqs: CategoryFaq[];
}

export const CATEGORY_CONFIGS: CategoryConfig[] = [
  {
    slug: 'velas-en-envase',
    dbTipo: 'VELA_ENVASE',
    label: 'Velas en Envase',
    singularLabel: 'Vela en Envase',
    shortDesc: 'Aromaterapia duradera en frascos y cuencos reutilizables',
    metaTitle: 'Velas en Envase de Cera de Soya Bogotá',
    metaDescription:
      'Compra velas aromáticas en envase 100% cera de soya vertidas a mano en Bogotá. 28 aromas botánicos, Envío Gratis en Bogotá y Sabana y pagos Wompi.',
    h1: 'Velas Aromáticas de Cera de Soya en Envase',
    intro:
      'Explora nuestras velas aromáticas en envase de vidrio y cerámica elaboradas en Bogotá con 100% cera de soya natural y pabilo de algodón sin plomo. Disfruta combustión limpia, larga duración y 28 aromas a elección con envío gratis en Bogotá y la Sabana.',
    googleCategory: 'Home & Garden > Decor > Candles',
    productType: 'Velas Artesanales > Velas en Envase',
    defaultMaterial: '100% Cera de Soya Natural',
    faqs: [
      {
        pregunta: '¿Cuánto duran encendidas las velas en envase de cera de soya?',
        respuesta:
          'Al quemar a menor temperatura que la parafina, nuestras velas en envase duran hasta un 50% más tiempo. Para aprovecharlas al máximo, deja encendida la vela entre 2 y 3 horas en el primer uso para formar una piscina completa y recorta el pabilo a 5 mm antes de cada encendido.',
      },
      {
        pregunta: '¿Puedo reutilizar el envase cuando se termina la vela?',
        respuesta:
          'Sí. Todos nuestros vasos de vidrio y cuencos cerámicos se limpian fácilmente con agua tibia y jabón suave una vez consumida la cera, listos para reutilizar como portavelas, matera o pieza decorativa.',
      },
      {
        pregunta: '¿El envío es gratis en Bogotá para velas en envase?',
        respuesta:
          'Sí, ofrecemos Envío Gratis ($0 COP) en Bogotá D.C., Chía, Cajicá, Cota y Zipaquirá con entrega en 24–48 horas tras 1–2 días hábiles de alistamiento artesanal. También contamos con Envío Express el mismo día en Bogotá.',
      },
    ],
  },
  {
    slug: 'velas-esculpidas',
    dbTipo: 'VELA_ESCULPIDA',
    label: 'Velas Esculpidas',
    singularLabel: 'Vela Esculpida',
    shortDesc: 'Figuras y flores artesanales decorativas hechas en molde',
    metaTitle: 'Velas Esculpidas Decorativas en Colombia',
    metaDescription:
      'Descubre velas esculpidas y decorativas en 100% cera de soya con flores artesanales hechas a mano en Bogotá. Envío Gratis local y despachos a Colombia.',
    h1: 'Velas Esculpidas Decorativas Artesanales',
    intro:
      'Piezas escultóricas vertidas a mano en Bogotá con 100% cera de soya vegetal, ideales para decorar espacios, regalar o convertir en recordatorios inolvidables. Personaliza el aroma entre 28 fragancias y recibe tu pedido con envío gratis en Bogotá y la Sabana.',
    googleCategory: 'Home & Garden > Decor > Candles',
    productType: 'Velas Artesanales > Velas Esculpidas',
    defaultMaterial: '100% Cera de Soya Natural',
    faqs: [
      {
        pregunta: '¿Cómo se recomienda usar una vela esculpida decorativa?',
        respuesta:
          'Puedes lucirla como pieza decorativa aromática en mesas, repisas o baños. Si deseas encenderla, colócala siempre sobre una bandeja o plato resistente al calor para contener la cera al derretirse y no excedas las 2 horas continuas de encendido.',
      },
      {
        pregunta: '¿Sirven las velas esculpidas como recordatorios para eventos?',
        respuesta:
          'Sí. Varias de nuestras velas esculpidas se adaptan en color, aroma y etiqueta para bautizos, bodas, baby showers y grados. Visita nuestra sección de Recordatorios o cotiza por WhatsApp.',
      },
      {
        pregunta: '¿Cómo protegen las velas esculpidas en envíos nacionales?',
        respuesta:
          'Cada figura se envuelve individualmente con amortiguación multicapa y caja reforzada para evitar quiebres. Además, tienes 48 horas tras la entrega para reportar cualquier daño de transporte y recibir reposición gratuita.',
      },
    ],
  },
  {
    slug: 'wax-melts',
    dbTipo: 'waxmell',
    label: 'Wax Melts',
    singularLabel: 'Wax Melt',
    shortDesc: 'Ceras aromáticas sin pabilo para perfumar con pebetero',
    metaTitle: 'Wax Melts de Cera de Soya para Pebetero',
    metaDescription:
      'Compra wax melts artesanales 100% cera de soya en Bogotá. Aromatización intensa sin llama ni hollín para tu pebetero. Envío Gratis Bogotá y Sabana.',
    h1: 'Wax Melts de Cera de Soya y Esencias para Pebetero',
    intro:
      'Perfuma salas, estudios y habitaciones de forma intensa y limpia sin necesidad de mecha. Nuestros wax melts artesanales en cera de soya se funden suavemente en tu pebetero liberando fragancias puras en 28 aromas, con envío gratis en Bogotá y la Sabana.',
    googleCategory: 'Home & Garden > Decor > Candles',
    productType: 'Aromaterapia > Wax Melts',
    defaultMaterial: '100% Cera de Soya Aromática',
    faqs: [
      {
        pregunta: '¿Cómo se usan los wax melts en un pebetero?',
        respuesta:
          'Coloca una porción o cucharada de wax melt en el plato superior seco de tu pebetero cerámico y enciende una vela tealight sin aroma en la base (o activa tu pebetero eléctrico). Al derretirse, la cera libera el aroma de forma continua sin agua.',
      },
      {
        pregunta: '¿Cuántas veces puedo reutilizar la misma porción de wax melt?',
        respuesta:
          'Puedes refundir la misma cera entre 3 y 5 sesiones de 2 horas cada una, hasta que percibas que la fragancia se suaviza. Luego deja enfriar, retira la cera sólida y agrega una nueva porción.',
      },
      {
        pregunta: '¿Los wax melts generan humo o hollín?',
        respuesta:
          'No. Al no tener pabilo directo y estar elaborados con 100% cera de soya natural, difunden aroma limpio sin humo negro ni parafina.',
      },
    ],
  },
  {
    slug: 'pebeteros',
    dbTipo: 'pebetero',
    label: 'Pebeteros',
    singularLabel: 'Pebetero',
    shortDesc: 'Difusores cerámicos artesanales para wax melts y esencias',
    metaTitle: 'Pebeteros Artesanales para Wax Melts',
    metaDescription:
      'Pebeteros cerámicos artesanales ideales para wax melts y aceites esenciales en Bogotá. Diseños decorativos con Envío Gratis en Bogotá y la Sabana.',
    h1: 'Pebeteros Artesanales para Wax Melts y Esencias',
    intro:
      'Complementa tus rituales de aromaterapia con pebeteros cerámicos artesanales diseñados para fundir wax melts de cera de soya y esencias botánicas de manera segura y decorativa. Despachos desde Bogotá con envío gratis local y cobertura nacional.',
    googleCategory: 'Home & Garden > Decor > Candles',
    productType: 'Aromaterapia > Pebeteros',
    defaultMaterial: 'Cerámica artesanal resistente al calor',
    faqs: [
      {
        pregunta: '¿Qué tipo de vela se usa debajo de un pebetero cerámico?',
        respuesta:
          'Recomendamos usar velas tealight pequeñas sin aroma (en base de aluminio o vaso pequeño) para mantener una temperatura estable y no alterar la fragancia de tus wax melts o esencias.',
      },
      {
        pregunta: '¿Sirven estos pebeteros tanto para wax melts como para aceites?',
        respuesta:
          'Sí. Para wax melts se colocan directamente en el plato seco sin agua; para esencias líquidas puedes añadir un poco de agua tibia y unas gotas de esencia.',
      },
      {
        pregunta: '¿Cómo limpiar la cera endurecida del pebetero?',
        respuesta:
          'Espera a que el pebetero esté frío, presiona suavemente un lado de la cera sólida (o enfría el plato 10 minutos en el congelador) y se desprenderá completa sin dañar la cerámica.',
      },
    ],
  },
  {
    slug: 'jabones-artesanales',
    dbTipo: 'JABON',
    label: 'Jabones Artesanales',
    singularLabel: 'Jabón Artesanal',
    shortDesc: 'Cuidado botánico suave elaborado a mano con glicerina vegetal',
    metaTitle: 'Jabones Artesanales Naturales en Bogotá',
    metaDescription:
      'Jabones artesanales hechos a mano en Bogotá con glicerina vegetal y extractos botánicos suaves para la piel. Envío Gratis en Bogotá y la Sabana.',
    h1: 'Jabones Artesanales Naturales Hechos a Mano',
    intro:
      'Cuida tu piel con jabones artesanales elaborados a mano en Bogotá a base de glicerina vegetal, extractos naturales y diseños botánicos pensados para el autocuidado diario o para regalar. Envío gratis en Bogotá y la Sabana.',
    googleCategory: 'Health & Beauty > Personal Care > Cosmetics > Bath & Body > Bar Soap',
    productType: 'Cuidado Personal > Jabones Artesanales',
    defaultMaterial: 'Glicerina vegetal y extractos botánicos',
    faqs: [
      {
        pregunta: '¿Los jabones artesanales sirven para piel sensible?',
        respuesta:
          'Sí, están formulados con base de glicerina vegetal suave sin detergentes agresivos. Aun así, en pieles muy reactivas recomendamos probar primero en una pequeña zona del brazo.',
      },
      {
        pregunta: '¿Cómo hacer que mi jabón artesanal dure más tiempo?',
        respuesta:
          'Guárdalo en una jabonera con buen drenaje, lejos del chorro directo de agua, para que se seque completamente entre usos.',
      },
      {
        pregunta: '¿Puedo incluir jabones artesanales en kits de regalo o recordatorios?',
        respuesta:
          'Sí, son uno de los complementos favoritos para combinar con velas en envase o wax melts en regalos personalizados y eventos. Escríbenos por WhatsApp para armar tu set.',
      },
    ],
  },
];

export const CATEGORY_BY_SLUG: Record<CategorySlug, CategoryConfig> = CATEGORY_CONFIGS.reduce(
  (acc, cfg) => {
    acc[cfg.slug] = cfg;
    return acc;
  },
  {} as Record<CategorySlug, CategoryConfig>
);

export function getCategoryBySlug(slug?: string | null): CategoryConfig | undefined {
  if (!slug) return undefined;
  const key = slug.toLowerCase().trim() as CategorySlug;
  return CATEGORY_BY_SLUG[key];
}

export function getCategoryByDbTipo(tipo?: string | null): CategoryConfig {
  const norm = (tipo || '').toLowerCase().trim();
  if (norm === 'vela_envase') return CATEGORY_BY_SLUG['velas-en-envase'];
  if (norm === 'jabon' || norm === 'jabón') return CATEGORY_BY_SLUG['jabones-artesanales'];
  if (norm === 'pebetero') return CATEGORY_BY_SLUG['pebeteros'];
  if (norm === 'waxmell' || norm === 'waxmelt' || norm === 'wax_melt') {
    return CATEGORY_BY_SLUG['wax-melts'];
  }
  return CATEGORY_BY_SLUG['velas-esculpidas'];
}

export function getCategoryHref(tipo?: string | null): string {
  const cfg = getCategoryByDbTipo(tipo);
  return `/catalogo/${cfg.slug}`;
}

export function isSoapTipo(tipo?: string | null): boolean {
  const norm = (tipo || '').toLowerCase().trim();
  return norm === 'jabon' || norm === 'jabón';
}

const SPANISH_CONNECTORS = new Set([
  'de',
  'del',
  'y',
  'e',
  'en',
  'con',
  'para',
  'la',
  'el',
  'los',
  'las',
  'a',
  'por',
  'o',
  'sin',
]);

/**
 * Limpia espacios dobles y convierte nombres en MAYÚSCULAS sostenidas a Title Case español elegante.
 */
export function formatProductTitle(name?: string | null): string {
  if (!name) return '';
  const cleaned = name.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';

  const lettersOnly = cleaned.replace(/[^a-zA-ZÁÉÍÓÚÑÜáéíóúñü]/g, '');
  const isAllUpper = lettersOnly.length >= 4 && cleaned === cleaned.toUpperCase();

  if (!isAllUpper) return cleaned;

  return cleaned
    .toLowerCase()
    .split(' ')
    .map((word, idx) => {
      if (!word) return '';
      if (idx > 0 && SPANISH_CONNECTORS.has(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

/**
 * Elimina etiquetas HTML y normaliza espacios en blanco.
 */
export function stripHtml(text?: string | null): string {
  if (!text) return '';
  return text
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const PRODUCT_PREFIX_REGEX =
  /^(vela|velas|jab[oó]n|jabones|pebetero|pebeteros|wax\s*melts?|waxmell)\b/i;

/**
 * Genera un atributo `alt` descriptivo sin redundancias como "Vela artesanal Vela...".
 */
export function buildProductImageAlt(
  product: { nombre?: string | null; tipo?: string | null },
  suffix?: string
): string {
  const cleanName = formatProductTitle(product.nombre);
  const category = getCategoryByDbTipo(product.tipo);
  const hasPrefix = PRODUCT_PREFIX_REGEX.test(cleanName);

  const basePrefix = hasPrefix ? '' : `${category.singularLabel} `;
  const tail = suffix ? ` – ${suffix}` : '';
  const brand = /sandra gil/i.test(cleanName) ? '' : ' · Sandra Gil Bogotá';

  return `${basePrefix}${cleanName}${tail}${brand}`.replace(/\s+/g, ' ').trim();
}
