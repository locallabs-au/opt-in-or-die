import { getStore } from '@netlify/blobs';

const store = getStore('opt-in-or-die-leaderboard');
const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };

async function readAllScores() {
  const { blobs } = await store.list({ prefix: 'scores/' });
  const rows = await Promise.all(blobs.map(async ({ key }) => {
    try { return { key, entry: await store.get(key, { type: 'json' }) }; }
    catch { return null; }
  }));
  return rows.filter(Boolean).sort((a, b) => b.entry.score - a.entry.score || b.entry.seconds - a.entry.seconds);
}

async function readScores() {
  return (await readAllScores()).slice(0, 10).map(({ entry }) => entry);
}

export default async (request) => {
  if (request.method === 'GET') {
    return Response.json({ entries: await readScores() }, { headers });
  }
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers: { ...headers, allow: 'GET, POST' } });
  }

  let body;
  try {
    const raw = await request.text();
    if (raw.length > 2048) throw new Error('too large');
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: 'Invalid score submission' }, { status: 400, headers });
  }

  const name = typeof body.name === 'string' ? body.name.trim().replace(/[^\p{L}\p{N} _.-]/gu, '').slice(0, 20) : '';
  const score = Number(body.score), seconds = Number(body.seconds), items = Number(body.items), finds = Number(body.finds);
  if (!name || !Number.isInteger(score) || score < 0 || score > 200000 || !Number.isInteger(seconds) || seconds < 0 || seconds > 14400 || !Number.isInteger(items) || items < 0 || items > 20 || !Number.isInteger(finds) || finds < 0 || finds > 100) {
    return Response.json({ error: 'Score is outside the accepted range' }, { status: 400, headers });
  }

  const entry = { name, score, seconds, items, finds, won: body.won === true, date: new Date().toISOString() };
  await store.setJSON(`scores/${Date.now()}-${crypto.randomUUID()}`, entry);
  const all = await readAllScores();
  await Promise.all(all.slice(200).map(({ key }) => store.delete(key)));
  return Response.json({ entries: await readScores() }, { status: 201, headers });
};
