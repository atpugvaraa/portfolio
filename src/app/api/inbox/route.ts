import { query } from '@/lib/db';
import { requireOwner, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

// What your reply app opens on: comments waiting for you first, then the newest.
export const GET = route(async (request) => {
  requireOwner(request);
  const comments = await query(
    `select c.id, c.name, c.body, c.status, c.reply, c.replied_at, c.created_at, t.id as thought_id, t.body as thought
     from portfolio.comments c join portfolio.thoughts t on t.id = c.thought_id
     order by (c.status = 'pending') desc, c.created_at desc limit 200`);
  return Response.json({ comments });
});
