import type { Metadata, Viewport } from 'next';
import './globals.css';

const title = 'Em Dash Observer: Reddit\u2019s em dash boom peaked in 2025';
const description =
  'Em dashes counted in 23.6 billion Reddit comments, 2005 to 2026. The rate rose 2.6 times after ChatGPT, peaked in spring 2025, and the growth since is AutoModerator and game scorecards.';

export const metadata: Metadata = {
  metadataBase: new URL('https://intervolz.com'),
  title,
  description,
  alternates: { canonical: '/emdash-observer/' },
  openGraph: { title, description, url: '/emdash-observer/', type: 'article', images: ['/emdash-observer/og.png'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/emdash-observer/og.png'] },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
