import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import tls from 'node:tls';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildPgPoolTlsOptions, loadDatabaseCaCert } from '../lib/db-tls';

const PG_SSL_REQUEST_CODE = 0x04d2162f; // 80877103

function generateSelfSignedCert(dir: string, cn: string): { key: string; cert: string } {
  const keyPath = path.join(dir, 'untrusted.key');
  const certPath = path.join(dir, 'untrusted.crt');
  execFileSync('openssl', [
    'req',
    '-x509',
    '-newkey',
    'rsa:2048',
    '-nodes',
    '-keyout',
    keyPath,
    '-out',
    certPath,
    '-days',
    '1',
    '-subj',
    `/CN=${cn}`,
  ], { stdio: 'ignore' });
  return {
    key: fs.readFileSync(keyPath, 'utf8'),
    cert: fs.readFileSync(certPath, 'utf8'),
  };
}

function generateCaSignedLocalhostCert(dir: string): {
  caCert: string;
  caPath: string;
  serverKey: string;
  serverCert: string;
} {
  const caKeyPath = path.join(dir, 'ca.key');
  const caCertPath = path.join(dir, 'ca.crt');
  const serverKeyPath = path.join(dir, 'server.key');
  const serverCsrPath = path.join(dir, 'server.csr');
  const serverCertPath = path.join(dir, 'server.crt');
  const extPath = path.join(dir, 'ext.cnf');

  fs.writeFileSync(extPath, 'subjectAltName=IP:127.0.0.1,DNS:localhost\n', 'utf8');

  execFileSync('openssl', [
    'req',
    '-x509',
    '-newkey',
    'rsa:2048',
    '-nodes',
    '-keyout',
    caKeyPath,
    '-out',
    caCertPath,
    '-days',
    '1',
    '-subj',
    '/CN=Test-Local-Root-CA',
  ], { stdio: 'ignore' });

  execFileSync('openssl', [
    'req',
    '-newkey',
    'rsa:2048',
    '-nodes',
    '-keyout',
    serverKeyPath,
    '-out',
    serverCsrPath,
    '-subj',
    '/CN=127.0.0.1',
  ], { stdio: 'ignore' });

  execFileSync('openssl', [
    'x509',
    '-req',
    '-in',
    serverCsrPath,
    '-CA',
    caCertPath,
    '-CAkey',
    caKeyPath,
    '-CAcreateserial',
    '-out',
    serverCertPath,
    '-days',
    '1',
    '-extfile',
    extPath,
  ], { stdio: 'ignore' });

  return {
    caCert: fs.readFileSync(caCertPath, 'utf8'),
    caPath: caCertPath,
    serverKey: fs.readFileSync(serverKeyPath, 'utf8'),
    serverCert: fs.readFileSync(serverCertPath, 'utf8'),
  };
}

function buildPgErrorPacket(message: string): Buffer {
  const payload = Buffer.concat([
    Buffer.from('SERROR\0', 'utf8'),
    Buffer.from('C28000\0', 'utf8'),
    Buffer.from(`M${message}\0`, 'utf8'),
    Buffer.from('\0', 'utf8'),
  ]);
  const header = Buffer.alloc(5);
  header.write('E', 0, 1, 'ascii');
  header.writeInt32BE(payload.length + 4, 1);
  return Buffer.concat([header, payload]);
}

interface MockPgServer {
  port: number;
  getState: () => {
    sslRequestReceived: boolean;
    startupReceived: boolean;
    tlsError: Error | null;
  };
  close: () => Promise<void>;
}

