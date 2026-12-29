import { NextRequest, NextResponse } from 'next/server';
import {
  CATALOG_PAGE_SIZE,
  parseSortOrder,
  parseValidCatalogTypes,
  queryCatalogPage,
} from '@/lib/catalog-query';

function parseListParam(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

function parseOptionalNumber(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === '') return undefined;
  const num = Number(raw);
  return Number.isFinite(num) ? num : undefined;
}

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const tipos = parseValidCatalogTypes(sp.get('tipo'));
    const temporada = sp.get('temporada')?.trim() || undefined;
    const aromas = parseListParam(sp.get('aroma'));
    const materials = parseListParam(sp.get('material'));
    const minPrice = parseOptionalNumber(sp.get('minPrice'));
    const maxPrice = parseOptionalNumber(sp.get('maxPrice'));
    const q = sp.get('q')?.trim() || undefined;
    const sort = parseSortOrder(sp.get('sort'));
    const page = parseOptionalNumber(sp.get('page')) ?? 1;
    const limit = parseOptionalNumber(sp.get('limit')) ?? CATALOG_PAGE_SIZE;

    const result = await queryCatalogPage({
      tipos,
      temporada,
      aromas,
      materials,
      minPrice,
      maxPrice,
      q,
      sort,
      page,
      limit,
    });

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch (error) {
    console.error('Error fetching catalog page:', error);
    return NextResponse.json(
      {
        items: [],
        totalCount: 0,
        page: 1,
        limit: CATALOG_PAGE_SIZE,
        hasMore: false,
      },
      { status: 500 }
    );
  }
}
