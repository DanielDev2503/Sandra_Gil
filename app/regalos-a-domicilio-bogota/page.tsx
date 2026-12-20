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
    take: 16,
  });

  return (
    <OccasionLanding
      slugPath="/regalos-a-domicilio-bogota"
      breadcrumbLabel="Regalos a Domicilio Bogotá"
      kicker="Entrega en Bogotá y la Sabana · Envío Gratis"
      h1="Regalos con Velas Artesanales a Domicilio en Bogotá"
      intro="Sorprende hoy a esa persona especial con velas aromáticas 100% cera de soya, wax melts o jabones artesanales listos para regalar. Disfruta Envío Gratis ($0 COP) en Bogotá, Chía, Cajicá, Cota y Zipaquirá, u opción Express el mismo día."
      badgeText="Envío GRATIS en Bogotá y Sabana · Opción Express mismo día · Pagos seguros con Wompi"
      whatsappContext="Hola Sandra, quiero enviar un regalo a domicilio en Bogotá y necesito asesoría para elegir."
      showVolumeGuide={false}
      benefits={[
        {
          title: 'Envío Gratis en Bogotá y Sabana',
          description:
            'Cobertura sin costo adicional ($0 COP) en Bogotá D.C., Chía, Cajicá, Cota y Zipaquirá (24–48 h tras 1–2 días hábiles de preparación).',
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
            'Despachamos con empaque protegido o coordinamos Envío Express el mismo día en Bogotá desde /envio-express.',
        },
      ]}
      faqs={[
        {
          pregunta: '¿El envío a domicilio en Bogotá es realmente gratis?',
          respuesta:
            'Sí. El envío estándar es $0 COP en Bogotá D.C., Chía, Cajicá, Cota y Zipaquirá. Para entregas el mismo día puedes solicitar Envío Express cuyo valor depende de la distancia.',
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
      products={products}
      relatedLinks={[
        { label: 'Envío Express Bogotá', href: '/envio-express' },
        { label: 'Velas en Envase', href: '/catalogo/velas-en-envase' },
        { label: 'Velas Esculpidas', href: '/catalogo/velas-esculpidas' },
        { label: 'Wax Melts', href: '/catalogo/wax-melts' },
      ]}
    />
  );
}
