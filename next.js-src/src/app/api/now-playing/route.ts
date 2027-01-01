import { query } from '@/lib/db';
import { Refusal, readBody, requireOwner, requireToken, route, text } from '@/lib/http';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const [song] = await query('select title, artist, album, artwork_url, playing and ends_at > now() as playing, updated_at from portfolio.now_playing');
  return Response.json({ song: song ?? null }, { headers: { 'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=20' } });
});

export const PUT = route(async (request) => {
  requireOwner(request);
  return save(await readBody(request));
});

// What cisum's Share Now Playing sends: the same, with an event in place of “playing”.
export const POST = route(async (request) => {
  requireToken(request, 'SONG_TOKEN');
  const body = await readBody(request);
  if (body.event === 'stopped') return clear();
  if (body.event !== 'playing' && body.event !== 'paused') throw new Refusal(400, '“event” must be playing, paused or stopped.');
  return save({ ...body, playing: body.event === 'playing' });
});

async function save(body: Record<string, unknown>) {
  const artwork = text(body, 'artworkURL', 1000, true);
  if (artwork && !URL.parse(artwork)?.protocol.startsWith('https:')) throw new Refusal(400, '“artworkURL” must be an https link.');
  if (typeof body.playing !== 'boolean') throw new Refusal(400, '“playing” must be true or false.');
  const seconds = (key: string) => (typeof body[key] === 'number' && Number.isFinite(body[key]) ? Math.max(0, body[key] as number) : null);
  const duration = seconds('duration');
  // If cisum gets closed without saying so, the song still stops showing as live once it would have ended.
  const left = duration === null ? 600 : Math.min(Math.max(0, duration - (seconds('position') ?? 0)) + 20, 6 * 3600);
  await query(
    `insert into portfolio.now_playing (id, title, artist, album, artwork_url, playing, ends_at) values (1, $1, $2, $3, $4, $5, now() + $6::float8 * interval '1 second')
     on conflict (id) do update set title = excluded.title, artist = excluded.artist, album = excluded.album,
       artwork_url = excluded.artwork_url, playing = excluded.playing, ends_at = excluded.ends_at, updated_at = now()`,
    [text(body, 'title', 300), text(body, 'artist', 300), text(body, 'album', 300, true), artwork, body.playing, left]);
  return Response.json({ ok: true });
}

async function clear() {
  await query('delete from portfolio.now_playing');
  return Response.json({ ok: true });
}

export const DELETE = route(async (request) => {
  requireOwner(request);
  return clear();
});
