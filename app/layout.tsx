import type { Metadata, Viewport } from 'next';
import './globals.css';

const title = 'Em Dash Observer: em dashes in 20 years of Reddit comments';
const description =
  'How often Reddit comments contain an em dash, from 2005 to now, counted across more than 23 billion comments. Interactive charts, subreddit breakdown, and the data.';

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
