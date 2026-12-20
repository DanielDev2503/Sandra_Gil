import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const revalidate = 3600;

export async function GET() {
  try {
    const items = await prisma.producto.findMany({
      where: {
        activo: true,
        esBajoPedido: false,
        stock: { gt: 0 },
        precio: { gt: 0 },
        tipo: { in: ['waxmell', 'JABON'] },
      },
      select: {
        id: true,
        nombre: true,
        slug: true,
        precio: true,
        url_imagen: true,
        imagenes: true,
        tipo: true,
        aroma: true,
        stock: true,
      },
      orderBy: { precio: 'asc' },
      take: 6,
    });

    const data = items.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      slug: p.slug,
      precio: p.precio,
      url_imagen:
        p.imagenes && p.imagenes.length > 0 ? p.imagenes[0] : p.url_imagen,
      tipo: p.tipo,
      aroma: p.aroma,
      stock: p.stock,
    }));

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    console.error('Error fetching upsell items:', error);
    return NextResponse.json([], { status: 200 });
  }
}
