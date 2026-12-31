import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import OccasionLanding from '@/components/OccasionLanding';
import { SITE_URL } from '@/lib/seo-schema';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Regalos de Velas a Domicilio en Bogotá',
  description:
    'Envía velas aromáticas de cera de soya a domicilio en Bogotá con Envío Gratis ($0 COP) y opción Express el mismo día. Paga con Nequi, PSE o tarjeta.',
  alternates: { canonical: `${SITE_URL}/regalos-a-domicilio-bogota` },
  openGraph: {
    title: 'Regalos a Domicilio en Bogotá | Sandra Gil Velas',
    description:
      'Regalos artesanales en cera de soya listos para enviar hoy en Bogotá y la Sabana. Envío Gratis local y pagos Wompi.',
    url: `${SITE_URL}/regalos-a-domicilio-bogota`,
    siteName: 'Sandra Gil Velas Artesanales',
    locale: 'es_CO',
    type: 'website',
  },
};

export default async function RegalosDomicilioBogotaPage() {
  const products = await prisma.producto.findMany({
    where: {
      activo: true,
      esBajoPedido: false,
      stock: { gt: 0 },
      precio: { gt: 0 },
    },
    select: {
      id: true,
      slug: true,
      nombre: true,
      descripcion: true,
      tipo: true,
      precio: true,
      esBajoPedido: true,
      stock: true,
      url_imagen: true,
      imagenes: true,
      material: true,
    },
    orderBy: [{ tipo: 'asc' }, { precio: 'desc' }],
    take: 24,
  });

  // Priorizar velas en envase y esculpidas primero (evitar 5 jabones al inicio)
  const prioritizedProducts = [...products].sort((a, b) => {
    const rank = (tipo?: string | null) => {
      if (tipo === 'VELA_ENVASE') return 0;
      if (tipo === 'VELA_ESCULPIDA' || tipo === 'VELA') return 1;
      if (tipo === 'waxmell') return 2;
      if (tipo === 'pebetero') return 3;
      return 4;
    };
    return rank(a.tipo) - rank(b.tipo);
  }).slice(0, 16);

  return (
    <OccasionLanding
      slugPath="/regalos-a-domicilio-bogota"
      breadcrumbLabel="Regalos a Domicilio Bogotá"
      kicker="Entrega en Bogotá y la Sabana · Envío Gratis"
      h1="Regalos con Velas Artesanales a Domicilio en Bogotá"
      intro="Sorprende a esa persona especial con velas aromáticas 100% cera de soya, wax melts o jabones artesanales listos para regalar. Envío Gratis ($0 COP) en Bogotá D.C. y Sabana (entrega en 4 a 6 días hábiles, según temporada) u opción Express el mismo día en Bogotá."
      badgeText="Envío GRATIS en Bogotá y Sabana · Entrega 4–6 días hábiles · Pagos seguros con Wompi"
      whatsappContext="Hola Sandra, quiero enviar un regalo a domicilio en Bogotá y necesito asesoría para elegir."
      showVolumeGuide={false}
      benefits={[
        {
          title: 'Envío Gratis en Bogotá y Sabana',
          description:
            'Cobertura sin costo adicional ($0 COP) en Bogotá D.C. y 15 municipios de la Sabana. Entrega estimada de 4 a 6 días hábiles (según temporada).',
        },
        {
          title: '¿Lo necesitas hoy mismo?',
          description:
            'Activa nuestro servicio de Envío Express el mismo día en el perímetro urbano de Bogotá mediante mensajería de aplicación verificada.',
        },
        {
          title: 'Pago fácil y seguro con Wompi',
          description:
            'Paga en línea con Nequi, Daviplata, PSE o tarjetas de crédito y débito a través de la pasarela Wompi (Bancolombia).',
        },
      ]}
      steps={[
        {
          number: '1',
          title: 'Elige tu regalo ideal',
          description:
            'Selecciona una vela en envase, vela esculpida, wax melt o jabón artesanal disponible en stock.',
        },
        {
          number: '2',
          title: 'Personaliza el aroma',
          description:
            'Escoge la fragancia entre 28 aromas clasificados en 4 familias olfativas y completa el pago en Wompi.',
        },
        {
          number: '3',
          title: 'Recibe en la puerta',
          description:
            'Despachamos con empaque protegido o, si es en Bogotá D.C., solicita tu Envío Express aquí.',
        },
      ]}
      faqs={[
        {
          pregunta: '¿El envío a domicilio en Bogotá y Sabana es realmente gratis?',
          respuesta:
            'Sí. El envío estándar es $0 COP en Bogotá D.C. y 15 municipios de la Sabana (Chía, Cajicá, Cota, Zipaquirá, Sopó, La Calera, Soacha, Funza, Mosquera, Madrid, Facatativá, Tabio, Tenjo, Tocancipá y Sibaté).',
        },
        {
          pregunta: '¿Puedo agregar una nota de regalo con mi pedido?',
          respuesta:
            'Sí. Escribe tu dedicatoria en el campo "Notas de Entrega" durante el checkout o compártela por WhatsApp con tu número de pedido.',
        },
        {
          pregunta: '¿Qué medios de pago aceptan para regalos a domicilio?',
          respuesta:
            'Aceptamos Nequi, Daviplata, PSE y tarjetas de crédito o débito de forma segura a través de Wompi (Bancolombia).',
        },
      ]}
      products={prioritizedProducts}
      relatedLinks={[
        { label: 'Envío Express Bogotá', href: '/envio-express' },
        { label: 'Velas en Envase', href: '/catalogo/velas-en-envase' },
        { label: 'Velas Esculpidas', href: '/catalogo/velas-esculpidas' },
        { label: 'Wax Melts', href: '/catalogo/wax-melts' },
      ]}
    />
  );
}
