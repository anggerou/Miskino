import { callDeepSeekReceiptApi, DEFAULT_DEEPSEEK_MODEL } from '../server/deepseekReceipt';
import { getSharedKeyPool } from '../server/keyPool';
import { IpRateLimiter } from '../server/rateLimit';

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png']);

const rateLimiter = new IpRateLimiter(
  Number(process.env.SCAN_RATE_LIMIT_PER_10_MIN) || 20
);

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

function getAllowedOrigins(): string[] {
  return (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
}

interface ScanBody {
  mimeType?: string;
  imageBase64?: string;
}

interface ReqLike {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: ScanBody | string | null;
}

function parseBody(body: ReqLike['body']): ScanBody {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as ScanBody;
    } catch {
      return {};
    }
  }
  return body;
}

interface ResLike {
  status: (code: number) => ResLike;
  setHeader: (name: string, value: string) => void;
  json: (data: unknown) => void;
  end: () => void;
}

export default async function handler(req: ReqLike, res: ResLike) {
  try {
    return await handleRequest(req, res);
  } catch (err) {
    console.error('[scan-receipt] unhandled error', err);
    const message = err instanceof Error ? err.message : String(err);
    return res.status(500).json({ error: `Internal error: ${message}` });
  }
}

async function handleRequest(req: ReqLike, res: ResLike) {
  const origin = String(req.headers.origin ?? '');
  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.length > 0 && origin && !allowedOrigins.includes(normalizeOrigin(origin))) {
    return res.status(403).json({ error: `Origin not allowed (${origin})` });
  }
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const forwarded = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() || 'unknown';
  const rate = rateLimiter.check(ip);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    return res.status(429).json({ error: 'Too many scan requests. Please try again later.' });
  }

  const pool = getSharedKeyPool();
  if (pool.size === 0) {
    return res.status(503).json({ error: 'DEEPSEEK_API_KEY not configured' });
  }

  const body = parseBody(req.body);
  const mimeType = body.mimeType ?? '';
  const imageBase64 = body.imageBase64 ?? '';
  if (!ALLOWED_MIMES.has(mimeType)) {
    return res.status(400).json({ error: 'Only image/jpeg and image/png are supported' });
  }
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    return res.status(400).json({ error: 'Missing imageBase64 payload' });
  }
  const approxBytes = Math.ceil((imageBase64.length * 3) / 4);
  if (approxBytes > MAX_BYTES) {
    return res.status(413).json({ error: 'Image exceeds 4 MB limit' });
  }

  const model = process.env.DEEPSEEK_MODEL?.trim() || DEFAULT_DEEPSEEK_MODEL;
  const timeoutMs = Number(process.env.DEEPSEEK_REQUEST_TIMEOUT_MS) || 25000;
  const candidates = pool.getOrderForRequest();

  let lastFailure = 'unknown error';
  for (let i = 0; i < candidates.length; i++) {
    const entry = candidates[i];
    pool.recordRequest(entry);
    const result = await callDeepSeekReceiptApi({
      apiKey: entry.key,
      model,
      mimeType: mimeType as 'image/jpeg' | 'image/png',
      base64Data: imageBase64,
      timeoutMs,
    });

    if (result.ok) {
      return res.status(200).json({ ok: true, receipt: result.data });
    }

    if (result.invalidKey) {
      pool.markUnhealthy(entry);
      lastFailure = 'invalid API key';
    } else if (result.invalidJson) {
      pool.markCooldown(entry, 10);
      lastFailure = 'AI returned invalid JSON';
    } else {
      // Only cool down on transient/rate-limit errors; a 400 (e.g. image rejected) should not block retries.
      if (result.status === 429 || result.status >= 500) {
        pool.markCooldown(entry, result.retryAfterSec ?? 30);
      }
      const tail = result.detail ? ` — ${result.detail.replace(/\s+/g, ' ').trim()}` : '';
      lastFailure = `upstream HTTP ${result.status}${tail}`;
    }
  }

  if (candidates.length === 0) {
    return res.status(429).json({ error: 'Scanner key is cooling down. Please try again shortly.' });
  }

  return res.status(502).json({ error: `DeepSeek scan failed: ${lastFailure}` });
}
