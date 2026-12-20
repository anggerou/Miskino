import { getSharedKeyPool } from '../server/keyPool';

interface ReqLike {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
}

interface ResLike {
  status: (code: number) => ResLike;
  json: (data: unknown) => void;
}

export default function handler(req: ReqLike, res: ResLike) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const expectedToken = process.env.SCAN_ADMIN_TOKEN?.trim();
  const headerToken = String(req.headers['x-admin-token'] ?? '').trim();
  const bearer = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '').trim();
  const provided = headerToken || bearer;

  if (!expectedToken || provided !== expectedToken) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const pool = getSharedKeyPool();
  return res.status(200).json({
    ok: true,
    totalKeys: pool.size,
    keys: pool.getHealth(),
  });
}
