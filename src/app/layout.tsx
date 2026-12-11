import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Inter_Tight, JetBrains_Mono } from 'next/font/google';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { AppBackdrop, AppHeader } from '@/shared/components';
import { PRODUCT_LABEL, PRODUCT_NAME, SITE_URL } from '@/shared/constants/brand';
import './globals.css';
import styles from './layout.module.css';

const interTight = Inter_Tight({
  variable: '--font-inter-tight',
  subsets: ['latin'],
  // For performance: no `weight` list. Inter Tight is a variable font and Google serves the same
  // file for every weight, so listing 4 weights only added 3 duplicate sets of @font-face rules to
  // the inlined CSS (sent twice: <style> and RSC payload). One variable face covers 400–700.
});

const jetBrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
  weight: ['400', '500'],
});

const DEFAULT_TITLE = `${PRODUCT_NAME} · Rick & Morty episode comparator`;
const DEFAULT_DESCRIPTION =
  'Pick two Rick & Morty characters and compare the episodes only one of them appears in and the ones they share.';
/** Generic branded preview; a page with a complete pair points to its own (`/og?c1&c2`). */
const DEFAULT_IMAGE = { url: '/og', width: 1200, height: 630, alt: PRODUCT_NAME };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  openGraph: { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, images: [DEFAULT_IMAGE] },
  twitter: { card: 'summary_large_image', images: [DEFAULT_IMAGE] },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${interTight.variable} ${jetBrainsMono.variable}`}>
      <body>
        <div className={styles.shell}>
          <AppBackdrop />
          <div className={styles.frame}>
            <AppHeader label={PRODUCT_LABEL} />
            <main className={styles.main}>{children}</main>
          </div>
        </div>
        <SpeedInsights />
      </body>
    </html>
  );
}
