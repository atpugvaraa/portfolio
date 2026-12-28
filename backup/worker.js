// The backup has no database and no keys. The song, the thoughts and new comments come from the real site.
const home = 'https://aaravgupta.xyz';
const allowed = { GET: /^\/api\/(now-playing|thoughts)$/, POST: /^\/api\/thoughts\/[0-9a-f-]{36}\/comments$/i };

export default {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (!allowed[request.method]?.test(pathname)) return Response.json({ error: 'Not found.' }, { status: 404 });
    try {
      return await fetch(home + pathname, {
        method: request.method, headers: { 'Content-Type': 'application/json' },
        body: request.method === 'POST' ? await request.text() : undefined, signal: AbortSignal.timeout(10_000),
      });
    } catch { return Response.json({ error: 'The main site is not answering right now.' }, { status: 502 }); }
  },
};
