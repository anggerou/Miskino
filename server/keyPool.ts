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

export function cryptoRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0] % maxExclusive;
}

export function fisherYatesShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export class GeminiKeyPool {
  private entries: KeyEntry[];

  constructor(env: Record<string, string | undefined> = process.env) {
    const keys: KeyEntry[] = [];
    const envKeys = Object.keys(env)
      .filter((k) => /^GEMINI_API_KEY_\d+$/.test(k))
      .sort((a, b) => Number(a.split('_').pop()) - Number(b.split('_').pop()));

    for (const envName of envKeys) {
      const val = env[envName]?.trim();
      if (!val) continue;
      const idx = envName.split('_').pop();
      keys.push({
        label: `key_${idx}`,
        key: val,
        masked: maskKey(val),
        healthy: true,
        cooldownUntil: 0,
        requests: 0,
        errors: 0,
      });
    }
    this.entries = keys;
  }

  get size(): number {
    return this.entries.length;
  }

  getOrderForRequest(now = Date.now()): KeyEntry[] {
    const available = this.entries.filter((e) => e.healthy && e.cooldownUntil <= now);
    if (available.length > 0) {
      return fisherYatesShuffle(available);
    }
    // If all healthy keys are cooling down, try healthy ones in random order as last resort
    const healthy = this.entries.filter((e) => e.healthy);
    return fisherYatesShuffle(healthy);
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
    console.error(`[scan-receipt] Marked ${entry.label} (${entry.masked}) as unhealthy`);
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

let sharedPool: GeminiKeyPool | null = null;
export function getSharedKeyPool(): GeminiKeyPool {
  if (!sharedPool) {
    sharedPool = new GeminiKeyPool(process.env);
  }
  return sharedPool;
}
