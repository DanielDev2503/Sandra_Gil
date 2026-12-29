import crypto from 'node:crypto';

/**
 * Verifies a revalidation token against the configured REVALIDATION_SECRET
 * using a constant-time comparison. Rejects all requests when the secret is
 * missing or empty (no hardcoded fallback).
 */
export function verifyRevalidationSecret(
  providedSecret: string | null | undefined,
  expectedSecret: string | null | undefined
): boolean {
  const normalizedExpected = expectedSecret?.trim();
  const normalizedProvided = providedSecret?.trim();

  if (!normalizedExpected || !normalizedProvided) {
    return false;
  }

  const expectedBuf = Buffer.from(normalizedExpected, 'utf8');
  const providedBuf = Buffer.from(normalizedProvided, 'utf8');

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}
