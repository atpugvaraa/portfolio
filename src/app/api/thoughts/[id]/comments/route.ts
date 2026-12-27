import { after } from 'next/server';
import { query } from '@/lib/db';
import { Refusal, readBody, route, senderTag, text, uuid } from '@/lib/http';
import { notify } from '@/lib/notify';

// Anyone can write here, with or without a name. Nothing shows until you approve it.
export const POST = route(async (request, { params }: { params: Promise<{ id: string }> }) => {
  const id = uuid((await params).id), body = await readBody(request);
  const answer = Response.json({ ok: true, message: 'Sent. It shows up here once I’ve read it.' }, { status: 201 });
  if (body.website) return answer; // a field people never see, so only bots fill it in
  const words = text(body, 'body', 1000), name = text(body, 'name', 40, true), sender = senderTag(request);
  const [recent] = await query(
    `select count(*)::int as everyone, (count(*) filter (where sender = $1))::int as mine from portfolio.comments where created_at > now() - interval '10 minutes'`, [sender]);
  if (recent.mine >= 5 || recent.everyone >= 100) throw new Refusal(429, 'That is a lot at once. Try again in ten minutes.');
  const saved = await query(
    'insert into portfolio.comments (thought_id, name, body, sender) select id, $2, $3, $4 from portfolio.thoughts where id = $1 returning id', [id, name, words, sender]);
  if (!saved.length) throw new Refusal(404, 'That thought is gone.');
  after(() => notify('Someone commented on one of your thoughts.'));
  return answer;
});
