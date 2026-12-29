import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { verifyRevalidationSecret } from '../lib/revalidation-auth';

describe('verifyRevalidationSecret', () => {
  it('rejects requests when REVALIDATION_SECRET is missing or empty', () => {
    assert.equal(verifyRevalidationSecret('any-provided-token', undefined), false);
    assert.equal(verifyRevalidationSecret('any-provided-token', ''), false);
    assert.equal(verifyRevalidationSecret('any-provided-token', '   '), false);
    assert.equal(verifyRevalidationSecret('', ''), false);
  });

  it('rejects requests when provided secret is missing or mismatched', () => {
    assert.equal(verifyRevalidationSecret(undefined, 'rotated-secret-value'), false);
    assert.equal(verifyRevalidationSecret(null, 'rotated-secret-value'), false);
    assert.equal(verifyRevalidationSecret('', 'rotated-secret-value'), false);
    assert.equal(verifyRevalidationSecret('wrong-secret-value', 'rotated-secret-value'), false);
    assert.equal(verifyRevalidationSecret('rotated-secret-valu', 'rotated-secret-value'), false);
  });

  it('accepts exact matching secret values', () => {
    assert.equal(verifyRevalidationSecret('rotated-secret-value', 'rotated-secret-value'), true);
    assert.equal(verifyRevalidationSecret('  rotated-secret-value  ', 'rotated-secret-value'), true);
  });
});
