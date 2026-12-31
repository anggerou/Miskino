export interface KeyEntry {
  label: string;
  key: string;
  masked: string;
  healthy: boolean;
  cooldownUntil: number;
  requests: number;
  errors: number;
}

export interface KeyHealthSnapshot {
  label: string;
  status: 'healthy' | 'cooldown' | 'unhealthy';
  cooldownRemainingSec: number;
  requests: number;
  errors: number;
}

function maskKey(key: string): string {
  const tail = key.length >= 4 ? key.slice(-4) : '****';
  return `...${tail}`;
}

/**
 * Single-key holder for the DeepSeek API key (`DEEPSEEK_API_KEY`).
 * Kept with the same shape as the previous multi-key pool so callers/tests stay simple.
 */
export class DeepSeekKeyPool {
  private entries: KeyEntry[];

  constructor(env: Record<string, string | undefined> = process.env) {
    const val = env.DEEPSEEK_API_KEY?.trim();
    this.entries = val
      ? [
          {
            label: 'key_1',
            key: val,
            masked: maskKey(val),
            healthy: true,
            cooldownUntil: 0,
            requests: 0,
            errors: 0,
          },
        ]
      : [];
  }

  get size(): number {
    return this.entries.length;
  }

  getOrderForRequest(now = Date.now()): KeyEntry[] {
    return this.entries.filter((e) => e.healthy && e.cooldownUntil <= now);
  }

  recordRequest(entry: KeyEntry): void {
    entry.requests += 1;
  }

  markCooldown(entry: KeyEntry, retryAfterSec = 60, now = Date.now()): void {
    entry.errors += 1;
    entry.cooldownUntil = now + Math.max(1, retryAfterSec) * 1000;
  }

  markUnhealthy(entry: KeyEntry): void {
    entry.errors += 1;
    entry.healthy = false;
    console.error(`[scan-receipt] DeepSeek key marked unhealthy (${entry.masked})`);
  }

  getHealth(now = Date.now()): KeyHealthSnapshot[] {
    return this.entries.map((e) => {
      const remainingMs = Math.max(0, e.cooldownUntil - now);
      const status: KeyHealthSnapshot['status'] = !e.healthy
        ? 'unhealthy'
        : remainingMs > 0
          ? 'cooldown'
          : 'healthy';
      return {
        label: e.label,
        status,
        cooldownRemainingSec: Math.ceil(remainingMs / 1000),
        requests: e.requests,
        errors: e.errors,
      };
    });
  }
}

let sharedPool: DeepSeekKeyPool | null = null;
export function getSharedKeyPool(): DeepSeekKeyPool {
  if (!sharedPool) {
    sharedPool = new DeepSeekKeyPool(process.env);
  }
  return sharedPool;
}
