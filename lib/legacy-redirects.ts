import type { Redirect } from 'next/dist/lib/load-custom-routes';

/**
 * Redirecciones 301/308 permanentes desde slugs legacy (renombrados en
 * sandra-gil-admin o migraciones anteriores) hacia sus equivalentes activos
 * verificados 1-a-1 en Supabase.
 *
 * Los productos genuinamente descontinuados se mantienen en 404 legítimo
 * para evitar soft-404 en Google Search Console.
 */
export const LEGACY_PRODUCT_REDIRECTS: Redirect[] = [
  // 4 críticos de sitemap (GSC #1, #2, #5)
  {
    source: '/productos/bolso-rose-con-osito',
    destination: '/productos/bolso-rosado-con-osito',
    permanent: true,
  },
  {
    source: '/productos/bicicleta-vintage',
    destination: '/productos/bicicleta-vintage-con-flores',
    permanent: true,
  },
  {
    source: '/productos/angel-ensueno',
    destination: '/productos/angel-ceramico-con-flores',
    permanent: true,
  },
  {
    source: '/productos/busto-dama-alada',
    destination: '/productos/busto-dama-con-mariposa',
    permanent: true,
  },

  // 2 rutas legacy bajo /catalogo/ (oct 2026)
  {
    source: '/catalogo/vela-esculpida-cubo-lumina',
    destination: '/productos/cubo-lumina-contemporaneo',
    permanent: true,
  },
  {
    source: '/catalogo/vela-esculpida-elefantes-zen',
    destination: '/productos/trio-elefantes-zen',
    permanent: true,
  },

  // 60 slugs legacy de productos renombrados + 1 categoría genérica
  {
    source: '/productos/bicicleta-vintage-esculpida',
    destination: '/productos/bicicleta-vintage-con-flores',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-bicicleta-floral',
    destination: '/productos/bicicleta-vintage-con-flores',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-querubin-dorado',
    destination: '/productos/angel-querubin-alado-dorado',
    permanent: true,
  },
  {
    source: '/productos/vela-botanica-corazon-floral',
    destination: '/productos/vela-corazon-de-rosa',
    permanent: true,
  },
  {
    source: '/productos/corazon-escultorico-eterno',
    destination: '/productos/corazon',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-corazon-eterno',
    destination: '/productos/corazon',
    permanent: true,
  },
  {
    source: '/productos/corazon-esculpido-marfil',
    destination: '/productos/corazon',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-pina-tropical',
    destination: '/productos/pina-geometrica-tropical',
    permanent: true,
  },
  {
    source: '/productos/vela-botanica-primavera-eterna',
    destination: '/productos/bouquet-primavera-eterna',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-osito-rose',
    destination: '/productos/silueta-osito-rose',
    permanent: true,
  },
  {
    source: '/productos/frasco-dulzura-pastel-waxmelt',
    destination: '/productos/frasco-dulzura-pastel',
    permanent: true,
  },
  {
    source: '/productos/frasco-dulzura-pastel-waxmell',
    destination: '/productos/frasco-dulzura-pastel',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-tulipan-primavera',
    destination: '/productos/tulipanes-primavera-esculpidos',
    permanent: true,
  },
  {
    source: '/productos/jardin-esculpido-tulipanes',
    destination: '/productos/tulipanes-primavera-esculpidos',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-jardin-de-tulipanes',
    destination: '/productos/tulipanes-primavera-esculpidos',
    permanent: true,
  },
  {
    source: '/productos/jabon-lavanda-nocturna',
    destination: '/productos/onda-nocturna-provenzal',
    permanent: true,
  },
  {
    source: '/productos/vela-botanica-lavanda-manzanilla',
    destination: '/productos/lavanda-serena-provenzal',
    permanent: true,
  },
  {
    source: '/productos/vela-aromatica-lavanda-manzanilla',
    destination: '/productos/lavanda-serena-provenzal',
    permanent: true,
  },
  {
    source: '/productos/pebetero-artesanal-onix',
    destination: '/productos/onix-ceramico-contemporaneo',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-bouquet-botanico',
    destination: '/productos/bouquet-botanico-esculpido',
    permanent: true,
  },
  {
    source: '/productos/vela-ceramica-cafe-y-flores',
    destination: '/productos/set-de-cafe-decorado',
    permanent: true,
  },
  {
    source: '/productos/ceramica-botanica-cafe',
    destination: '/productos/set-de-cafe-decorado',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-elefantes-zen',
    destination: '/productos/trio-elefantes-zen',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-origami-abstracto',
    destination: '/productos/prisma-origami-petalos',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-reno-boreal',
    destination: '/productos/reno-boreal-esculpido',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-maria-celestial',
    destination: '/productos/silueta-maria-celestial',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-flores-enmarcadas',
    destination: '/productos/marco-botanico-esculpido',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-cuadro-floral',
    destination: '/productos/marco-botanico-esculpido',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-cubo-lumina',
    destination: '/productos/cubo-lumina-contemporaneo',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-ovejita-nube',
    destination: '/productos/ovejita-nube-algodon',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-flor-del-desierto',
    destination: '/productos/suculenta-desierto-esculpida',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-cactus-y-flores',
    destination: '/productos/cactus-desierto-botanico',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-pajaro-rose',
    destination: '/productos/colibri',
    permanent: true,
  },
  {
    source: '/productos/ave-silueta-rose',
    destination: '/productos/colibri',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-bomba-frutal',
    destination: '/productos/vela-tropical',
    permanent: true,
  },
  {
    source: '/productos/composicion-frutal-tropical',
    destination: '/productos/vela-tropical',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-cupula-de-cristal',
    destination: '/productos/cupula-botanica-cristal',
    permanent: true,
  },
  {
    source: '/productos/vela-botanica-girasol-dorado',
    destination: '/productos/girasol-solar-dorado',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-nudo-infinito',
    destination: '/productos/nudo-escultorico-infinito',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-ositos-ternura',
    destination: '/productos/trio-ositos-algodon',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-pino-festivo',
    destination: '/productos/pino-escultural-bosque',
    permanent: true,
  },
  {
    source: '/productos/cristal-boreal-festivo',
    destination: '/productos/cuenco-festivo-boreal',
    permanent: true,
  },
  {
    source: '/productos/vela-botanica-gardenia-pura',
    destination: '/productos/gardenia-blanca-serena',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-siesta-de-gatitos',
    destination: '/productos/trio-felino-siesta',
    permanent: true,
  },
  {
    source: '/productos/vela-esculpida-leon-de-miel',
    destination: '/productos/leon-esculpido-melao',
    permanent: true,
  },
  {
    source: '/productos/vela-cofre-tesoro-aromatico',
    destination: '/productos/cofre-botanico-esculpido',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-virgen-maria',
    destination: '/productos/virgen-maria-clasica',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-zapatitos-ternura',
    destination: '/productos/zapatitos-esculpidos-ternura',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-busto-clasico',
    destination: '/productos/busto-clasico-esculpido',
    permanent: true,
  },
  {
    source: '/productos/vela-esferica-luna-llena',
    destination: '/productos/esfera-lunar-dorada',
    permanent: true,
  },
  {
    source: '/productos/wax-melts-cuchareable',
    destination: '/productos/waxmell-cuchareable',
    permanent: true,
  },
  {
    source: '/productos/balsamo-cuchareable-cacao',
    destination: '/productos/waxmell-cuchareable',
    permanent: true,
  },
  {
    source: '/productos/corteza-organica-rustica',
    destination: '/productos/vela-tipo-ola',
    permanent: true,
  },
  {
    source: '/productos/jabon-frutos-tropicales',
    destination: '/productos/relieve-ambar-tropical',
    permanent: true,
  },
  {
    source: '/productos/jabon-frutos-tropicales-granadilla',
    destination: '/productos/relieve-ambar-tropical',
    permanent: true,
  },
  {
    source: '/productos/jabon-petalo-de-rosa',
    destination: '/productos/peonia-imperial',
    permanent: true,
  },
  {
    source: '/productos/ambar-calido-minimal',
    destination: '/productos/ambar',
    permanent: true,
  },
  {
    source: '/productos/vela-clasica-ambar-serenidad',
    destination: '/productos/ambar',
    permanent: true,
  },
  {
    source: '/productos/vela-escultorica-navidad-magica',
    destination: '/productos/escena-navidena-boreal',
    permanent: true,
  },
  {
    source: '/productos/vela-botanica-citricos-calendula',
    destination: '/productos/cristales-minerales-citricos',
    permanent: true,
  },
  {
    source: '/productos/wax-melts-aromaticos',
    destination: '/catalogo/wax-melts',
    permanent: true,
  },
];
