import type { Metadata } from 'next';
import { fetchAllProductsServer } from '../../src/lib/firestoreRest';
import { PRODUCTS } from '../../src/constants';
import { toSlug } from '../../src/lib/slug';
import { ClientProductShell } from '../product/[slug]/ClientProductShell';

const SITE_URL = 'https://www.almubarakaperfumes.com';

interface RouteSEO {
  title: string;
  description: string;
  heading: string;
  intro: string;
}

const ROUTE_META: Record<string, RouteSEO> = {
  '': {
    title: 'AL Mubaraka Perfumes, Oud, Molecules, Gifts | Al Mubaraka UAE',
    description:
      'Maison Al Mubaraka is a luxury heritage perfumery based in Dubai, specializing in luxury perfume oils, innovative molecules, and pure Dehn Al Oud.',
    heading: 'Maison Al Mubaraka — Luxury Heritage Perfumery Dubai',
    intro:
      'Explore exquisite perfume oils, innovative molecules, and bespoke sprays crafted in Dubai.',
  },
  home: {
    title: 'Home | Maison Al Mubaraka',
    description:
      'Discover Maison Al Mubaraka luxury perfume oils, molecules, and sprays crafted with the finest ingredients in Dubai.',
    heading: 'Maison Al Mubaraka',
    intro:
      'Luxury heritage perfumery based in Dubai, specializing in perfume oils, molecules, and Dehn Al Oud.',
  },
  collections: {
    title: 'Collections | Maison Al Mubaraka',
    description:
      'Browse the complete Maison Al Mubaraka fragrance collection: luxury perfume oils, sprays, and molecular perfumery.',
    heading: 'Fragrance Collections',
    intro: 'Browse our complete collection of luxury perfume oils, sprays, and molecules.',
  },
  'collections/perfumery': {
    title: 'Molecular Perfumery | Maison Al Mubaraka',
    description:
      'Explore innovative molecular perfumery and raw aroma molecules crafted by Maison Al Mubaraka.',
    heading: 'Molecular Perfumery',
    intro: 'Innovative aroma molecules and raw perfumery ingredients.',
  },
  'collections/male': {
    title: 'Men’s Fragrances | Maison Al Mubaraka',
    description:
      'Shop luxury men’s perfume oils and sprays from Maison Al Mubaraka Dubai.',
    heading: 'Men’s Fragrances',
    intro: 'Bold, refined perfume oils and sprays crafted for men.',
  },
  'collections/female': {
    title: 'Women’s Fragrances | Maison Al Mubaraka',
    description:
      'Shop luxury women’s perfume oils and sprays from Maison Al Mubaraka Dubai.',
    heading: 'Women’s Fragrances',
    intro: 'Elegant, timeless perfume oils and sprays crafted for women.',
  },
  'collections/unisex': {
    title: 'Unisex Fragrances | Maison Al Mubaraka',
    description:
      'Shop luxury unisex perfume oils, oud, and sprays from Maison Al Mubaraka Dubai.',
    heading: 'Unisex Fragrances',
    intro: 'Signature unisex perfume oils, oud, and sprays.',
  },
  'best-sellers': {
    title: 'Best Sellers | Maison Al Mubaraka',
    description:
      'Discover Maison Al Mubaraka’s most-loved luxury perfume oils, molecules, and sprays.',
    heading: 'Best Sellers',
    intro: 'Our most-loved fragrances and signature creations.',
  },
  'gift-sets': {
    title: 'Luxury Gift Sets | Maison Al Mubaraka',
    description:
      'Curated luxury perfume gift sets from Maison Al Mubaraka Dubai.',
    heading: 'Luxury Gift Sets',
    intro: 'Curated fragrance gift sets for every occasion.',
  },
  customize: {
    title: 'Customize Your Fragrance | Maison Al Mubaraka',
    description:
      'Create your bespoke fragrance with custom bottle, cap, and concentration at Maison Al Mubaraka.',
    heading: 'Bespoke Fragrance Customization',
    intro: 'Design your own signature bottle, cap, and concentration.',
  },
  about: {
    title: 'About Us | Maison Al Mubaraka',
    description:
      'Learn about Maison Al Mubaraka, a luxury heritage perfumery based in Dubai.',
    heading: 'About Maison Al Mubaraka',
    intro: 'A luxury heritage perfumery rooted in Dubai craftsmanship.',
  },
  shipping: {
    title: 'Shipping Information | Maison Al Mubaraka',
    description:
      'Shipping rates, delivery times, and international shipping details for Maison Al Mubaraka.',
    heading: 'Shipping Information',
    intro: 'Fast, reliable delivery across the UAE and worldwide.',
  },
  returns: {
    title: 'Returns & Refunds | Maison Al Mubaraka',
    description:
      'Read Maison Al Mubaraka’s return and refund policy.',
    heading: 'Returns & Refunds',
    intro: 'Our policy on returns, exchanges, and refunds.',
  },
  faq: {
    title: 'Frequently Asked Questions | Maison Al Mubaraka',
    description:
      'Answers to common questions about Maison Al Mubaraka fragrances, oils, molecules, and orders.',
    heading: 'Frequently Asked Questions',
    intro: 'Find answers about our fragrances, concentrations, and orders.',
  },
  contact: {
    title: 'Contact Us | Maison Al Mubaraka',
    description:
      'Get in touch with Maison Al Mubaraka in Dubai for inquiries and bespoke orders.',
    heading: 'Contact Maison Al Mubaraka',
    intro: 'Reach out to our Dubai boutique and customer care team.',
  },
  tracking: {
    title: 'Track Your Order | Maison Al Mubaraka',
    description: 'Track your Maison Al Mubaraka order status.',
    heading: 'Order Tracking',
    intro: 'Check the status of your Maison Al Mubaraka order.',
  },
};

function getRouteSEO(slug?: string[]): { path: string; seo: RouteSEO } {
  const path = (slug || []).join('/').toLowerCase();
  const seo = ROUTE_META[path] || ROUTE_META[''];
  return { path, seo };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { path, seo } = getRouteSEO(slug);
  const canonicalUrl = path ? `${SITE_URL}/${path}` : SITE_URL;

  return {
    title: seo.title,
    description: seo.description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: canonicalUrl,
      type: 'website',
    },
  };
}

export default async function CatchAllPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const { path, seo } = getRouteSEO(slug);

  const isCatalogRoute =
    path === '' ||
    path === 'home' ||
    path === 'best-sellers' ||
    path.startsWith('collections');

  let catalogLinks: { href: string; name: string }[] = [];
  if (isCatalogRoute) {
    const cloud = await fetchAllProductsServer();
    const pool = cloud.length > 0 ? cloud : PRODUCTS;
    catalogLinks = pool.slice(0, 60).map((p) => {
      const pSlug = toSlug(p.name || '');
      return {
        href: `/product/${pSlug ? (pSlug.startsWith('mb-') ? pSlug : `mb-${pSlug}`) : p.id}`,
        name: `MB ${p.name}`,
      };
    });
  }

  return (
    <ClientProductShell>
      <main className="max-w-5xl mx-auto px-6 py-12">
        <h1 className="text-3xl font-serif mb-4">{seo.heading}</h1>
        <p className="text-base leading-relaxed mb-8">{seo.intro}</p>
        {catalogLinks.length > 0 && (
          <section>
            <h2 className="text-xl font-serif mb-4">Featured Fragrances</h2>
            <ul className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {catalogLinks.map((item) => (
                <li key={item.href}>
                  <a href={item.href}>{item.name}</a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </ClientProductShell>
  );
}
