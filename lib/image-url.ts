export const DEFAULT_FALLBACK_IMAGE = '/logo-sandra.webp';

export function formatSupabaseUrl(url?: string | null): string {
  if (!url || typeof url !== 'string' || url.trim() === '' || url.includes('data:image/svg+xml')) {
    return DEFAULT_FALLBACK_IMAGE;
  }
  let cleanUrl = url.trim();

  // Eliminar parámetros de consulta dinámicos (?t=..., ?v=..., timestamps) para permitir cache hit en Vercel CDN
  if (!cleanUrl.startsWith('data:')) {
    const questionMarkIndex = cleanUrl.indexOf('?');
    if (questionMarkIndex !== -1) {
      cleanUrl = cleanUrl.substring(0, questionMarkIndex);
    }
  }

  if (
    cleanUrl.startsWith('http://') ||
    cleanUrl.startsWith('https://') ||
    cleanUrl.startsWith('data:') ||
    cleanUrl.startsWith('/logo') ||
    cleanUrl.startsWith('/images/') ||
    cleanUrl.startsWith('/favicon') ||
    cleanUrl.startsWith('/icon')
  ) {
    return cleanUrl;
  }
  const basePath = 'https://imdyyahjqntkcjdliywt.supabase.co/storage/v1/object/public/productos';
  if (cleanUrl.startsWith('/')) {
    return `${basePath}${cleanUrl}`;
  }
  return `${basePath}/${cleanUrl}`;
}
