import crypto from 'node:crypto';

export interface RevalidationDependencies {
  revalidatePath: (originalPath: string, type?: 'layout' | 'page') => void;
  revalidateTag: (tag: string, profile: string) => void;
  env: {
    REVALIDATION_SECRET?: string;
  };
}

export interface RevalidationResult {
  status: number;
  body: Record<string, unknown>;
}

export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) {
    return null;
  }

  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return null;
  }

  const token = match[1].trim();
  return token.length > 0 ? token : null;
}

export function verifyRevalidationSecret(
  providedToken: string | null,
  expectedSecret: string
): boolean {
  if (!providedToken || !expectedSecret) {
    return false;
  }

  const providedDigest = crypto.createHash('sha256').update(providedToken, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(expectedSecret, 'utf8').digest();

  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

function asOptionalString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function processRevalidationRequest(
  req: Request,
  deps: RevalidationDependencies
): Promise<RevalidationResult> {
  const expectedSecret = deps.env.REVALIDATION_SECRET?.trim();

  if (!expectedSecret) {
    console.error('[Revalidate] REVALIDATION_SECRET no está configurado; rechazando solicitud (fail closed).');
    return {
      status: 503,
      body: { message: 'Servicio de revalidación no configurado' },
    };
  }

  const providedToken = extractBearerToken(req.headers.get('authorization'));

  if (!verifyRevalidationSecret(providedToken, expectedSecret)) {
    console.warn('[Revalidate] Intento de revalidación no autorizado.');
    return {
      status: 401,
      body: { message: 'Token de revalidación inválido o ausente' },
    };
  }

  const url = new URL(req.url);
  let path = asOptionalString(url.searchParams.get('path'));
  let slug = asOptionalString(url.searchParams.get('slug'));
  let tag = asOptionalString(url.searchParams.get('tag'));

  try {
    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const body = (await req.json()) as Record<string, unknown>;
      path = path || asOptionalString(body?.path);
      slug = slug || asOptionalString(body?.slug);
      tag = tag || asOptionalString(body?.tag);
    }
  } catch {
    // Body vacío o no parseable, continuamos con los parámetros disponibles
  }

  try {
    const revalidatedPaths: string[] = [];

    // 1. Invalidar árbol completo de rutas en Vercel CDN mediante el layout raíz
    deps.revalidatePath('/', 'layout');
    revalidatedPaths.push('/ (layout)');

    // 2. Revalidar explícitamente páginas clave de catálogo y storefront
    deps.revalidatePath('/', 'page');
    deps.revalidatePath('/catalogo', 'page');
    deps.revalidatePath('/catalogo/[categoria]', 'page');
    deps.revalidatePath('/personalizadas', 'page');
    deps.revalidatePath('/recordatorios', 'page');
    deps.revalidatePath('/preguntas-frecuentes', 'page');
    const corePaths = [
      '/',
      '/catalogo',
      '/catalogo/[categoria]',
      '/personalizadas',
      '/recordatorios',
      '/preguntas-frecuentes',
    ];
    revalidatedPaths.push(...corePaths);

    // 3. Revalidar ruta personalizada si se especifica
    if (path && !corePaths.includes(path)) {
      deps.revalidatePath(path);
      revalidatedPaths.push(path);
    }

    // 4. Revalidar detalle de producto específico si se pasó slug
    if (slug) {
      const productPath = `/productos/${slug}`;
      deps.revalidatePath(productPath, 'page');
      revalidatedPaths.push(productPath);
    }

    // 5. Revalidar caché por etiqueta si fue suministrada
    if (tag) {
      deps.revalidateTag(tag, 'layout');
      revalidatedPaths.push(`tag:${tag}`);
    }

    console.log(`[Revalidate] Caché invalidada exitosamente en Vercel CDN para: ${revalidatedPaths.join(', ')}`);

    return {
      status: 200,
      body: {
        revalidated: true,
        paths: revalidatedPaths,
        timestamp: new Date().toISOString(),
        now: Date.now(),
      },
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error('[Revalidate] Error revalidando rutas en Vercel:', err);
    return {
      status: 500,
      body: { message: 'Error revalidando ruta', error: errorMessage },
    };
  }
}
