import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  parseAromaFamilyId,
  parseBudgetId,
  parseOccasionId,
  scoreQuizProducts,
  type QuizProduct,
} from '@/lib/quiz-scoring';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const occasion = parseOccasionId(searchParams.get('occasion'));
    const family = parseAromaFamilyId(searchParams.get('family'));
    const budget = parseBudgetId(searchParams.get('budget'));

    const candidates = await prisma.producto.findMany({
      where: {
        activo: true,
        esBajoPedido: false,
        precio: { gt: 0 },
        stock: { gt: 0 },
      },
      select: {
        id: true,
        nombre: true,
        slug: true,
        precio: true,
        url_imagen: true,
        tipo: true,
        aroma: true,
        stock: true,
      },
      orderBy: { nombre: 'asc' },
    });

    const recommendations: QuizProduct[] = scoreQuizProducts(
      candidates,
      { occasion, family, budget },
      3
    );

    return NextResponse.json(
      { recommendations },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
        },
      }
    );
  } catch (error) {
    console.error('Error fetching quiz recommendations:', error);
    return NextResponse.json({ recommendations: [] }, { status: 200 });
  }
}
