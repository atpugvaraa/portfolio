import type { NextConfig } from 'next';

export default { devIndicators: false, serverExternalPackages: ['@electric-sql/pglite'], turbopack: { root: import.meta.dirname } } satisfies NextConfig;
