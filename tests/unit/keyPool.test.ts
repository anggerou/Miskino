import { describe, expect, it } from 'vitest';
import { GeminiKeyPool } from '../../server/keyPool';
import { validateGeminiReceiptJson } from '../../server/geminiReceipt';
import { IpRateLimiter } from '../../server/rateLimit';

describe('GeminiKeyPool', () => {
  it('loads 1..N keys dynamically and ignores empty ones', () => {
    const pool = new GeminiKeyPool({
      GEMINI_API_KEY_1: 'AIzaTestKey1111',
      GEMINI_API_KEY_2: '',
      GEMINI_API_KEY_3: 'AIzaTestKey3333',
      GEMINI_API_KEY_5: 'AIzaTestKey5555',
    });
    expect(pool.size).toBe(3);
    const health = pool.getHealth();
    expect(health.map((h) => h.label)).toEqual(['key_1', 'key_3', 'key_5']);
    // Keys must never appear in health snapshot
    expect(JSON.stringify(health)).not.toContain('AIza');
  });

  it('returns 0 keys when none configured', () => {
    const pool = new GeminiKeyPool({});
    expect(pool.size).toBe(0);
    expect(pool.getOrderForRequest()).toEqual([]);
  });

  it('shuffles keys randomly across calls', () => {
    const pool = new GeminiKeyPool({
      GEMINI_API_KEY_1: 'AIzaKey1',
      GEMINI_API_KEY_2: 'AIzaKey2',
      GEMINI_API_KEY_3: 'AIzaKey3',
      GEMINI_API_KEY_4: 'AIzaKey4',
    });
    const orders = new Set<string>();
    for (let i = 0; i < 30; i++) {
      orders.add(pool.getOrderForRequest().map((k) => k.label).join(','));
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  it('skips cooling-down and unhealthy keys when others are available', () => {
    const pool = new GeminiKeyPool({
      GEMINI_API_KEY_1: 'AIzaKey1',
      GEMINI_API_KEY_2: 'AIzaKey2',
      GEMINI_API_KEY_3: 'AIzaKey3',
    });
    const now = 1_000_000;
    const all = pool.getOrderForRequest(now);
    const k1 = all.find((k) => k.label === 'key_1')!;
    const k2 = all.find((k) => k.label === 'key_2')!;

    pool.markCooldown(k1, 60, now);
    pool.markUnhealthy(k2);

    const next = pool.getOrderForRequest(now + 1000);
    expect(next.map((k) => k.label)).toEqual(['key_3']);

    // After cooldown expires, key_1 recovers while key_2 stays unhealthy
    const recovered = pool.getOrderForRequest(now + 61_000).map((k) => k.label).sort();
    expect(recovered).toEqual(['key_1', 'key_3']);
  });
});

describe('validateGeminiReceiptJson & IpRateLimiter', () => {
  it('validates structured Gemini JSON and rejects malformed payloads', () => {
    expect(validateGeminiReceiptJson(null)).toBeNull();
    expect(validateGeminiReceiptJson({ items: 'not-an-array' })).toBeNull();

    const valid = validateGeminiReceiptJson({
      merchant: 'Indomaret',
      date: '2026-12-20',
      currency: 'IDR',
      items: [{ name: 'Aqua 1.5L', quantity: 2, unitPrice: 7500, subtotal: 15000 }],
      total: 15000,
      confidence: { merchant: 0.95, date: 0.9, total: 0.98, items: 0.92 },
    });
    expect(valid?.merchant).toBe('Indomaret');
    expect(valid?.total).toBe(15000);
  });

  it('enforces per-IP rate limit', () => {
    const rl = new IpRateLimiter(2);
    expect(rl.check('1.2.3.4', 1000).allowed).toBe(true);
    expect(rl.check('1.2.3.4', 2000).allowed).toBe(true);
    expect(rl.check('1.2.3.4', 3000).allowed).toBe(false);
    expect(rl.check('5.6.7.8', 3000).allowed).toBe(true);
  });
});
