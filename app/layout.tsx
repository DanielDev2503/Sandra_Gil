import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { ToastProvider } from "@/context/ToastContext";
import MotionProvider from "@/components/MotionProvider";
import CartDrawer from "@/components/CartDrawer";
import SkipLink from "@/components/SkipLink";
import WhatsAppButton from "@/components/WhatsAppButton";
import { Analytics } from "@vercel/analytics/next";
import AnalyticsScripts from "@/components/AnalyticsScripts";
import Script from "next/script";
import { safeJsonLdStringify } from "@/lib/seo-schema";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  'https://sandragilvelas.com';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Sandra Gil | Velas Decorativas y Aromáticas de Cera de Soya en Bogotá',
    template: '%s | Sandra Gil Velas',
  },
  description:
    'Tienda artesanal de velas decorativas y aromáticas 100% cera de soya natural vertidas a mano con flores artesanales en Bogotá. Envíos gratis locales y despachos a toda Colombia.',
  keywords: [
    'velas artesanales bogota',
    'velas de cera de soya bogota',
    'velas ecologicas colombia',
    'aromaterapia cera de soya',
    'velas decorativas hechas a mano',
    'velas personalizadas eventos bogota',
    'Sandra Gil',
    'velas artesanales',
  ],
  openGraph: {
    title: 'Sandra Gil | Velas Artesanales y Aromáticas en Bogotá',
    description:
      'Velas ecológicas de cera de soya vertidas a mano con flores artesanales y esencias exclusivas. Combustión limpia.',
    url: siteUrl,
    siteName: 'Sandra Gil Velas Artesanales',
    locale: 'es_CO',
    type: 'website',
    images: [
      {
        url: '/logo-sandra.png',
        width: 1024,
        height: 1024,
        alt: 'Sandra Gil Velas Artesanales Bogotá',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sandra Gil | Velas Decorativas y Aromáticas Artesanales Bogotá',
    description:
      'Velas artesanales premium vertidas a mano con cera de soya natural, flores artesanales y aromas exclusivos en Bogotá, Colombia. Envíos locales y nacionales.',
    images: ['/logo-sandra.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLdGraph = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${siteUrl}/#organization`,
      name: 'Sandra Gil Velas Artesanales',
      url: siteUrl,
      logo: {
        '@type': 'ImageObject',
        '@id': `${siteUrl}/#logo`,
        url: `${siteUrl}/logo-sandra.png`,
        caption: 'Sandra Gil Velas Artesanales',
      },
      image: `${siteUrl}/logo-sandra.png`,
      telephone: '+573175752029',
      sameAs: [
        'https://www.instagram.com/sgcandle.bta',
        'https://www.tiktok.com/@sgcandle.bta',
      ],
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+573175752029',
        contactType: 'customer service',
        areaServed: 'CO',
        availableLanguage: ['Spanish'],
      },
    },
    {
      '@type': ['Store', 'LocalBusiness'],
      '@id': `${siteUrl}/#store`,
      name: 'Sandra Gil - Velas Artesanales',
      url: siteUrl,
      logo: `${siteUrl}/logo-sandra.png`,
      image: `${siteUrl}/logo-sandra.png`,
      description:
        'Taller artesanal en Bogotá especializado en velas decorativas y aromáticas vertidas a mano con 100% cera de soya natural y flores artesanales.',
      telephone: '+573175752029',
      sameAs: [
        'https://www.instagram.com/sgcandle.bta',
        'https://www.tiktok.com/@sgcandle.bta',
      ],
      priceRange: '$$',
      currenciesAccepted: 'COP',
      paymentAccepted:
        'Wompi, Nequi, Daviplata, PSE, Tarjeta de Crédito, Tarjeta de Débito',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Bogotá D.C.',
        addressRegion: 'Cundinamarca',
        addressCountry: 'CO',
      },
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
          ],
          opens: '08:00',
          closes: '18:00',
        },
      ],
      areaServed: [
        { '@type': 'City', name: 'Bogotá D.C.' },
        { '@type': 'City', name: 'Chía' },
        { '@type': 'City', name: 'Cajicá' },
        { '@type': 'City', name: 'Cota' },
        { '@type': 'City', name: 'Zipaquirá' },
        { '@type': 'City', name: 'Sopó' },
        { '@type': 'City', name: 'La Calera' },
        { '@type': 'City', name: 'Soacha' },
        { '@type': 'City', name: 'Funza' },
        { '@type': 'City', name: 'Mosquera' },
        { '@type': 'City', name: 'Madrid' },
        { '@type': 'City', name: 'Facatativá' },
        { '@type': 'City', name: 'Tabio' },
        { '@type': 'City', name: 'Tenjo' },
        { '@type': 'City', name: 'Tocancipá' },
        { '@type': 'City', name: 'Sibaté' },
        { '@type': 'Country', name: 'Colombia' },
      ],
      parentOrganization: {
        '@id': `${siteUrl}/#organization`,
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      url: siteUrl,
      name: 'Sandra Gil Velas Artesanales',
      inLanguage: 'es-CO',
      publisher: {
        '@id': `${siteUrl}/#organization`,
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${playfair.variable} ${plusJakarta.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(jsonLdGraph) }}
        />
      </head>
      <body className="font-sans min-h-screen w-full relative flex flex-col bg-[#FAF8F5] text-[#2C2A29] antialiased overflow-x-hidden">
        <SkipLink />
        <MotionProvider>
          <ToastProvider>
            <CartProvider>
              {children}
              <WhatsAppButton />
              <CartDrawer />
            </CartProvider>
          </ToastProvider>
        </MotionProvider>
        <Analytics />
        <AnalyticsScripts />
        {/* Google Customer Reviews - Insignia de Tienda (diferida tras interacción para optimizar LCP/TBT) */}
        <Script
          id="merchantWidgetDeferred"
          strategy="lazyOnload"
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                var loaded = false;
                function ensureIframeTitle() {
                  var iframes = document.querySelectorAll('iframe#merchantwidgetiframe, div#google-merchantwidget-iframe-wrapper iframe');
                  for (var i = 0; i < iframes.length; i++) {
                    if (!iframes[i].getAttribute('title')) {
                      iframes[i].setAttribute('title', 'Insignia de Google Customer Reviews');
                    }
                  }
                }
                function loadMerchantWidget() {
                  if (loaded) return;
                  loaded = true;
                  var observer = new MutationObserver(ensureIframeTitle);
                  observer.observe(document.body, { childList: true, subtree: true });
                  var s = document.createElement('script');
                  s.src = 'https://www.gstatic.com/shopping/merchant/merchantwidget.js';
                  s.async = true;
                  s.onload = function () {
                    if (typeof merchantwidget !== 'undefined') {
                      merchantwidget.start({
                        merchant_id: 5860719569,
                        position: 'LEFT_BOTTOM',
                        region: 'CO',
                      });
                    }
                    ensureIframeTitle();
                  };
                  document.body.appendChild(s);
                }
                var events = ['scroll', 'pointerdown', 'touchstart', 'keydown'];
                for (var i = 0; i < events.length; i++) {
                  window.addEventListener(events[i], loadMerchantWidget, { once: true, passive: true });
                }
              })();
            `,
          }}
        />
      </body>
    </html>
  );
}

