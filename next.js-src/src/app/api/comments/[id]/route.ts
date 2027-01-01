import { query } from '@/lib/db';
import { Refusal, readBody, requireOwner, route, text, uuid } from '@/lib/http';

// Reply, show or hide. Replying to a waiting comment shows it too.
export const PATCH = route(async (request, { params }: { params: Promise<{ id: string }> }) => {
  requireOwner(request);
  const id = uuid((await params).id), body = await readBody(request);
  const reply = text(body, 'reply', 2000, true), status = body.status ?? null;
  if (status !== null && status !== 'shown' && status !== 'hidden') throw new Refusal(400, '“status” must be shown or hidden.');
  if (!reply && !status) throw new Refusal(400, 'Send a “reply”, a “status”, or both.');
  const [comment] = await query(
    `update portfolio.comments set reply = coalesce($2::text, reply), replied_at = case when $2::text is null then replied_at else now() end,
       status = coalesce($3::text, case when status = 'pending' then 'shown' else status end)
     where id = $1 returning id, name, body, status, reply, replied_at`, [id, reply, status]);
  if (!comment) throw new Refusal(404, 'Not found.');
  return Response.json({ comment });
});

export const DELETE = route(async (request, { params }: { params: Promise<{ id: string }> }) => {
  requireOwner(request);
  const gone = await query('delete from portfolio.comments where id = $1 returning id', [uuid((await params).id)]);
  if (!gone.length) throw new Refusal(404, 'Not found.');
  return Response.json({ ok: true });
});