async function startMockPgTlsServer(options: {
  key?: string;
  cert?: string;
  allowPlaintext?: boolean;
}): Promise<MockPgServer> {
  let sslRequestReceived = false;
  let startupReceived = false;
  let tlsError: Error | null = null;
  const sockets = new Set<net.Socket>();

  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));

    socket.once('data', (chunk) => {
      if (chunk.length >= 8 && chunk.readInt32BE(0) === 8 && chunk.readInt32BE(4) === PG_SSL_REQUEST_CODE) {
        sslRequestReceived = true;
        if (!options.key || !options.cert) {
          socket.write('N');
          socket.end();
          return;
        }
        socket.write('S');
        const tlsSocket = new tls.TLSSocket(socket, {
          isServer: true,
          key: options.key,
          cert: options.cert,
        });
        tlsSocket.on('error', (err) => {
          tlsError = err;
        });
        tlsSocket.once('data', () => {
          startupReceived = true;
          tlsSocket.write(buildPgErrorPacket('mock-auth-stop'));
          tlsSocket.end();
        });
      } else if (options.allowPlaintext) {
        startupReceived = true;
        socket.write(buildPgErrorPacket('mock-plaintext-stop'));
        socket.end();
      } else {
        socket.end();
      }
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to bind mock PostgreSQL TLS server');
  }

  return {
    port: address.port,
    getState: () => ({ sslRequestReceived, startupReceived, tlsError }),
    close: async () => {
      for (const s of sockets) {
        s.destroy();
      }
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

describe('buildPgPoolTlsOptions', () => {
  it('appends sslmode=verify-full for non-local hosts when sslmode is omitted', () => {
    const result = buildPgPoolTlsOptions(
      'postgresql://user:pass@aws-1-us-east-2.pooler.supabase.com:6543/postgres?pgbouncer=true',
      {}
    );

    assert.ok(result.connectionString?.includes('sslmode=verify-full'));
    assert.ok(!result.connectionString?.includes('sslmode=no-verify'));
    assert.deepEqual(result.ssl, { rejectUnauthorized: true });
  });

  it('preserves explicit sslmode=disable for local development without TLS', () => {
    const result = buildPgPoolTlsOptions(
      'postgresql://postgres:postgres@127.0.0.1:5432/dev?sslmode=disable',
      {}
    );

    assert.equal(result.ssl, false);
    assert.ok(result.connectionString?.includes('sslmode=disable'));
  });

  it('loads inline PEM from DATABASE_CA_CERT with escaped newlines and strips sslmode so pg preserves ca', () => {
    const inlinePem = '-----BEGIN CERTIFICATE-----\\nFAKECERTDATA\\n-----END CERTIFICATE-----';
    const result = buildPgPoolTlsOptions(
      'postgresql://user:pass@aws-1-us-east-2.pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=verify-full',
      { DATABASE_CA_CERT: inlinePem }
    );

    assert.ok(!result.connectionString?.includes('sslmode='));
    assert.deepEqual(result.ssl, {
      rejectUnauthorized: true,
      ca: '-----BEGIN CERTIFICATE-----\nFAKECERTDATA\n-----END CERTIFICATE-----',
    });
  });

  it('loads CA bundle from PGSSLROOTCERT file path', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pg-ca-test-'));
    try {
      const caPath = path.join(tmpDir, 'root.crt');
      const expected = '-----BEGIN CERTIFICATE-----\nFILECERT\n-----END CERTIFICATE-----\n';
      fs.writeFileSync(caPath, expected, 'utf8');

      const loaded = loadDatabaseCaCert({ PGSSLROOTCERT: caPath });
      assert.equal(loaded, expected);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('lib/db.ts PostgreSQL TLS certificate verification', () => {
  it('rejects untrusted self-signed certificate on default DATABASE_URL and never sends StartupMessage', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pg-tls-untrusted-'));
    const { key, cert } = generateSelfSignedCert(tmpDir, 'untrusted-db.local');
    const server = await startMockPgTlsServer({ key, cert });

    const savedEnv = {
      DATABASE_URL: process.env.DATABASE_URL,
      POSTGRES_PRISMA_URL: process.env.POSTGRES_PRISMA_URL,
      DATABASE_CA_CERT: process.env.DATABASE_CA_CERT,
      PGSSLROOTCERT: process.env.PGSSLROOTCERT,
    };
    const globalObj = globalThis as unknown as { prisma?: unknown };
    const prevPrisma = globalObj.prisma;

    try {
      delete globalObj.prisma;
      process.env.DATABASE_URL = `postgresql://canary_user:canary_pass@127.0.0.1:${server.port}/canary_db`;
      delete process.env.POSTGRES_PRISMA_URL;
      delete process.env.DATABASE_CA_CERT;
      delete process.env.PGSSLROOTCERT;

      const { prisma } = await import(`../lib/db.ts?case=untrusted-${Date.now()}`);
      try {
        await assert.rejects(
          () => prisma.$queryRawUnsafe('SELECT 1'),
          (err: unknown) => {
            const msg = err instanceof Error ? err.message : String(err);
            assert.match(msg, /self-signed|certificate|tls|ssl|unable to verify/i);
            return true;
          }
        );
      } finally {
        await prisma.$disconnect().catch(() => {});
      }

      const state = server.getState();
      assert.equal(state.sslRequestReceived, true, 'Expected PostgreSQL SSLRequest');
      assert.equal(state.startupReceived, false, 'StartupMessage must never be sent to an untrusted cert');
    } finally {
      globalObj.prisma = prevPrisma;
      for (const [k, v] of Object.entries(savedEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
      await server.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('completes TLS handshake when DATABASE_CA_CERT trusts the server certificate', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pg-tls-trusted-'));
    const { caCert, serverKey, serverCert } = generateCaSignedLocalhostCert(tmpDir);
    const server = await startMockPgTlsServer({ key: serverKey, cert: serverCert });

    const savedEnv = {
      DATABASE_URL: process.env.DATABASE_URL,
      POSTGRES_PRISMA_URL: process.env.POSTGRES_PRISMA_URL,
      DATABASE_CA_CERT: process.env.DATABASE_CA_CERT,
      PGSSLROOTCERT: process.env.PGSSLROOTCERT,
    };
    const globalObj = globalThis as unknown as { prisma?: unknown };
    const prevPrisma = globalObj.prisma;

    try {
      delete globalObj.prisma;
      process.env.DATABASE_URL = `postgresql://canary_user:canary_pass@127.0.0.1:${server.port}/canary_db?sslmode=verify-full`;
      delete process.env.POSTGRES_PRISMA_URL;
      process.env.DATABASE_CA_CERT = caCert;
      delete process.env.PGSSLROOTCERT;

      const { prisma } = await import(`../lib/db.ts?case=trusted-${Date.now()}`);
      try {
        await assert.rejects(
          () => prisma.$queryRawUnsafe('SELECT 1'),
          (err: unknown) => {
            const msg = err instanceof Error ? err.message : String(err);
            assert.match(msg, /mock-auth-stop/i);
            return true;
          }
        );
      } finally {
        await prisma.$disconnect().catch(() => {});
      }

      const state = server.getState();
      assert.equal(state.sslRequestReceived, true);
      assert.equal(state.startupReceived, true, 'StartupMessage should be sent after valid CA verification');
    } finally {
      globalObj.prisma = prevPrisma;
      for (const [k, v] of Object.entries(savedEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
      await server.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('allows plaintext local connection when sslmode=disable is explicitly set', async () => {
    const server = await startMockPgTlsServer({ allowPlaintext: true });

    const savedEnv = {
      DATABASE_URL: process.env.DATABASE_URL,
      POSTGRES_PRISMA_URL: process.env.POSTGRES_PRISMA_URL,
      DATABASE_CA_CERT: process.env.DATABASE_CA_CERT,
      PGSSLROOTCERT: process.env.PGSSLROOTCERT,
    };
    const globalObj = globalThis as unknown as { prisma?: unknown };
    const prevPrisma = globalObj.prisma;

    try {
      delete globalObj.prisma;
      process.env.DATABASE_URL = `postgresql://canary_user:canary_pass@127.0.0.1:${server.port}/canary_db?sslmode=disable`;
      delete process.env.POSTGRES_PRISMA_URL;
      delete process.env.DATABASE_CA_CERT;
      delete process.env.PGSSLROOTCERT;

      const { prisma } = await import(`../lib/db.ts?case=disable-${Date.now()}`);
      try {
        await assert.rejects(
          () => prisma.$queryRawUnsafe('SELECT 1'),
          (err: unknown) => {
            const msg = err instanceof Error ? err.message : String(err);
            assert.match(msg, /mock-plaintext-stop/i);
            return true;
          }
        );
      } finally {
        await prisma.$disconnect().catch(() => {});
      }

      const state = server.getState();
      assert.equal(state.sslRequestReceived, false, 'Should not send SSLRequest when sslmode=disable');
      assert.equal(state.startupReceived, true);
    } finally {
      globalObj.prisma = prevPrisma;
      for (const [k, v] of Object.entries(savedEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
      await server.close();
    }
  });
});
