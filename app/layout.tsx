import type { Metadata } from 'next';
import '../src/index.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'AL Mubaraka Perfumes, Oud, Molecules, Gifts | Al Mubaraka UAE',
  description:
    'Maison Al Mubaraka is a luxury heritage perfumery based in Dubai, specializing in luxury perfume oils, innovative molecules, and pure Dehn Al Oud.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
