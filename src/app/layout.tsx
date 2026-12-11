import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { Inter_Tight, JetBrains_Mono } from 'next/font/google';
import { FavoritesPanel } from '@/features/favorites';
import { AppSidebar } from '@/shared/components';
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

const PRODUCT_NAME = 'Multiverse Match';

export const metadata: Metadata = {
  title: `${PRODUCT_NAME} · Rick & Morty episode comparator`,
  description:
    'Pick two Rick & Morty characters and compare the episodes only one of them appears in and the ones they share.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${interTight.variable} ${jetBrainsMono.variable}`}>
      <body>
        <div className={styles.frame}>
          <AppSidebar productName={PRODUCT_NAME}>
            {/* Reads the URL (useSearchParams) and localStorage: client-only, behind a boundary. */}
            <Suspense fallback={null}>
              <FavoritesPanel />
            </Suspense>
          </AppSidebar>
          <main className={styles.main}>{children}</main>
        </div>
      </body>
    </html>
  );
}
