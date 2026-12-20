import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import OccasionLanding from '@/components/OccasionLanding';
import { SITE_URL } from '@/lib/seo-schema';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Recordatorios para Bodas y Matrimonios',
  description:
    'Recordatorios artesanales de boda en 100% cera de soya en Bogotá. Desde $8.000 COP c/u con nombres, fecha y aroma elegido. Envío Gratis en Bogotá.',
  alternates: { canonical: `${SITE_URL}/recordatorios/bodas` },
  openGraph: {
    title: 'Recordatorios para Bodas y Matrimonios | Sandra Gil Velas',
    description:
      'Detalles de matrimonio y aniversario en velas de cera de soya con etiqueta personalizada y 28 fragancias.',
    url: `${SITE_URL}/recordatorios/bodas`,
    siteName: 'Sandra Gil Velas Artesanales',
    locale: 'es_CO',
    type: 'website',
  },
};

export default async function BodasPage() {
  const products = await prisma.producto.findMany({
    where: {
      activo: true,
      esRecordatorio: true,
      tiposRecordatorio: { has: 'bodas-aniversarios' },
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
      slugPath="/recordatorios/bodas"
      breadcrumbParent={{ name: 'Recordatorios', href: '/recordatorios' }}
      breadcrumbLabel="Bodas"
      kicker="Recordatorios de Matrimonio · Aniversarios"
      h1="Recordatorios para Bodas en Velas de Cera de Soya en Bogotá"
      intro="Sorprende a tus invitados con un recuerdo duradero y aromático. Adaptamos nuestros diseños base en cera de soya natural con los nombres de los novios, fecha de la boda, flores artesanales y el aroma que represente su historia."
      badgeText="Desde $8.000 COP c/u según diseño, empaque y cantidad · Envíos a toda Colombia"
      whatsappContext="Hola Sandra, quiero cotizar recordatorios en velas artesanales para una boda / aniversario."
      benefits={[
        {
          title: 'Estética elegante y atemporal',
          description:
            'Paletas en marfil, dorado, champagne o tonos pastel que armonizan con la decoración de tu matrimonio.',
        },
        {
          title: 'Firma olfativa para tu celebración',
          description:
            'Elige entre 28 aromas finos como Rosas Silvestres, Jazmín Imperial, Vainilla Francesa o Naranja Bergamota.',
        },
        {
          title: 'Producción cuidada por lotes',
          description:
            'Cada recordatorio es vertido a mano en Bogotá, empacado con protección reforzada y entregado en la fecha acordada.',
        },
      ]}
      steps={[
        {
          number: '1',
          title: 'Selecciona tus diseños favoritos',
          description:
            'Elige uno o varios modelos base según el estilo y presupuesto de tu matrimonio.',
        },
        {
          number: '2',
          title: 'Personaliza los detalles',
          description:
            'Define colores, fragancia insignia, texto de etiqueta y presentación de empaque.',
        },
        {
          number: '3',
          title: 'Agenda la elaboración',
          description:
            'Recibe cotización por WhatsApp según la cantidad de invitados y asegura tu entrega.',
        },
      ]}
      faqs={[
        {
          pregunta: '¿Qué tiempo de anticipación se necesita para recordatorios de boda?',
          respuesta:
            'Para pedidos de 24 a 100+ unidades recomendamos separar con 3 a 4 semanas de anticipación para cuidar cada acabado y etiqueta.',
        },
        {
          pregunta: '¿Se puede elegir el aroma y los nombres en la etiqueta?',
          respuesta:
            'Sí. Puedes elegir cualquiera de los 28 aromas activos e incluir los nombres de la pareja, la fecha y una frase corta de agradecimiento.',
        },
        {
          pregunta: '¿Hacen envíos fuera de Bogotá para bodas en otras ciudades?',
          respuesta:
            'Sí, despachamos a toda Colombia vía Servientrega ($9.000 COP ciudades principales; $24.000 COP trayectos especiales) con embalaje reforzado.',
        },
      ]}
      products={products}
      relatedLinks={[
        { label: 'Recordatorios para Bautizos', href: '/recordatorios/bautizos' },
        {
          label: 'Baby Shower y Primera Comunión',
          href: '/recordatorios/baby-shower-y-primera-comunion',
        },
        { label: 'Regalos Corporativos', href: '/regalos-corporativos' },
        { label: 'Velas Personalizadas', href: '/personalizadas' },
      ]}
    />
  );
}
