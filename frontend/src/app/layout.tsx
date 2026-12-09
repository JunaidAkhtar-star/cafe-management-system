import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CommandDock } from '@/components/layout/CommandDock';
import { NavigationProgress } from '@/components/layout/NavigationProgress';

export const metadata: Metadata = {
  title: 'Mootku Cafe & Resto | Food For Every Mood — Bhubaneswar',
  description:
    'Welcome to Mootku Cafe & Resto in Niladri Vihar, Bhubaneswar — cozy panda-themed dining, artisanal coffee, Chinese, North Indian & Continental favorites, QR table ordering, and instant reservations.',
  icons: {
    icon: '/images/mootku-logo.png',
    apple: '/images/mootku-logo.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        <NavigationProgress />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <CommandDock />
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}
