import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { formatSupabaseUrl } from '@/lib/image-url';
import {
  formatProductTitle,
  getCategoryByDbTipo,
  isSoapTipo,
  stripHtml,
} from '@/lib/catalog-config';
import { formatAromaLabel, getAromaProfile } from '@/lib/aromas';
import { SITE_URL } from '@/lib/seo-schema';

export const dynamic = 'force-dynamic';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeCopy(text: string): string {
  return text
    .replace(/flores\s+(bot[aá]nicas\s+)?(preservadas|disecadas)/gi, 'flores artesanales')
    .replace(/\b(preservadas|disecadas)\b/gi, 'artesanales')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildEnrichedDescription(product: {
  nombre: string;
  descripcion: string;
  tipo: string | null;
  aroma: string | null;
  material: string | null;
  dimensiones: string | null;
}): string {
  const category = getCategoryByDbTipo(product.tipo);
  const soap = isSoapTipo(product.tipo);
  const baseDesc = sanitizeCopy(stripHtml(product.descripcion));

  const details: string[] = [];
  details.push(`Categoría: ${category.singularLabel}.`);
  details.push(`Material: ${product.material?.trim() || category.defaultMaterial}.`);

  if (!soap && product.aroma) {
    const label = formatAromaLabel(product.aroma);
    const profile = getAromaProfile(product.aroma);
    const notes = profile.mood ? ` (${profile.mood.toLowerCase()})` : '';
    details.push(`Aroma: ${label}${notes}.`);
  }

  if (product.dimensiones?.trim()) {
    details.push(`Medidas: ${product.dimensiones.trim()}.`);
  }

  details.push(
    'Elaborado a mano en Bogotá, Colombia por Sandra Gil Velas Artesanales. Entrega estimada: 4 a 6 días hábiles entre elaboración y envío (puede variar según temporada). Envío gratis en Bogotá D.C. y Sabana; despachos nacionales por Servientrega.'
  );

  const combined = `${baseDesc} ${details.join(' ')}`.replace(/\s+/g, ' ').trim();
  if (combined.length <= 4900) return combined;
  return `${combined.slice(0, 4897)}...`;
}

export async function GET() {
  try {
    const rawProducts = await prisma.producto.findMany({
      where: {
        activo: true,
        esBajoPedido: false,
        precio: { gt: 0 },
        NOT: [
          { nombre: { contains: 'prueba', mode: 'insensitive' } },
          { descripcion: { contains: 'prueba', mode: 'insensitive' } },
          { nombre: { contains: 'produvto', mode: 'insensitive' } },
          { nombre: { contains: 'lololol', mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        nombre: true,
        slug: true,
        descripcion: true,
        tipo: true,
        aroma: true,
        material: true,
        dimensiones: true,
        precio: true,
        stock: true,
        url_imagen: true,
        imagenes: true,
      },
      orderBy: { nombre: 'asc' },
    });

    const itemsXml: string[] = [];

    for (const p of rawProducts) {
      if (typeof p.precio !== 'number' || p.precio <= 0) continue;

      const allImages = [
        ...(Array.isArray(p.imagenes) ? p.imagenes : []),
        ...(p.url_imagen ? [p.url_imagen] : []),
      ]
        .map((img) => formatSupabaseUrl(img))
        .filter((url) => url.startsWith('https://'));

      const uniqueImages = Array.from(new Set(allImages));
      if (uniqueImages.length === 0) continue;

      const primaryImage = uniqueImages[0];
      const additionalImages = uniqueImages.slice(1, 6);
      const category = getCategoryByDbTipo(p.tipo);
      const cleanTitle = sanitizeCopy(formatProductTitle(p.nombre)).slice(0, 150);
      const enrichedDesc = buildEnrichedDescription(p);
      const availability = p.stock > 0 ? 'in_stock' : 'out_of_stock';
      const priceValue = `${Math.round(p.precio)} COP`;
      const productUrl = `${SITE_URL}/productos/${p.slug}`;

      const additionalImgTags = additionalImages
        .map((img) => `      <g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`)
        .join('\n');

      itemsXml.push(`    <item>
      <g:id>${escapeXml(p.id)}</g:id>
      <g:title>${escapeXml(cleanTitle)}</g:title>
      <g:description>${escapeXml(enrichedDesc)}</g:description>
      <g:link>${escapeXml(productUrl)}</g:link>
      <g:image_link>${escapeXml(primaryImage)}</g:image_link>${additionalImgTags ? `\n${additionalImgTags}` : ''}
      <g:availability>${availability}</g:availability>
      <g:price>${escapeXml(priceValue)}</g:price>
      <g:brand>Sandra Gil</g:brand>
      <g:condition>new</g:condition>
      <g:identifier_exists>no</g:identifier_exists>
      <g:google_product_category>${escapeXml(category.googleCategory)}</g:google_product_category>
      <g:product_type>${escapeXml(category.productType)}</g:product_type>
      <g:shipping>
        <g:country>CO</g:country>
        <g:service>Envío Nacional Colombia (Gratis en Bogotá y Sabana)</g:service>
        <g:price>9000 COP</g:price>
      </g:shipping>
    </item>`);
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Sandra Gil Velas Artesanales</title>
    <link>${SITE_URL}</link>
    <description>Catálogo oficial de velas aromáticas en cera de soya, velas esculpidas, wax melts, pebeteros y jabones artesanales en Bogotá, Colombia.</description>
${itemsXml.join('\n')}
  </channel>
</rss>`;

    return new NextResponse(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    console.error('Error generating merchant feed XML:', error);
    return new NextResponse(
      `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>Sandra Gil Velas Artesanales</title><link>${SITE_URL}</link><description>Error temporal generando feed</description></channel></rss>`,
      {
        status: 500,
        headers: { 'Content-Type': 'application/xml; charset=utf-8' },
      }
    );
  }
}
