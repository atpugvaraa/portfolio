import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/anybody/wdth.css';
import './style.css';

export const metadata: Metadata = {
  title: 'Aarav Gupta',
  description: 'Aarav Gupta builds for Apple platforms, and learns how they break.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#e6f1ea' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
