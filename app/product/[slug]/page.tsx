import type { Metadata } from 'next';
import { fetchAllProductsServer, fetchProductByIdServer } from '../../../src/lib/firestoreRest';
import { PRODUCTS } from '../../../src/constants';
import { toSlug } from '../../../src/lib/slug';
import { Product } from '../../../src/types';
import { ClientProductShell } from './ClientProductShell';

const SITE_URL = 'https://www.almubarakaperfumes.com';

async function resolveProduct(slug: string): Promise<Product | null> {
  const idPart = slug.split('-')[0];
  let product = await fetchProductByIdServer(idPart);
  if (product) return product;

  const allCloud = await fetchAllProductsServer();
  const pool = allCloud.length > 0 ? allCloud : PRODUCTS;

  const normalizedSlug = slug.startsWith('mb-') ? slug.slice(3) : slug;
  return (
    pool.find((p) => {
      const pSlug = toSlug(p.name || '');
      const fullSlug = `${p.id}${pSlug ? `-${pSlug}` : ''}`;
      return fullSlug === slug || p.id === slug || pSlug === slug || pSlug === normalizedSlug;
    }) || null
  );
}

function getStartingPrice(product: Product): number {
  if (product.parfum_50ml) return product.parfum_50ml;
  if (product.molecule_50g) return product.molecule_50g;
  if (product.price) return product.price;

  const candidates = [
    product.edp_50ml,
    product.edp_100ml,
    product.parfum_100ml,
    product.oil_3ml,
    product.oil_6ml,
    product.oil_12ml,
    product.molecule_100g,
    product.molecule_250g,
    product.molecule_500g,
    product.molecule_1000g,
  ].filter((p): p is number => typeof p === 'number' && p > 0);
  return candidates.length > 0 ? Math.min(...candidates) : 0;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await resolveProduct(slug);

  if (!product) {
    return {
      title: 'Product Not Found | Maison Al Mubaraka',
      description: 'The requested fragrance could not be found.',
    };
  }

  const title = `MB ${product.name} | Maison Al Mubaraka`;
  const description =
    product.description ||
    `Discover MB ${product.name}, a luxury fragrance by Maison Al Mubaraka.`;
  const canonicalUrl = `${SITE_URL}/product/${slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: 'website',
      images: product.image ? [{ url: product.image, alt: product.name }] : [],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await resolveProduct(slug);

  if (!product) {
    return (
      <ClientProductShell>
        <main className="max-w-4xl mx-auto px-6 py-12">
          <h1 className="text-3xl font-serif mb-3">Maison Al Mubaraka</h1>
          <p className="text-base leading-relaxed">Loading fragrance details...</p>
        </main>
      </ClientProductShell>
    );
  }

  const price = getStartingPrice(product);
  const canonicalUrl = `${SITE_URL}/product/${slug}`;

  const productSchema = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: `MB ${product.name}`,
    image: product.image,
    description: product.description,
    brand: {
      '@type': 'Brand',
      name: 'Maison Al Mubaraka',
    },
    category: product.category,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'AED',
      price,
      availability: 'https://schema.org/InStock',
      url: canonicalUrl,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <ClientProductShell>
        <main className="max-w-4xl mx-auto px-6 py-12">
          <nav className="mb-6 text-sm">
            <a href="/collections">Collections</a> / <span>{product.category}</span>
          </nav>
          <article>
            {product.image && (
              <img
                src={product.image}
                alt={`MB ${product.name}`}
                className="w-full max-w-md object-cover mb-6"
              />
            )}
            <h1 className="text-3xl font-serif mb-3">MB {product.name}</h1>
            {price > 0 && (
              <p className="text-lg font-medium mb-4">AED {price}</p>
            )}
            <p className="text-base leading-relaxed mb-6">{product.description}</p>
          </article>
        </main>
      </ClientProductShell>
    </>
  );
}
