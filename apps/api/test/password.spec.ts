import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../src/auth/password';

describe('password hashing', () => {
  it('verifies matching passwords with unique per-call salts', () => {
    const hashA = hashPassword('rahasia-kontrak-123');
    const hashB = hashPassword('rahasia-kontrak-123');

    expect(hashA).not.toEqual(hashB);
    expect(verifyPassword('rahasia-kontrak-123', hashA)).toBe(true);
    expect(verifyPassword('salah-password', hashA)).toBe(false);
    expect(verifyPassword('rahasia-kontrak-123', 'malformed')).toBe(false);
  });
});

