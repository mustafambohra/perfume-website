import fs from 'fs';
import path from 'path';
import { Product } from '../types';
import { toSlug } from './slug';

const BASE_URL = 'https://almubaraka.com';
const DEFAULT_TITLE = 'AL Mubaraka Perfumes, Oud, Molecules, Gifts | Al Mubaraka UAE';
const DEFAULT_DESC = 'Discover the essence of heritage with Maison Al Mubaraka. Exquisite perfume oils, molecules, and sprays crafted with the finest ingredients in Dubai.';
const DEFAULT_IMAGE = 'https://ik.imagekit.io/fy8fm0juh/magnific_a-closeup-studio-shot-fea_2962563721.png';

export function getPriceEstimate(product: Product): number {
  if (product.parfum_50ml) return product.parfum_50ml;
  if (product.edp_50ml) return product.edp_50ml;
  if (product.molecule_50g) return product.molecule_50g;
  if (product.oil_6ml) return product.oil_6ml;
  if (product.price) return product.price;
  return 0;
}

export function generateProductHtml(baseHtml: string, product: Product, reqUrl: string): string {
  const brandName = 'Maison Al Mubaraka';
  const productName = product.name ? `MB ${product.name}` : 'Maison Al Mubaraka Perfume';
  const title = `${productName} | ${brandName} Dubai`;
  const description = (product.description || `${productName} by Maison Al Mubaraka. Luxury fragrance handcrafted in Dubai.`)
    .replace(/"/g, '&quot;');
  const imageUrl = product.image || DEFAULT_IMAGE;
  const rawSlug = toSlug(product.name);
  const mbSlug = rawSlug ? (rawSlug.startsWith('mb-') ? rawSlug : `mb-${rawSlug}`) : product.id;
  const canonicalUrl = `${BASE_URL}/product/${mbSlug}`;
  const price = getPriceEstimate(product);

  const productSchema = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    'name': productName,
    'image': imageUrl,
    'description': product.description || description,
    'brand': {
      '@type': 'Brand',
      'name': brandName
    },
    'category': product.category || 'Fragrance',
    'offers': {
      '@type': 'Offer',
      'priceCurrency': 'AED',
      'price': price,
      'availability': 'https://schema.org/InStock',
      'url': canonicalUrl
    }
  };

  const metaTags = `
    <title>${title}</title>
    <meta name="description" content="${description}">
    <link rel="canonical" href="${canonicalUrl}">
    
    <!-- Open Graph / Social Media -->
    <meta property="og:type" content="product">
    <meta property="og:site_name" content="${brandName}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:image" content="${imageUrl}">
    <meta property="og:url" content="${canonicalUrl}">
    
    <!-- Twitter -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">
    <meta name="twitter:image" content="${imageUrl}">
    
    <!-- Structured Data JSON-LD for Google -->
    <script type="application/ld+json">
${JSON.stringify(productSchema, null, 2)}
    </script>
  `;

  // Inject into base HTML, replacing the generic <title>
  let html = baseHtml;
  if (html.includes('<title>')) {
    html = html.replace(/<title>[\s\S]*?<\/title>/i, metaTags);
  } else {
    html = html.replace('</head>', `${metaTags}\n</head>`);
  }

  // Pre-render human/bot readable body content inside <div id="root">
  // so search engines and text-only crawlers see full details even without JS execution!
  const noscriptSnippet = `
    <noscript>
      <div style="font-family: serif; max-width: 800px; margin: 40px auto; padding: 20px; line-height: 1.6;">
        <h1>${productName}</h1>
        <p style="font-size: 1.2em; color: #555;">${product.category || 'Luxury Fragrance'}</p>
        <img src="${imageUrl}" alt="${productName}" style="max-width: 400px; height: auto; margin: 20px 0; display: block;" />
        <p>${product.description || ''}</p>
        <p><strong>Starting Price:</strong> AED ${price}</p>
        <p><strong>Brand:</strong> ${brandName} (Dubai, UAE)</p>
        ${product.inspiredBy ? `<p><strong>Inspired by:</strong> ${product.inspiredBy}</p>` : ''}
      </div>
    </noscript>
  `;

  html = html.replace('</body>', `${noscriptSnippet}\n</body>`);

  return html;
}
