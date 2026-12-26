import { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';
import { CATEGORY_CONFIGS } from '@/lib/catalog-config';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://sandragilvelas.com';

  const now = new Date();

  const categoryRoutes: MetadataRoute.Sitemap = CATEGORY_CONFIGS.map((cat) => ({
    url: `${baseUrl}/catalogo/${cat.slug}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  const occasionRoutes: MetadataRoute.Sitemap = [
    '/recordatorios/bautizos',
    '/recordatorios/bodas',
    '/recordatorios/baby-shower-y-primera-comunion',
    '/regalos-corporativos',
    '/regalos-a-domicilio-bogota',
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/catalogo`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    ...categoryRoutes,
    ...occasionRoutes,
    {
      url: `${baseUrl}/personalizadas`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/recordatorios`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/envio-express`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/nosotros`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/preguntas-frecuentes`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/legal/politica-de-envios`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/legal/politica-de-devoluciones`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/legal/aviso-legal`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/legal/politica-de-privacidad`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/legal/politica-de-cookies`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/legal/terminos-y-condiciones`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  try {
    const activeProducts = await prisma.producto.findMany({
      where: {
        activo: true,
        NOT: [
          { nombre: { contains: 'prueba', mode: 'insensitive' } },
          { descripcion: { contains: 'prueba', mode: 'insensitive' } },
          { nombre: { contains: 'produvto', mode: 'insensitive' } },
          { nombre: { contains: 'lololol', mode: 'insensitive' } },
        ],
      },
      select: { id: true, slug: true, updatedAt: true },
    });

    const productRoutes: MetadataRoute.Sitemap = activeProducts.map((product) => ({
      url: `${baseUrl}/productos/${product.slug}`,
      lastModified: product.updatedAt || now,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    return [...staticRoutes, ...productRoutes];
  } catch (error) {
    console.error('Error fetching products for sitemap:', error);
    return staticRoutes;
  }
}
