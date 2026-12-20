import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import OccasionLanding from '@/components/OccasionLanding';
import { SITE_URL } from '@/lib/seo-schema';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Recordatorios para Bautizos en Bogotá',
  description:
    'Recordatorios artesanales en cera de soya para bautizos en Bogotá. Desde $8.000 COP c/u con etiqueta, color y aroma personalizados. Envío Gratis local.',
  alternates: { canonical: `${SITE_URL}/recordatorios/bautizos` },
  openGraph: {
    title: 'Recordatorios para Bautizos en Bogotá | Sandra Gil Velas',
    description:
      'Velas artesanales de cera de soya para bautizos con nombre, fecha y 28 aromas. Envío Gratis en Bogotá y Sabana.',
    url: `${SITE_URL}/recordatorios/bautizos`,
    siteName: 'Sandra Gil Velas Artesanales',
    locale: 'es_CO',
    type: 'website',
  },
};

export default async function BautizosPage() {
  const products = await prisma.producto.findMany({
    where: {
      activo: true,
      esRecordatorio: true,
      tiposRecordatorio: { has: 'bautizos' },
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

  return (
    <OccasionLanding
      slugPath="/recordatorios/bautizos"
      breadcrumbParent={{ name: 'Recordatorios', href: '/recordatorios' }}
      breadcrumbLabel="Bautizos"
      kicker="Recordatorios de Bautizo · 100% Cera de Soya"
      h1="Recordatorios para Bautizos en Velas Artesanales en Bogotá"
      intro="Agradece a familia y padrinos con velas en 100% cera de soya natural adaptadas a la celebración: etiqueta con el nombre y la fecha del bautizo, colores suaves, flores artesanales y aromas tiernos."
      badgeText="Desde $8.000 COP c/u según diseño, empaque y cantidad · Envío Gratis Bogotá y Sabana"
      whatsappContext="Hola Sandra, quiero cotizar recordatorios en velas artesanales para un bautizo en Bogotá."
      benefits={[
        {
          title: 'Personalización sobre diseños base',
          description:
            'Elige tu modelo favorito y adapta color pastel o marfil, aroma suave (como Bebé, Algodón o Lavanda) y etiqueta conmemorativa.',
        },
        {
          title: 'Aroma limpio y seguro para invitados',
          description:
            'Elaboradas con 100% cera de soya vegetal y pabilo de algodón sin plomo: combustión limpia y sin parafina.',
        },
        {
          title: 'Empaque protegido y entrega puntual',
          description:
            'Envío gratis en Bogotá, Chía, Cajicá, Cota y Zipaquirá. Despachos nacionales por Servientrega a toda Colombia.',
        },
      ]}
      steps={[
        {
          number: '1',
          title: 'Escoge tu diseño base',
          description:
            'Revisa las opciones de esta página y selecciona la vela o recordatorio que mejor combine con tu ceremonia.',
        },
        {
          number: '2',
          title: 'Define aroma, color y etiqueta',
          description:
            'Compártenos el nombre del bebé, la fecha del bautizo y tu paleta deseada.',
        },
        {
          number: '3',
          title: 'Confirma cantidad y fecha',
          description:
            'Recibe tu cotización exacta por WhatsApp y agenda la producción en nuestro taller en Bogotá.',
        },
      ]}
      faqs={[
        {
          pregunta: '¿Con cuánta anticipación debo pedir recordatorios para bautizo?',
          respuesta:
            'Recomendamos agendar con 2 a 3 semanas de anticipación para asegurar tiempos cómodos de vertido, curado y personalización de etiquetas. Para cantidades pequeñas pregúntanos por disponibilidad rápida.',
        },
        {
          pregunta: '¿Cuál es el precio de los recordatorios de bautizo?',
          respuesta:
            'Contamos con opciones desde $8.000 COP c/u según el diseño base, empaque y cantidad solicitada (paquetes orientativos x6, x12, x24 y 50+ unidades).',
        },
        {
          pregunta: '¿Qué aromas recomiendan para bautizos?',
          respuesta:
            'Los favoritos son Bebé, Algodón, Lavanda & Manzanilla y Vainilla Francesa por su carácter suave, acogedor y relajante.',
        },
      ]}
      products={products}
      relatedLinks={[
        { label: 'Recordatorios para Bodas', href: '/recordatorios/bodas' },
        {
          label: 'Baby Shower y Primera Comunión',
          href: '/recordatorios/baby-shower-y-primera-comunion',
        },
        { label: 'Regalos Corporativos', href: '/regalos-corporativos' },
        { label: 'Regalos a Domicilio Bogotá', href: '/regalos-a-domicilio-bogota' },
      ]}
    />
  );
}
