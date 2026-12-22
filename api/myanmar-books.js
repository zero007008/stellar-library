const BASE = 'https://setlive.myanmarnode.com/api/v1';

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const key = process.env.SETLIVE_API_KEY;
  if (!key) {
    return res.status(503).json({
      error: 'SetLive API key is not configured. Add SETLIVE_API_KEY in Vercel Project Settings → Environment Variables. Myanmar eBooks requires a Plus, Pro or Business plan.'
    });
  }

  const action = String(req.query.action || 'books');
  const allowed = new Set(['categories', 'books', 'book', 'page']);
  if (!allowed.has(action)) return res.status(400).json({ error: 'Unsupported catalogue action.' });

  const params = new URLSearchParams();
  let path = '/ebooks';
  if (action === 'categories') path += '/categories';
  if (action === 'books') {
    const q = String(req.query.q || '').trim().slice(0, 100);
    if (q) params.set('q', q);
    const perPage = Math.min(50, Math.max(1, Number.parseInt(req.query.per_page || '20', 10) || 20));
    const page = Math.min(100, Math.max(1, Number.parseInt(req.query.page || '1', 10) || 1));
    params.set('per_page', String(perPage));
    params.set('page', String(page));
    params.set('sort', 'popular');
  }
  if (action === 'book' || action === 'page') {
    const id = String(req.query.id || '');
    if (!/^\d{1,10}$/.test(id)) return res.status(400).json({ error: 'A valid book id is required.' });
    path += '/' + id;
    if (action === 'page') {
      const number = String(req.query.number || '');
      if (!/^\d{1,6}$/.test(number)) return res.status(400).json({ error: 'A valid page number is required.' });
      path += '/pages/' + number;
    }
  }

  const url = BASE + path + (params.size ? '?' + params.toString() : '');
  try {
    const upstream = await fetch(url, {
      headers: { 'X-API-Key': key, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000)
    });
    const body = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const status = upstream.status === 401 || upstream.status === 403 ? 502 : upstream.status;
      return res.status(status).json({ error: body.message || body.error || 'Myanmar book provider request failed.' });
    }
    // Cache book pages briefly; the provider recommends keeping fetched pages no longer than 24 hours.
    res.setHeader('Cache-Control', action === 'page' ? 'private, max-age=300' : 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json(body);
  } catch (error) {
    return res.status(502).json({ error: 'Myanmar book provider is temporarily unavailable.' });
  }
}
