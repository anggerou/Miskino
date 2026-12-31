import { describe, expect, it } from 'vitest';
import { MASKED_BALANCE, formatWalletBalance } from '../../src/features/home/WalletStack';
import { DEFAULT_SETTINGS } from '../../src/data/repositories/interfaces';

describe('wallet balance formatting', () => {
  it('formats positive and negative balances', () => {
    expect(formatWalletBalance(150000, false)).toBe('Rp\u00A0150.000');
    expect(formatWalletBalance(-25000, false)).toBe('-Rp\u00A025.000');
  });

  it('masks the balance when hidden', () => {
    expect(formatWalletBalance(150000, true)).toBe(MASKED_BALANCE);
    expect(formatWalletBalance(-25000, true)).toBe(MASKED_BALANCE);
  });
});

describe('settings defaults for wallets', () => {
  it('defaults to no wallets and balances visible', () => {
    expect(DEFAULT_SETTINGS.wallets).toEqual([]);
    expect(DEFAULT_SETTINGS.hideBalances).toBe(false);
  });
});
