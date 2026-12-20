import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: { default: 'Neptune Breaks — live card breaks', template: '%s · Neptune Breaks' },
  description: 'Watch live card breaks, bid in one tap, and get every win in one box.',
};
export const viewport: Viewport = {
  width: 'device-width', initialScale: 1,
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#F7F5FF' }, { media: '(prefers-color-scheme: dark)', color: '#060A18' }],
};

// Sets the saved theme before the first paint, so the page never flashes the wrong one.
const themeScript = `try{var t=localStorage.getItem('nbTheme');document.documentElement.dataset.theme=t==='dark'||t==='light'?t:'light'}catch(e){document.documentElement.dataset.theme='light'}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
