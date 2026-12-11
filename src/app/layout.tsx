import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Inter_Tight, JetBrains_Mono } from 'next/font/google';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { AppBackdrop, AppHeader } from '@/shared/components';
import { PRODUCT_LABEL, PRODUCT_NAME } from '@/shared/constants/brand';
import './globals.css';
import styles from './layout.module.css';

const interTight = Inter_Tight({
  variable: '--font-inter-tight',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const jetBrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
  weight: ['400', '500'],
});

export const metadata: Metadata = {
  title: `${PRODUCT_NAME} · Rick & Morty episode comparator`,
  description:
    'Pick two Rick & Morty characters and compare the episodes only one of them appears in and the ones they share.',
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
