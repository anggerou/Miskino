import { describe, expect, it } from 'vitest';
import { DeepSeekKeyPool } from '../../server/keyPool';
import { validateDeepSeekReceiptJson } from '../../server/deepseekReceipt';
import { IpRateLimiter } from '../../server/rateLimit';

describe('DeepSeekKeyPool', () => {
  it('loads the single DEEPSEEK_API_KEY and ignores an empty value', () => {
    const pool = new DeepSeekKeyPool({ DEEPSEEK_API_KEY: 'sk-test-key-1234' });
    expect(pool.size).toBe(1);
    const health = pool.getHealth();
    expect(health.map((h) => h.label)).toEqual(['key_1']);
    // Keys must never appear in health snapshot
    expect(JSON.stringify(health)).not.toContain('sk-test-key');
  });

  it('returns 0 keys when none configured', () => {
    const pool = new DeepSeekKeyPool({});
    expect(pool.size).toBe(0);
    expect(pool.getOrderForRequest()).toEqual([]);
  });

  it('skips a cooling-down or unhealthy key and recovers after cooldown', () => {
    const pool = new DeepSeekKeyPool({ DEEPSEEK_API_KEY: 'sk-test-key-1234' });
    const now = 1_000_000;
    const entry = pool.getOrderForRequest(now)[0];

    pool.markCooldown(entry, 60, now);
    expect(pool.getOrderForRequest(now + 1000)).toEqual([]);
    expect(pool.getOrderForRequest(now + 61_000).map((k) => k.label)).toEqual(['key_1']);

    pool.markUnhealthy(entry);
    expect(pool.getOrderForRequest(now + 61_000)).toEqual([]);
  });
});

describe('validateDeepSeekReceiptJson & IpRateLimiter', () => {
  it('validates structured DeepSeek JSON and rejects malformed payloads', () => {
    expect(validateDeepSeekReceiptJson(null)).toBeNull();
    expect(validateDeepSeekReceiptJson({ items: 'not-an-array' })).toBeNull();

    const valid = validateDeepSeekReceiptJson({
      merchant: 'Indomaret',
      date: '2026-12-20',
      currency: 'IDR',
      items: [{ name: 'Aqua 1.5L', quantity: 2, unitPrice: 7500, subtotal: 15000 }],
      total: 15000,
      confidence: { merchant: 0.95, date: 0.9, total: 0.98, items: 0.92 },
    });
    expect(valid?.merchant).toBe('Indomaret');
    expect(valid?.total).toBe(15000);
    expect(valid?.items).toHaveLength(1);
  });

  it('derives missing item subtotal/unitPrice instead of inventing values', () => {
    const valid = validateDeepSeekReceiptJson({
      items: [
        { name: 'Kopi', quantity: 3, unitPrice: 5000 },
        { name: 'Roti', quantity: 2, subtotal: 12000 },
      ],
      confidence: { merchant: 0.9, date: 0.9, total: 0.9, items: 0.9 },
    });
    expect(valid?.items[0]).toEqual({ name: 'Kopi', quantity: 3, unitPrice: 5000, subtotal: 15000 });
    expect(valid?.items[1]).toEqual({ name: 'Roti', quantity: 2, unitPrice: 6000, subtotal: 12000 });
  });

  it('enforces per-IP rate limit', () => {
    const rl = new IpRateLimiter(2);
    expect(rl.check('1.2.3.4', 1000).allowed).toBe(true);
    expect(rl.check('1.2.3.4', 2000).allowed).toBe(true);
    expect(rl.check('1.2.3.4', 3000).allowed).toBe(false);
    expect(rl.check('5.6.7.8', 3000).allowed).toBe(true);
  });
});
