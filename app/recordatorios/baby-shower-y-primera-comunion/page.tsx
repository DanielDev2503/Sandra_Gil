import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import OccasionLanding from '@/components/OccasionLanding';
import { SITE_URL } from '@/lib/seo-schema';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Recordatorios Baby Shower y Comunión',
  description:
    'Velas artesanales para baby shower, revelación de género y primera comunión en Bogotá. Desde $8.000 COP c/u con aroma y etiqueta. Envío Gratis local.',
  alternates: {
    canonical: `${SITE_URL}/recordatorios/baby-shower-y-primera-comunion`,
  },
  openGraph: {
    title: 'Recordatorios Baby Shower y Primera Comunión | Sandra Gil Velas',
    description:
      'Detalles tiernos en 100% cera de soya personalizables en color, aroma y etiqueta para baby shower y primera comunión.',
    url: `${SITE_URL}/recordatorios/baby-shower-y-primera-comunion`,
    siteName: 'Sandra Gil Velas Artesanales',
    locale: 'es_CO',
    type: 'website',
  },
};

export default async function BabyShowerComunionPage() {
  const products = await prisma.producto.findMany({
    where: {
      activo: true,
      esRecordatorio: true,
      tiposRecordatorio: { hasSome: ['baby-showers', 'bautizos'] },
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
      slugPath="/recordatorios/baby-shower-y-primera-comunion"
      breadcrumbParent={{ name: 'Recordatorios', href: '/recordatorios' }}
      breadcrumbLabel="Baby Shower y Primera Comunión"
      kicker="Detalles Tiernos · 100% Cera de Soya"
      h1="Recordatorios para Baby Shower y Primera Comunión en Bogotá"
      intro="Celebra la llegada de un bebé o una primera comunión con velas artesanales de cera de soya en tonos pastel, aromas delicados y etiqueta personalizada. Elige cualquier diseño base y adáptalo a tu evento."
      badgeText="Desde $8.000 COP c/u según diseño, empaque y cantidad · Envío Gratis Bogotá y Sabana"
      whatsappContext="Hola Sandra, quiero cotizar recordatorios para baby shower / primera comunión."
      benefits={[
        {
          title: 'Colores suaves y temática personalizada',
          description:
            'Adaptamos tonos marfil, rosa pastel, azul cielo, verde salvia o dorado según la temática del evento o revelación de género.',
        },
        {
          title: 'Aromas delicados y naturales',
          description:
            'Fragancias libres de ftalatos ideales para ambientes familiares: Bebé, Algodón, Lavanda, Tulipán y Vainilla Dulce.',
        },
        {
          title: 'Listos para entregar a tus invitados',
          description:
            'Opciones con presentación cuidada y despacho seguro en Bogotá, Sabana y principales ciudades de Colombia.',
        },
      ]}
      steps={[
        {
          number: '1',
          title: 'Elige tu diseño base',
          description:
            'Explora las velas disponibles y escoge la figura o envase que deseas para tu celebración.',
        },
        {
          number: '2',
          title: 'Personaliza color y mensaje',
          description:
            'Cuéntanos los colores del evento, el aroma y el texto de la tarjeta o etiqueta.',
        },
        {
          number: '3',
          title: 'Confirma y recibe a tiempo',
          description:
            'Aprobamos los detalles por WhatsApp y entregamos en Bogotá o enviamos a nivel nacional.',
        },
      ]}
      faqs={[
        {
          pregunta: '¿Hacen recordatorios para revelación de género?',
          respuesta:
            'Sí. Podemos preparar los detalles en tonos neutros marfil/dorado o dividir las unidades en rosa y azul pastel según tu planeación.',
        },
        {
          pregunta: '¿Cuál es el mínimo de pedido para baby shower o comunión?',
          respuesta:
            'Manejamos paquetes orientativos desde x6, x12, x24 y 50+ unidades. Escríbenos por WhatsApp para cotizar la cantidad exacta que necesitas.',
        },
        {
          pregunta: '¿Puedo combinar varios aromas en un mismo pedido?',
          respuesta:
            'Sí, en pedidos medianos o grandes puedes elegir 1 o 2 aromas principales para tu celebración.',
        },
      ]}
      products={products}
      relatedLinks={[
        { label: 'Recordatorios para Bautizos', href: '/recordatorios/bautizos' },
        { label: 'Recordatorios para Bodas', href: '/recordatorios/bodas' },
        { label: 'Regalos Corporativos', href: '/regalos-corporativos' },
        { label: 'Velas Personalizadas', href: '/personalizadas' },
      ]}
    />
  );
}
