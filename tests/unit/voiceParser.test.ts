import { describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES } from '../../src/domain/categories';
import { parseVoiceTranscript } from '../../src/domain/voiceParser';

const FIXED_NOW = new Date('2026-12-19T12:00:00+07:00');

describe('voiceParser (Indonesian + English)', () => {
  it('parses standard Indonesian expense: "makan siang 35 ribu di warung"', () => {
    const res = parseVoiceTranscript('makan siang 35 ribu di warung', DEFAULT_CATEGORIES, FIXED_NOW);
    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject({
      amount: 35000,
      type: 'expense',
      categoryId: 'cat_food',
      date: '2026-12-19',
    });
    expect(res[0].note.toLowerCase()).toContain('makan siang');
  });

  it('parses decimal juta and income keywords: "gaji 2,5 juta"', () => {
    const res = parseVoiceTranscript('gaji 2,5 juta', DEFAULT_CATEGORIES, FIXED_NOW);
    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject({
      amount: 2500000,
      type: 'income',
      categoryId: 'cat_salary',
    });
  });

  it('parses shorthand rb and relative date "kemarin"', () => {
    const res = parseVoiceTranscript('kopi 28rb kemarin', DEFAULT_CATEGORIES, FIXED_NOW);
    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject({
      amount: 28000,
      type: 'expense',
      categoryId: 'cat_coffee',
      date: '2026-12-18',
    });
  });

  it('parses spoken Indonesian numbers: "dua puluh lima ribu ojol hari ini"', () => {
    const res = parseVoiceTranscript('dua puluh lima ribu ojol hari ini', DEFAULT_CATEGORIES, FIXED_NOW);
    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject({
      amount: 25000,
      type: 'expense',
      categoryId: 'cat_transport',
      date: '2026-12-19',
    });
  });

  it('parses English voice notes: "lunch 35 thousand yesterday"', () => {
    const res = parseVoiceTranscript('lunch 35 thousand yesterday', DEFAULT_CATEGORIES, FIXED_NOW);
    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject({
      amount: 35000,
      type: 'expense',
      categoryId: 'cat_food',
      date: '2026-12-18',
    });
  });

  it('splits multiple transactions in a single utterance', () => {
    const res = parseVoiceTranscript(
      'makan siang 35 ribu di warung, goride ke kantor 22rb dan kopi kenangan 28 ribu',
      DEFAULT_CATEGORIES,
      FIXED_NOW
    );
    expect(res).toHaveLength(3);
    expect(res.map((r) => r.amount)).toEqual([35000, 22000, 28000]);
    expect(res.map((r) => r.categoryId)).toEqual(['cat_food', 'cat_transport', 'cat_coffee']);
  });

  it('does NOT falsely split when conjunction has only one amount', () => {
    const res = parseVoiceTranscript('nasi dan es teh 35 ribu', DEFAULT_CATEGORIES, FIXED_NOW);
    expect(res).toHaveLength(1);
    expect(res[0].amount).toBe(35000);
  });

  it('handles Rp formatted numbers and slang', () => {
    expect(parseVoiceTranscript('parkir goceng', DEFAULT_CATEGORIES, FIXED_NOW)[0].amount).toBe(5000);
    expect(parseVoiceTranscript('PLN Rp 350.000', DEFAULT_CATEGORIES, FIXED_NOW)[0]).toMatchObject({
      amount: 350000,
      categoryId: 'cat_bills',
    });
  });
});
