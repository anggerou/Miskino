import { callDeepSeekReceiptApi, DEFAULT_DEEPSEEK_MODEL } from '../server/deepseekReceipt';
import { getSharedKeyPool } from '../server/keyPool';
import { IpRateLimiter } from '../server/rateLimit';

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png']);

const rateLimiter = new IpRateLimiter(
  Number(process.env.SCAN_RATE_LIMIT_PER_10_MIN) || 20
);

function getAllowedOrigins(): string[] {
  return (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

interface ReqLike {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: { mimeType?: string; imageBase64?: string };
}

interface ResLike {
  status: (code: number) => ResLike;
  setHeader: (name: string, value: string) => void;
  json: (data: unknown) => void;
  end: () => void;
}

export default async function handler(req: ReqLike, res: ResLike) {
  const origin = String(req.headers.origin ?? '');
  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.length > 0 && origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ error: 'Origin not allowed' });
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

  const mimeType = req.body?.mimeType ?? '';
  const imageBase64 = req.body?.imageBase64 ?? '';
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
      pool.markCooldown(entry, 30);
      lastFailure = 'AI returned invalid JSON';
    } else {
      pool.markCooldown(entry, result.retryAfterSec ?? 60);
      lastFailure = `upstream HTTP ${result.status}`;
    }
  }

  if (candidates.length === 0) {
    return res.status(429).json({ error: 'Scanner key is cooling down. Please try again shortly.' });
  }

  return res.status(502).json({ error: `DeepSeek scan failed: ${lastFailure}` });
}
