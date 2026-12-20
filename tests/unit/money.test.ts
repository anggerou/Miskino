import { describe, expect, it } from 'vitest';
import {
  ensureIntRp,
  formatRp,
  formatSignedRp,
  makeInitials,
  parseRpInput,
  roundToNearest100,
} from '../../src/domain/money';

describe('money utilities', () => {
  it('formats Indonesian Rupiah with dot separators and no decimals', () => {
    expect(formatRp(0)).toBe('Rp\u00A00');
    expect(formatRp(35000)).toBe('Rp\u00A035.000');
    expect(formatRp(1250000)).toBe('Rp\u00A01.250.000');
    expect(formatRp(8500000)).toBe('Rp\u00A08.500.000');
  });

  it('formats signed Rupiah amounts clearly', () => {
    expect(formatSignedRp(8500000, 'income')).toBe('+Rp\u00A08.500.000');
    expect(formatSignedRp(45000, 'expense')).toBe('-Rp\u00A045.000');
    expect(formatSignedRp(1250000, 'neutral')).toBe('Rp\u00A01.250.000');
  });

  it('parses raw numeric strings into safe integer Rp', () => {
    expect(parseRpInput('Rp 1.250.000')).toBe(1250000);
    expect(parseRpInput('00045000')).toBe(45000);
    expect(parseRpInput('')).toBe(0);
  });

  it('rounds integers cleanly to nearest Rp 100', () => {
    expect(roundToNearest100(42540)).toBe(42500);
    expect(roundToNearest100(42550)).toBe(42600);
    expect(ensureIntRp(1234.6)).toBe(1235);
    expect(ensureIntRp(Number.NaN)).toBe(0);
  });

  it('generates 2-letter initials from user names', () => {
    expect(makeInitials('Rina Putri')).toBe('RP');
    expect(makeInitials('Dimas')).toBe('DI');
    expect(makeInitials('')).toBe('YO');
  });
});
