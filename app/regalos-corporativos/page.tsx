import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import OccasionLanding from '@/components/OccasionLanding';
import { SITE_URL } from '@/lib/seo-schema';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Regalos Corporativos con Velas Bogotá',
  description:
    'Regalos corporativos en velas de cera de soya con logotipo y paleta de marca en Bogotá. Desde $8.000 COP c/u para clientes y equipos. Envíos CO.',
  alternates: { canonical: `${SITE_URL}/regalos-corporativos` },
  openGraph: {
    title: 'Regalos Corporativos con Velas en Bogotá | Sandra Gil Velas',
    description:
      'Kits y recordatorios empresariales con identidad sensorial, logotipo y aromas exclusivos hechos a mano en Bogotá.',
    url: `${SITE_URL}/regalos-corporativos`,
    siteName: 'Sandra Gil Velas Artesanales',
    locale: 'es_CO',
    type: 'website',
  },
};

export default async function RegalosCorporativosPage() {
  const products = await prisma.producto.findMany({
    where: {
      activo: true,
      esRecordatorio: true,
      tiposRecordatorio: { has: 'corporativos' },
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
    orderBy: { precio: 'asc' },
    take: 16,
  });

  const validPrices = products
    .map((p) => p.precio)
    .filter((pr): pr is number => typeof pr === 'number' && pr > 0);
  const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : 8000;
  const formattedMinPrice = `$${minPrice.toLocaleString('es-CO')} COP`;

  return (
    <OccasionLanding
      slugPath="/regalos-corporativos"
      breadcrumbLabel="Regalos Corporativos"
      kicker="Empresas · Marcas · Eventos Corporativos"
      h1="Regalos Corporativos con Velas Artesanales en Bogotá"
      intro="Sorprende a clientes, aliados y colaboradores con detalles sensoriales en 100% cera de soya natural. Personalizamos nuestros diseños base con el logotipo, paleta de colores y aroma de tu marca."
      badgeText={`Desde ${formattedMinPrice} c/u según diseño, empaque y cantidad · Cotización empresarial por WhatsApp`}
      whatsappContext="Hola Sandra, quiero cotizar regalos corporativos en velas artesanales para mi empresa."
      benefits={[
        {
          title: 'Branding en etiqueta y paleta',
          description:
            'Integramos tu logotipo, mensaje institucional y colores corporativos en una presentación sobria y artesanal.',
        },
        {
          title: 'Regalo sostenible y útil',
          description:
            '100% cera de soya biodegradable, libre de parafina y en envases reutilizables que permanecen en el escritorio o el hogar.',
        },
        {
          title: 'Atención ágil y envíos a Colombia',
          description:
            'Entregas coordinadas en Bogotá y la Sabana sin costo adicional, o envíos múltiples a nivel nacional por Servientrega.',
        },
      ]}
      steps={[
        {
          number: '1',
          title: 'Comparte cantidad y fecha',
          description:
            'Indícanos cuántas unidades necesitas, tu presupuesto orientativo y la fecha de entrega deseada.',
        },
        {
          number: '2',
          title: 'Elige diseño base y aroma',
          description:
            'Te asesoramos sobre qué velas, wax melts o jabones combinan mejor con tu marca.',
        },
        {
          number: '3',
          title: 'Aprueba propuesta y recibe',
          description:
            'Producimos tu lote en nuestro taller de Bogotá y coordinamos la entrega con pago seguro vía Wompi o transferencia.',
        },
      ]}
      faqs={[
        {
          pregunta: '¿Qué cantidades manejan para pedidos corporativos?',
          respuesta:
            'Atendemos desde kits ejecutivos pequeños (x6 y x12 unidades) hasta campañas empresariales de x24, 50+ o más unidades.',
        },
        {
          pregunta: '¿Pueden incluir el logotipo de nuestra empresa en las etiquetas?',
          respuesta:
            'Sí, personalizamos las etiquetas con el logotipo y mensaje de tu empresa sobre nuestros diseños base de catálogo.',
        },
        {
          pregunta: '¿Cuál es el tiempo de entrega para regalos empresariales?',
          respuesta:
            'Recomendamos planear con 2 a 4 semanas de anticipación según volumen. Para lotes urgentes en Bogotá consúltanos disponibilidad inmediata por WhatsApp.',
        },
      ]}
      products={products}
      relatedLinks={[
        { label: 'Velas Personalizadas', href: '/personalizadas' },
        { label: 'Recordatorios para Bodas', href: '/recordatorios/bodas' },
        { label: 'Recordatorios para Bautizos', href: '/recordatorios/bautizos' },
        { label: 'Regalos a Domicilio Bogotá', href: '/regalos-a-domicilio-bogota' },
      ]}
    />
  );
}
