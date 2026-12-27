import { query } from '@/lib/db';
import { Refusal, requireOwner, route, uuid } from '@/lib/http';

export const DELETE = route(async (request, { params }: { params: Promise<{ id: string }> }) => {
  requireOwner(request);
  const gone = await query('delete from portfolio.thoughts where id = $1 returning id', [uuid((await params).id)]);
  if (!gone.length) throw new Refusal(404, 'Not found.');
  return Response.json({ ok: true });
});
