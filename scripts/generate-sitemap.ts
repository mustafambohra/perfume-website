import fs from 'fs';
import path from 'path';
import { PRODUCTS } from '../src/constants';
import { toSlug } from '../src/lib/slug';
import { fetchAllProductsFromFirestore } from '../src/lib/firestoreRest';

const BASE_URL = 'https://www.almubarakaperfumes.com';

const staticRoutes = [
  { url: '/', changefreq: 'daily', priority: 1.0 },
  { url: '/home', changefreq: 'daily', priority: 0.9 },
  { url: '/collections', changefreq: 'daily', priority: 0.9 },
  { url: '/collections/perfumery', changefreq: 'weekly', priority: 0.8 },
  { url: '/collections/male', changefreq: 'weekly', priority: 0.8 },
  { url: '/collections/female', changefreq: 'weekly', priority: 0.8 },
  { url: '/collections/unisex', changefreq: 'weekly', priority: 0.8 },
  { url: '/best-sellers', changefreq: 'weekly', priority: 0.8 },
  { url: '/gift-sets', changefreq: 'weekly', priority: 0.7 },
  { url: '/customize', changefreq: 'monthly', priority: 0.7 },
  { url: '/about', changefreq: 'monthly', priority: 0.6 },
  { url: '/shipping', changefreq: 'monthly', priority: 0.5 },
  { url: '/returns', changefreq: 'monthly', priority: 0.5 },
  { url: '/faq', changefreq: 'monthly', priority: 0.5 },
  { url: '/contact', changefreq: 'monthly', priority: 0.5 },
  { url: '/tracking', changefreq: 'monthly', priority: 0.4 },
];

async function generateSitemap() {
  const currentDate = new Date().toISOString().split('T')[0];

  // Try fetching products from Firestore first, fallback to static PRODUCTS
  let products = await fetchAllProductsFromFirestore().catch(() => []);
  if (!products || products.length === 0) {
    console.log('No cloud products fetched during build; using static constants as baseline...');
    products = PRODUCTS;
  } else {
    // Merge constants if any missing
    const cloudNames = new Set(products.map(p => (p.name || '').toLowerCase()));
    for (const p of PRODUCTS) {
      if (!cloudNames.has((p.name || '').toLowerCase())) {
        products.push(p);
      }
    }
  }

  const productUrls = products.map(p => {
    const slug = toSlug(p.name || '');
    return {
      url: `/product/${slug ? (slug.startsWith('mb-') ? slug : `mb-${slug}`) : p.id}`,
      changefreq: 'weekly',
      priority: 0.8,
      lastmod: currentDate
    };
  });

  const allUrls = [
    ...staticRoutes.map(r => ({ ...r, lastmod: currentDate })),
    ...productUrls
  ];

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    entry => `  <url>
    <loc>${BASE_URL}${entry.url}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority.toFixed(1)}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  const robotsTxt = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /checkout
Disallow: /cart

Sitemap: ${BASE_URL}/sitemap.xml
`;

  // Write to public/ directory
  const publicDir = path.resolve(process.cwd(), 'public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf-8');
  fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsTxt, 'utf-8');

  // Also ensure dist/ has it if dist exists
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
    fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf-8');
  }

  console.log(`Successfully generated sitemap.xml with ${allUrls.length} URLs and robots.txt!`);
}

generateSitemap();
