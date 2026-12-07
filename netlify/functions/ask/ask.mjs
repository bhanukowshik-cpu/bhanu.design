/* POST /api/ask — "Ask the build log" on the homepage.
 *
 * Retrieval-augmented answers about how Verified Call was built with agents:
 *   1. BM25 over the curated corpus (corpus.mjs) picks the top passages.
 *   2. They go to Claude as document blocks with citations on, so every
 *      claim in the answer points back to the passage (and file) it came from.
 *   3. The SSE stream is passed straight through, preceded by one
 *      `event: sources` line that maps document_index -> source label.
 *
 * Unlike /api/chat, the browser sends only a question: the model, system
 * prompt, documents and limits are fixed here, so this endpoint can't be
 * used as a general-purpose proxy for the key.
 */
import { CORPUS } from './corpus.mjs';

const MODEL = 'claude-opus-5-5';
const TOP_K = 5;
const MAX_Q = 300;

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'Content-Type',
};
const json = (obj, status) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', ...CORS } });

/* ---------- retrieval: BM25 over passage text + source label ---------- */
const STOP = new Set('a an and are as at be but by can did do does for from has have how i if in into is it its of on or so that the their them then there these they this to was were what when where which who why will with you your he his did'.split(' '));
const tok = (s) => (s.toLowerCase().normalize('NFKD').match(/[a-z0-9]+/g) || []).filter((w) => !STOP.has(w) && w.length > 1);
/* crude stem so "agents"/"agent", "verified"/"verify" meet */
const stem = (w) => w.replace(/(ings?|ers?|ed|es|s)$/, '').slice(0, 7);
const DOCS = CORPUS.map((c) => tok(c.text + ' ' + c.src + ' ' + c.id).map(stem));
const AVGDL = DOCS.reduce((n, d) => n + d.length, 0) / DOCS.length;
const DF = new Map();
DOCS.forEach((d) => new Set(d).forEach((w) => DF.set(w, (DF.get(w) || 0) + 1)));

/* A few words visitors use that the log says differently. */
const SYN = {
  fail: 'miss drop kill not', wrong: 'miss fail not', mistake: 'miss fail', drop: 'kill',
  agent: 'sub session builder', many: 'sessions sub commit', overclaim: 'claim copy', claim: 'copy',
  rag: 'memory retrieval', test: 'verifier prereg', rule: 'prereg pinned', check: 'verifier',
  coordinat: 'notice board lock', research: 'hypothesis',
};
export function retrieve(q, k = TOP_K) {
  const base = tok(q).map(stem);
  const qs = [...new Set(base.concat(base.flatMap((w) => (SYN[w] ? tok(SYN[w]).map(stem) : []))))];
  const N = DOCS.length, k1 = 1.4, b = 0.75;
  const scored = DOCS.map((d, i) => {
    let s = 0;
    for (const w of qs) {
      const f = d.filter((x) => x === w).length;
      if (!f) continue;
      const idf = Math.log(1 + (N - DF.get(w) + 0.5) / (DF.get(w) + 0.5));
      s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.length) / AVGDL));
    }
    return { i, s };
  }).sort((a, b2) => b2.s - a.s);
  const hits = scored.filter((x) => x.s > 0).slice(0, k).map((x) => CORPUS[x.i]);
  /* Always give the model the one-paragraph overview so it can orient. */
  if (!hits.some((c) => c.id === 'what')) hits.push(CORPUS.find((c) => c.id === 'what'));
  return hits;
}

const SYSTEM = `You answer questions on Bhanu Kowshik's portfolio about how he built Verified Call with AI coding agents.
Answer only from the documents provided. If they don't cover the question, say so in one sentence and suggest a question they do cover.
Write 2 to 4 short sentences in plain language, in the third person ("Bhanu", "the agents"). Use the exact numbers from the documents and don't round or combine them.
Never claim the product detects deepfakes or face swaps, or proves someone is human. Don't speculate beyond the documents.`;

export function buildRequest(question, hits) {
  return {
    model: MODEL,
    max_tokens: 2048,
    stream: true,
    output_config: { effort: 'low' },
    fallbacks: 'default',
    system: SYSTEM,
    messages: [{
      role: 'user',
      content: [
        ...hits.map((c) => ({
          type: 'document',
          source: { type: 'content', content: [{ type: 'text', text: c.text }] },
          title: c.src,
          context: c.date,
          citations: { enabled: true },
        })),
        { type: 'text', text: question },
      ],
    }],
  };
}

export default async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let q;
  try { q = String((await req.json()).q || '').trim(); } catch { return json({ error: 'Malformed request body' }, 400); }
  if (!q) return json({ error: 'Ask a question.' }, 400);
  if (q.length > MAX_Q) return json({ error: 'Keep the question under 300 characters.' }, 400);

  /* Same key and the same reason for its order as /api/chat (see chat.mjs). */
  const key = process.env.Anthropic_Bhanu_Chat || process.env.ANTHROPIC_API_KEY;
  if (!key) return json({ error: 'The build log is offline right now.' }, 500);

  const hits = retrieve(q);
  const upstreamUrl = process.env.ASK_UPSTREAM || 'https://api.anthropic.com/v1/messages';
  let upstream;
  try {
    upstream = await fetch(upstreamUrl, {
      method: 'POST',
      headers: {
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'server-side-fallback-2026-07-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify(buildRequest(q, hits)),
    });
  } catch (e) {
    return json({ error: 'The build log is unreachable: ' + e.message }, 502);
  }
  if (!upstream.ok) {
    /* Log the real reason for the owner; never show a visitor billing or key errors. */
    console.error('ask upstream', upstream.status, (await upstream.text()).slice(0, 300));
    return json({ error: 'The build log is offline right now. Try again in a minute.' }, 503);
  }

  /* One sources event first, then Anthropic's SSE unchanged. */
  const enc = new TextEncoder();
  const head = enc.encode('event: sources\ndata: ' + JSON.stringify(hits.map((c) => ({ src: c.src, date: c.date }))) + '\n\n');
  const body = new ReadableStream({
    async start(ctrl) {
      ctrl.enqueue(head);
      const r = upstream.body.getReader();
      for (;;) { const { done, value } = await r.read(); if (done) break; ctrl.enqueue(value); }
      ctrl.close();
    },
  });
  return new Response(body, {
    status: 200,
    headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive', ...CORS },
  });
};

export const config = { path: '/api/ask' };
