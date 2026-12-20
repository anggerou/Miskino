const WINDOW_MS = 10 * 60 * 1000;

export class IpRateLimiter {
  private hits = new Map<string, number[]>();

  constructor(private maxPerWindow = 20) {}

  check(ip: string, now = Date.now()): { allowed: boolean; remaining: number; retryAfterSec: number } {
    const cutoff = now - WINDOW_MS;
    const prev = (this.hits.get(ip) ?? []).filter((t) => t > cutoff);
    if (prev.length >= this.maxPerWindow) {
      const oldest = prev[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
      this.hits.set(ip, prev);
      return { allowed: false, remaining: 0, retryAfterSec };
    }
    prev.push(now);
    this.hits.set(ip, prev);
    return { allowed: true, remaining: this.maxPerWindow - prev.length, retryAfterSec: 0 };
  }
}
