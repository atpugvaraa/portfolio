// Turns the site into plain files for atpugvaraa.pages.dev, in case Vercel ever goes down.
// It builds a throwaway copy, because a static build can't contain the API routes.
import { $ } from 'bun';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const copy = await mkdtemp(join(tmpdir(), 'portfolio-backup-')), out = '.backup';
try {
  await $`cp -Rc src public node_modules package.json tsconfig.json ${copy}`;
  await rm(join(copy, 'src/app/api'), { recursive: true });
  await Bun.write(join(copy, 'next.config.ts'), `export default { output: 'export', turbopack: { root: import.meta.dirname } };\n`);
  await $`bun x next build`.cwd(copy);
  await rm(out, { recursive: true, force: true });
  await $`cp -R ${join(copy, 'out')} ${out}`;
} finally { await rm(copy, { recursive: true, force: true }); }

await $`cp cloudflare/worker.js ${out}/_worker.js`;
await Bun.write(`${out}/_routes.json`, JSON.stringify({ version: 1, include: ['/api/*'], exclude: [] }));
// Search engines should only list the real address.
await Bun.write(`${out}/_headers`, '/*\n  X-Robots-Tag: noindex\n');
