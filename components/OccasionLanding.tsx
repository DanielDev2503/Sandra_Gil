import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SkeletonImage from '@/components/SkeletonImage';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  MessageCircle,
  Sparkles,
  Truck,
} from 'lucide-react';
import {
  buildProductImageAlt,
  formatProductTitle,
  getCategoryByDbTipo,
} from '@/lib/catalog-config';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildProductJsonLd,
  safeJsonLdStringify,
  SITE_URL,
} from '@/lib/seo-schema';

const WA_NUMBER = '573175752029';

export interface OccasionProduct {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  tipo: string | null;
  precio: number | null;
  esBajoPedido: boolean;
  stock: number;
  url_imagen: string | null;
  imagenes?: string[];
  material?: string | null;
}

export interface OccasionFaq {
  pregunta: string;
  respuesta: string;
}

export interface OccasionLandingProps {
  slugPath: string;
  breadcrumbParent?: { name: string; href: string };
  breadcrumbLabel: string;
  kicker: string;
  h1: string;
  intro: string;
  badgeText: string;
  whatsappContext: string;
  showVolumeGuide?: boolean;
  benefits: Array<{ title: string; description: string }>;
  steps: Array<{ number: string; title: string; description: string }>;
  faqs: OccasionFaq[];
  products: OccasionProduct[];
  relatedLinks?: Array<{ label: string; href: string }>;
}

const VOLUME_PACKS = [
  {
    qty: 'x6 unidades',
    ideal: 'Reuniones íntimas o regalos familiares',
    note: 'Aroma y paleta de color a elección sobre diseño base.',
  },
  {
    qty: 'x12 unidades',
    ideal: 'Baby showers, cumpleaños y cenas',
    note: 'Incluye asesoría de etiqueta personalizada con nombre y fecha.',
  },
  {
    qty: 'x24 unidades',
    ideal: 'Bautizos, primeras comuniones y grados',
    note: 'Cotización por volumen ajustada según empaque y diseño.',
  },
  {
    qty: '50+ unidades',
    ideal: 'Bodas, eventos corporativos y marcas',
    note: 'Producción programada con logotipo, paleta y envío coordinado.',
  },
];

