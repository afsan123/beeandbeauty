import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateAdminCredentials,
  createAdminToken,
  verifyAdminToken,
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
} from '../services/adminAuth.ts';

describe('Executive Admin Authentication & Security', () => {
  it('validates canonical admin credentials successfully', () => {
    assert.equal(validateAdminCredentials(ADMIN_EMAIL, ADMIN_PASSWORD), true);
    assert.equal(validateAdminCredentials('random@gmail.com', 'wrong'), false);
    assert.equal(validateAdminCredentials(ADMIN_EMAIL, 'wrong'), false);
  });

  it('creates and verifies tamper-proof session tokens', () => {
    const adminUser = {
      email: ADMIN_EMAIL,
      name: 'Executive Director',
      role: 'superadmin' as const,
    };
    const token = createAdminToken(adminUser);
    assert.ok(token);
    assert.ok(token.includes('.'));

    const verified = verifyAdminToken(token);
    assert.ok(verified);
    assert.equal(verified?.email, ADMIN_EMAIL);
    assert.equal(verified?.role, 'superadmin');

    // Tampered token test
    const tampered = token + 'evil';
    assert.equal(verifyAdminToken(tampered), null);
  });
});

