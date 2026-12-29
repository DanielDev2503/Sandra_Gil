import fs from 'node:fs';
import type { ConnectionOptions } from 'node:tls';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

export function isLocalDatabaseHost(hostname: string): boolean {
  return LOCAL_HOSTS.has(hostname.toLowerCase());
}

/**
 * Loads an optional pinned CA bundle from DATABASE_CA_CERT (inline PEM or file path)
 * or PGSSLROOTCERT (file path or inline PEM). Falls back to undefined so Node uses
 * its system trust store.
 */
export function loadDatabaseCaCert(
  env: Record<string, string | undefined> = process.env
): string | undefined {
  const raw = env.DATABASE_CA_CERT?.trim() || env.PGSSLROOTCERT?.trim();
  if (!raw) {
    return undefined;
  }

  if (raw.includes('-----BEGIN CERTIFICATE-----')) {
    return raw.replace(/\\n/g, '\n');
  }

  return fs.readFileSync(raw, 'utf8');
}

export interface PgPoolTlsOptions {
  connectionString: string | undefined;
  ssl: false | ConnectionOptions;
}

/**
 * Resolves pg.Pool connectionString and ssl options with full TLS certificate
 * and hostname verification (verify-full / rejectUnauthorized: true).
 *
 * - Honors explicit `sslmode=disable` (e.g. local development without TLS).
 * - Appends `sslmode=verify-full` for non-local hosts when `sslmode` is omitted
 *   and no custom CA is provided.
 * - When a custom CA is provided via DATABASE_CA_CERT or PGSSLROOTCERT, strips
 *   `sslmode` from the URL passed to pg.Pool so pg-connection-string does not
 *   overwrite `ssl.ca` with `{}`.
 */
export function buildPgPoolTlsOptions(
  connectionString: string | undefined,
  env: Record<string, string | undefined> = process.env
): PgPoolTlsOptions {
  const ca = loadDatabaseCaCert(env);
  const verifiedSsl: ConnectionOptions = ca
    ? { rejectUnauthorized: true, ca }
    : { rejectUnauthorized: true };

  if (!connectionString) {
    return { connectionString, ssl: verifiedSsl };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(connectionString);
  } catch {
    return { connectionString, ssl: verifiedSsl };
  }

  const sslmode = parsedUrl.searchParams.get('sslmode')?.toLowerCase();

  if (sslmode === 'disable') {
    return { connectionString, ssl: false };
  }

  if (ca) {
    // pg's ConnectionParameters runs Object.assign({}, config, parse(connectionString)),
    // which replaces config.ssl with {} whenever sslmode is present in the URL.
    // Removing sslmode here preserves { rejectUnauthorized: true, ca } (full CA + hostname check).
    parsedUrl.searchParams.delete('sslmode');
    parsedUrl.searchParams.delete('ssl');
    return {
      connectionString: parsedUrl.toString(),
      ssl: verifiedSsl,
    };
  }

  if (!sslmode && !isLocalDatabaseHost(parsedUrl.hostname)) {
    parsedUrl.searchParams.set('sslmode', 'verify-full');
    return {
      connectionString: parsedUrl.toString(),
      ssl: verifiedSsl,
    };
  }

  return {
    connectionString,
    ssl: verifiedSsl,
  };
}
