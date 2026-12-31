/**
 * DeepSeek receipt scanner endpoint — Vercel Edge Function.
 *
 * Runs on the Edge runtime so the request body is read manually via `request.json()`
 * (no Node body-parser step that can fail with an opaque HTTP 500). Only uses
 * fetch + Web APIs, so there are no Node-specific dependencies.
 */
import { callDeepSeekReceiptApi, DEFAULT_DEEPSEEK_MODEL } from '../server/deepseekReceipt';
import { IpRateLimiter } from '../server/rateLimit';

export const config = { runtime: 'edge' };

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB decoded image
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png']);
const DEFAULT_TIMEOUT_MS = 20_000;

const rateLimiter = new IpRateLimiter(Number(process.env.SCAN_RATE_LIMIT_PER_10_MIN) || 20);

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

export default async function handler(request: Request): Promise<Response> {
  const origin = request.headers.get('origin') ?? '';
  const allowedOrigins = getAllowedOrigins();
  const originAllowed =
    allowedOrigins.length === 0 || !origin || allowedOrigins.includes(normalizeOrigin(origin));

  const corsHeaders: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
  if (origin) {
    corsHeaders['Access-Control-Allow-Origin'] = origin;
    corsHeaders['Vary'] = 'Origin';
  }

  const json = (data: unknown, status = 200): Response =>
    new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });

  if (!originAllowed) {
    return json({ error: `Origin not allowed (${origin})` }, 403);
  }
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  try {
    const forwarded = request.headers.get('x-forwarded-for') ?? '';
    const ip = forwarded.split(',')[0]?.trim() || 'unknown';
    const rate = rateLimiter.check(ip);
    if (!rate.allowed) {
      return new Response(
        JSON.stringify({ error: 'Too many scan requests. Please try again later.' }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(rate.retryAfterSec),
            ...corsHeaders,
          },
        }
      );
    }

    const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
    if (!apiKey) {
      return json({ error: 'DEEPSEEK_API_KEY not configured' }, 503);
    }

    let body: ScanBody;
    try {
      body = (await request.json()) as ScanBody;
    } catch {
      return json({ error: 'Invalid JSON body' }, 400);
    }

    const mimeType = body?.mimeType ?? '';
    const imageBase64 = body?.imageBase64 ?? '';
    if (!ALLOWED_MIMES.has(mimeType)) {
      return json({ error: 'Only image/jpeg and image/png are supported' }, 400);
    }
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return json({ error: 'Missing imageBase64 payload' }, 400);
    }
    const approxBytes = Math.ceil((imageBase64.length * 3) / 4);
    if (approxBytes > MAX_BYTES) {
      return json({ error: 'Image exceeds 4 MB limit' }, 413);
    }

    const model = process.env.DEEPSEEK_MODEL?.trim() || DEFAULT_DEEPSEEK_MODEL;
    const timeoutMs = Number(process.env.DEEPSEEK_REQUEST_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;

    const result = await callDeepSeekReceiptApi({
      apiKey,
      model,
      mimeType: mimeType as 'image/jpeg' | 'image/png',
      base64Data: imageBase64,
      timeoutMs,
    });

    if (result.ok) {
      return json({ ok: true, receipt: result.data });
    }

    let reason: string;
    if (result.invalidKey) {
      reason = 'invalid API key';
    } else if (result.invalidJson) {
      reason = 'AI returned invalid JSON';
    } else {
      const tail = result.detail ? ` — ${result.detail.replace(/\s+/g, ' ').trim()}` : '';
      reason = `upstream HTTP ${result.status}${tail}`;
    }
    return json({ error: `DeepSeek scan failed: ${reason}` }, 502);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return json({ error: `Internal error: ${message}` }, 500);
  }
}
