import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export class Refusal extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

// Turns anything thrown inside a route into a clean JSON answer.
export const route = <A extends any[]>(run: (request: Request, ...rest: A) => Promise<Response>) =>
  async (request: Request, ...rest: A) => {
    try { return await run(request, ...rest); }
    catch (error) {
      if (error instanceof Refusal) return Response.json({ error: error.message }, { status: error.status });
      console.error(error);
      return Response.json({ error: 'Something broke on the server.' }, { status: 500 });
    }
  };

const digest = (s: string) => createHash('sha256').update(s).digest();

// Your apps send `Authorization: Bearer <OWNER_TOKEN>`.
export const requireOwner = (request: Request) => requireToken(request, 'OWNER_TOKEN');

// cisum only gets SONG_TOKEN, which can change the song and nothing else.
export function requireToken(request: Request, name: 'OWNER_TOKEN' | 'SONG_TOKEN') {
  const token = process.env[name], given = request.headers.get('authorization')?.replace(/^Bearer /i, '');
  if (!token || token.length < 24) throw new Refusal(503, `${name} is not set up.`);
  if (!given || !timingSafeEqual(digest(given), digest(token))) throw new Refusal(401, 'That token is not right.');
}

export async function readBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > 8000) throw new Refusal(413, 'That is too long.');
  try {
    const body = JSON.parse(text);
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {}
  throw new Refusal(400, 'Send a JSON object.');
}

export function text(body: Record<string, unknown>, key: string, max: number, optional: true): string | null;
export function text(body: Record<string, unknown>, key: string, max: number): string;
export function text(body: Record<string, unknown>, key: string, max: number, optional = false) {
  const value = body[key];
  if (optional && (value === undefined || value === null || value === '')) return null;
  if (typeof value !== 'string' || !value.trim()) throw new Refusal(400, `“${key}” is missing.`);
  if (value.trim().length > max) throw new Refusal(400, `“${key}” can be at most ${max} characters.`);
  return value.trim();
}

export function uuid(value: string) {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) throw new Refusal(404, 'Not found.');
  return value;
}

// Slows spammers down without keeping an address: a scrambled tag that changes every day.
export function senderTag(request: Request) {
  const ip = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  return createHmac('sha256', process.env.OWNER_TOKEN ?? '').update(`${new Date().toISOString().slice(0, 10)} ${ip}`).digest('hex').slice(0, 32);
}
