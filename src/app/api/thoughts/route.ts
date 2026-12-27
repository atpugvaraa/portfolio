import { query } from '@/lib/db';
import { Refusal, readBody, requireOwner, route, text, uuid } from '@/lib/http';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const thoughts = await query(
    `select t.id, t.body, t.kind, t.from_id, t.created_at, coalesce(json_agg(json_build_object(
        'id', c.id, 'name', c.name, 'body', c.body, 'reply', c.reply, 'created_at', c.created_at) order by c.created_at)
        filter (where c.id is not null), '[]') as comments
     from portfolio.thoughts t left join portfolio.comments c on c.thought_id = t.id and c.status = 'shown'
     group by t.id order by t.created_at desc limit 200`);
  return Response.json({ thoughts }, { headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=60' } });
});

export const POST = route(async (request) => {
  requireOwner(request);
  const body = await readBody(request), kind = body.kind ?? 'thought', from = text(body, 'from', 36, true);
  if (kind !== 'idea' && kind !== 'thought' && kind !== 'deep') throw new Refusal(400, '“kind” must be idea, thought or deep.');
  if (from && !(await query('select 1 from portfolio.thoughts where id = $1', [uuid(from)])).length) throw new Refusal(404, 'The thought in “from” is gone.');
  const [thought] = await query('insert into portfolio.thoughts (body, kind, from_id) values ($1, $2, $3) returning id, body, kind, from_id, created_at',
    [text(body, 'body', 2000), kind, from]);
  return Response.json({ thought }, { status: 201 });
});