export default function OccasionLanding({
  slugPath,
  breadcrumbParent,
  breadcrumbLabel,
  kicker,
  h1,
  intro,
  badgeText,
  whatsappContext,
  showVolumeGuide = true,
  benefits,
  steps,
  faqs,
  products,
  relatedLinks,
}: OccasionLandingProps) {
  const pageUrl = `${SITE_URL}${slugPath}`;
  const mainWaUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    whatsappContext
  )}`;

  const breadcrumbItems = [
    { name: 'Inicio', url: SITE_URL },
    ...(breadcrumbParent
      ? [{ name: breadcrumbParent.name, url: `${SITE_URL}${breadcrumbParent.href}` }]
      : []),
    { name: breadcrumbLabel, url: pageUrl },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#page`,
        name: h1,
        description: intro,
        url: pageUrl,
        inLanguage: 'es-CO',
        mainEntity: { '@id': `${pageUrl}#productos` },
      },
      {
        '@type': 'ItemList',
        '@id': `${pageUrl}#productos`,
        name: breadcrumbLabel,
        itemListElement: products.slice(0, 16).map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: buildProductJsonLd({
            id: p.id,
            nombre: p.nombre,
            slug: p.slug,
            descripcion: p.descripcion,
            precio: p.precio,
            imagen:
              p.imagenes && p.imagenes.length > 0 ? p.imagenes[0] : p.url_imagen,
            tipo: p.tipo,
            material: p.material,
            stock: p.stock,
            esBajoPedido: p.esBajoPedido,
          }),
        })),
      },
      buildBreadcrumbJsonLd(breadcrumbItems),
      buildFaqJsonLd(faqs, `${pageUrl}#faqs`),
    ],
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#FAF8F5]">
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1">
        {/* Hero editorial */}
        <section className="bg-gradient-to-b from-[#F4EFE6] to-[#FAF8F5] border-b border-stone-200/70 py-8 sm:py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-stone-500 font-sans"
            >
              <Link href="/" className="hover:text-[#855E16] transition">
                Inicio
              </Link>
              {breadcrumbParent && (
                <>
                  <span>/</span>
                  <Link
                    href={breadcrumbParent.href}
                    className="hover:text-[#855E16] transition"
                  >
                    {breadcrumbParent.name}
                  </Link>
                </>
              )}
              <span>/</span>
              <span className="text-[#4A3210] font-medium">{breadcrumbLabel}</span>
            </nav>

            <div className="max-w-3xl space-y-3">
              <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs uppercase tracking-[0.18em] font-semibold text-[#855E16] bg-white border border-[#B88A32]/40 rounded-full px-3.5 py-1 shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{kicker}</span>
              </span>

              <h1 className="text-2xl sm:text-4xl lg:text-[2.6rem] font-serif text-[#4A3210] leading-tight">
                {h1}
              </h1>

              <p className="text-sm sm:text-base text-[#5C4018] font-light leading-relaxed">
                {intro}
              </p>

              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#4A3210] bg-white/90 border border-[#B88A32]/35 px-4 py-2 rounded-xl">
                <Truck className="w-4 h-4 text-[#855E16] shrink-0" aria-hidden="true" />
                <span>{badgeText}</span>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                {showVolumeGuide ? (
                  <>
                    <a
                      href={mainWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[46px] rounded-full btn-cta-purchase text-sm font-semibold shadow-sm"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Cotizar por WhatsApp</span>
                    </a>
                    <Link
                      href="/catalogo"
                      prefetch={false}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[46px] rounded-full bg-white hover:bg-[#F4EFE6] border border-stone-300 text-[#2C2A29] text-sm font-semibold transition"
                    >
                      <span>Explorar catálogo</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </>
                ) : (
                  <>
                    <a
                      href="#productos-ocasion"
                      className="inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[46px] rounded-full btn-cta-purchase text-sm font-semibold shadow-sm"
                    >
                      <span>Ver y comprar regalos</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </a>
                    <a
                      href={mainWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[46px] rounded-full bg-white hover:bg-[#F4EFE6] border border-stone-300 text-[#2C2A29] text-sm font-semibold transition"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0 text-[#5C4018]" aria-hidden="true" />
                      <span>Asesoría por WhatsApp</span>
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Grilla de productos reales */}
        <section id="productos-ocasion" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 mb-6 border-b border-stone-200/70">
            <h2 className="text-xl sm:text-2xl font-serif text-[#4A3210]">
              Diseños Disponibles en Nuestro Taller
            </h2>
            <span className="text-xs uppercase tracking-wider text-[#855E16] font-semibold">
              {products.length} opciones reales
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {products.map((product, idx) => {
              const displayName = formatProductTitle(product.nombre);
              const imgUrl =
                product.imagenes && product.imagenes.length > 0
                  ? product.imagenes[0]
                  : product.url_imagen || '/logo-sandra.webp';
              const cat = getCategoryByDbTipo(product.tipo);
              const productWa = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                `Hola Sandra, me interesa el diseño "${displayName}" para ${breadcrumbLabel}. ¿Me compartes disponibilidad y cotización?`
              )}`;

              return (
                <article
                  key={product.id}
                  className="bg-white rounded-xl border border-stone-200/80 overflow-hidden flex flex-col justify-between hover:shadow-md hover:border-[#B88A32]/50 transition-all"
                >
                  <div>
                    <Link
                      href={`/productos/${product.slug}`}
                      prefetch={false}
                      className="relative aspect-[4/3] block bg-stone-100 overflow-hidden"
                    >
                      <SkeletonImage
                        src={imgUrl}
                        alt={buildProductImageAlt(product)}
                        fill
                        priority={idx < 2}
                        sizes="(max-width: 640px) 48vw, (max-width: 1024px) 30vw, 280px"
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-2 left-2 bg-white/95 text-[#4A3210] border border-[#B88A32]/30 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">
                        {product.esBajoPedido ? 'Bajo Pedido' : cat.singularLabel}
                      </span>
                    </Link>

                    <div className="p-3 sm:p-4">
                      <Link href={`/productos/${product.slug}`} prefetch={false}>
                        <h3 className="font-serif text-sm sm:text-base text-stone-900 line-clamp-2 hover:text-[#855E16] transition">
                          {displayName}
                        </h3>
                      </Link>
                      {typeof product.precio === 'number' && product.precio > 0 && (
                        <p className="font-serif text-sm font-semibold text-[#855E16] mt-1.5">
                          ${product.precio.toLocaleString('es-CO')} COP
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-3 sm:p-4 pt-0 flex flex-col gap-2">
                    {!product.esBajoPedido && typeof product.precio === 'number' && product.precio > 0 ? (
                      <>
                        <Link
                          href={`/productos/${product.slug}`}
                          prefetch={false}
                          className="w-full text-center rounded-full py-2.5 px-3 btn-cta-purchase text-xs sm:text-sm font-semibold"
                        >
                          Ver y comprar
                        </Link>
                      </>
                    ) : (
                      <>
                        <a
                          href={productWa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 px-3 btn-cta-purchase text-xs sm:text-sm font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Cotizar</span>
                        </a>
                        <Link
                          href={`/productos/${product.slug}`}
                          prefetch={false}
                          className="w-full text-center rounded-full py-2 px-3 border border-stone-300 text-stone-700 hover:border-[#2E4A3B] text-xs font-medium transition"
                        >
                          Ver detalles
                        </Link>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Guía de paquetes orientativos por volumen */}
        {showVolumeGuide && (
          <section className="bg-white border-y border-stone-200/70 py-10 sm:py-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
              <div className="max-w-2xl space-y-2">
                <span className="text-[11px] uppercase tracking-[0.2em] text-[#855E16] font-semibold">
                  Guía Orientativa por Volumen
                </span>
                <h2 className="text-2xl sm:text-3xl font-serif text-[#4A3210]">
                  Desde $8.000 COP c/u según diseño, empaque y cantidad
                </h2>
                <p className="text-xs sm:text-sm text-[#5C4018] font-light leading-relaxed">
                  Trabajamos sobre nuestros diseños base artesanales para asegurar calidad y tiempos de entrega. La cotización exacta se ajusta por WhatsApp según personalización de etiqueta, color, aroma y fecha del evento.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {VOLUME_PACKS.map((pack) => (
                  <div
                    key={pack.qty}
                    className="rounded-2xl bg-[#FAF8F5] border border-[#B88A32]/35 p-5 space-y-2"
                  >
                    <p className="font-serif text-xl text-[#4A3210]">{pack.qty}</p>
                    <p className="text-xs font-semibold text-[#855E16]">{pack.ideal}</p>
                    <p className="text-xs text-stone-600 font-light leading-relaxed">
                      {pack.note}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Beneficios y proceso en 3 pasos */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          <div className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-serif text-[#4A3210]">
              ¿Por qué elegir Sandra Gil?
            </h2>
            <ul className="space-y-3">
              {benefits.map((b) => (
                <li
                  key={b.title}
                  className="bg-white rounded-xl border border-stone-200/80 p-4 flex items-start gap-3"
                >
                  <CheckCircle2
                    className="w-5 h-5 text-[#855E16] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-serif text-sm sm:text-base text-[#4A3210]">
                      {b.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed mt-0.5">
                      {b.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-serif text-[#4A3210]">
              Cómo pedir en 3 pasos
            </h2>
            <ol className="space-y-3">
              {steps.map((s) => (
                <li
                  key={s.number}
                  className="bg-[#F4EFE6]/70 rounded-xl border border-[#B88A32]/30 p-4 flex items-start gap-3.5"
                >
                  <span className="font-serif text-lg font-semibold text-[#855E16] w-8 h-8 rounded-full bg-white border border-[#B88A32]/40 flex items-center justify-center shrink-0">
                    {s.number}
                  </span>
                  <div>
                    <h3 className="font-serif text-sm sm:text-base text-[#4A3210]">
                      {s.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5C4018] font-light leading-relaxed mt-0.5">
                      {s.description.includes('solicita tu Envío Express aquí') ? (
                        <>
                          {s.description.split('solicita tu Envío Express aquí')[0]}
                          <Link href="/envio-express" className="font-semibold text-[#2E4A3B] underline underline-offset-2">
                            solicita tu Envío Express aquí
                          </Link>
                          {s.description.split('solicita tu Envío Express aquí')[1]}
                        </>
                      ) : (
                        s.description
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Preguntas frecuentes */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 space-y-4">
          <h2 className="text-xl sm:text-2xl font-serif text-[#4A3210] text-center">
            Preguntas Frecuentes
          </h2>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.pregunta}
                className="group bg-white rounded-xl border border-stone-200/80 p-4 open:border-[#B88A32]/50"
              >
                <summary className="font-serif text-sm sm:text-base text-[#4A3210] cursor-pointer list-none flex items-center justify-between gap-3">
                  <span>{faq.pregunta}</span>
                  <ChevronDown className="w-4 h-4 text-[#855E16] shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed mt-2.5 pt-2.5 border-t border-stone-100">
                  {faq.respuesta}
                </p>
              </details>
            ))}
          </div>

          {relatedLinks && relatedLinks.length > 0 && (
            <div className="pt-6 text-center space-y-3">
              <p className="text-xs uppercase tracking-wider text-stone-500 font-semibold">
                Otras ocasiones y regalos
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {relatedLinks.map((rl) => (
                  <Link
                    key={rl.href}
                    href={rl.href}
                    prefetch={false}
                    className="px-4 py-2 rounded-full bg-white border border-[#B88A32]/40 text-xs font-medium text-[#4A3210] hover:bg-[#F4EFE6] transition"
                  >
                    {rl.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <Footer />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLdStringify(jsonLd),
        }}
      />
    </div>
  );
}
