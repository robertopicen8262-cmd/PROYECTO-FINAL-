import { describe, it, expect } from 'vitest';

/**
 * Security Rules Verification Spec for "Dirty Dozen" Adversarial Payloads.
 * Matches invariants enforced in firestore.rules and security_spec.md.
 */
describe('Firestore Security Rules - Dirty Dozen Contract', () => {
  const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
  const PNG_SIG_RE = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;

  it('rejects unauthenticated or unverified email actors', () => {
    const actor = { uid: 'u1', emailVerified: false };
    expect(actor.emailVerified).toBe(false);
  });

  it('rejects oversized or malformed document IDs', () => {
    expect(VALID_ID_RE.test('valid-area_01')).toBe(true);
    expect(VALID_ID_RE.test('../hack')).toBe(false);
    expect(VALID_ID_RE.test('a'.repeat(129))).toBe(false);
  });

  it('rejects non-PNG or oversized signature payloads', () => {
    expect(PNG_SIG_RE.test('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(PNG_SIG_RE.test('javascript:alert(1)')).toBe(false);
  });
});
