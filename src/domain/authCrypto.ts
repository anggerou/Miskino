const PBKDF2_ITERATIONS = 210_000;
const SALT_BYTES = 16;
const HASH_BITS = 256;

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function hashPassword(
  password: string,
  existingSaltBase64?: string
): Promise<{ hash: string; salt: string }> {
  const saltBytes = existingSaltBase64
    ? fromBase64(existingSaltBase64)
    : crypto.getRandomValues(new Uint8Array(SALT_BYTES));

  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    HASH_BITS
  );

  return {
    hash: toBase64(new Uint8Array(derived)),
    salt: toBase64(saltBytes),
  };
}

export async function verifyPassword(
  password: string,
  expectedHashBase64: string,
  saltBase64: string
): Promise<boolean> {
  const { hash } = await hashPassword(password, saltBase64);
  const a = fromBase64(hash);
  const b = fromBase64(expectedHashBase64);
  return timingSafeEqual(a, b);
}
