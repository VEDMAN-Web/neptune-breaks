import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: { default: 'Neptune Breaks — live card breaks', template: '%s · Neptune Breaks' },
  description: 'Watch live card breaks, bid in one tap, and get every win in one box.',
};
export const viewport: Viewport = { themeColor: '#F7F5FF', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
