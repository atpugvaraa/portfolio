import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/anybody/wdth.css';
import './style.css';

export const metadata: Metadata = {
  title: 'Aarav Gupta',
  description: 'Aarav Gupta builds for Apple platforms, and learns how they break.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#e6f1ea' };

// Before anything is drawn: coming from /brain, start pink so Dive.swift can zoom out of it.
const arrive = `try{if(location.pathname==='/'&&sessionStorage.getItem('brain')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.from='brain';sessionStorage.removeItem('brain')}catch{}`;

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: arrive }} /></head><body>{children}</body></html>;
}
