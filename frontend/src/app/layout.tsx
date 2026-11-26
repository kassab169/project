import type { Metadata } from 'next';
import { Cairo, JetBrains_Mono } from 'next/font/google';
import { CobraProvider } from '@/context/CobraContext';
import { AppShell } from '@/components/AppShell';
import './globals.css';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-cairo',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Cobra MikroTik Manager | إدارة ميكروتك الكافيهات والنوادي',
  description:
    'منصة احترافية لإدارة راوترات ميكروتك وكروت الإنترنت والكافيهات والنوادي لشركة كوبرا للشبكات',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${jetbrainsMono.variable} dark`}
      suppressHydrationWarning
    >
      <body className="antialiased bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
        <CobraProvider>
          <AppShell>{children}</AppShell>
        </CobraProvider>
      </body>
    </html>
  );
}
