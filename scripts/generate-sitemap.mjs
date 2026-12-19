import { writeFile } from 'node:fs/promises';

const SITE_URL = 'https://gmxinduropa.com';
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables.');
}

function slugify(value) {
  return String(value || 'product')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'product';
}

const endpoint = new URL('/rest/v1/products', supabaseUrl);
endpoint.searchParams.set('select', 'id,name,created_at');
endpoint.searchParams.set('active', 'eq.true');
endpoint.searchParams.set('order', 'created_at.desc');

const products = [];

for (let offset = 0; ; offset += 1000) {
  const response = await fetch(endpoint, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      Range: `${offset}-${offset + 999}`,
      'Range-Unit': 'items',
    },
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `Supabase sitemap query failed (${response.status}): ${detail.slice(0, 500)}`
    );
  }

  const batch = await response.json();

  if (!Array.isArray(batch)) {
    throw new Error('Supabase returned an unexpected product response.');
  }

  products.push(...batch);

  if (batch.length < 1000) break;
}

const entries = new Map();

entries.set(
  `${SITE_URL}/`,
  new Date().toISOString().slice(0, 10)
);

for (const product of products) {
  if (!product?.id || !product?.name) continue;

  const id = String(product.id).replace(/[^a-zA-Z0-9-]/g, '');
  const loc = `${SITE_URL}/products/${slugify(product.name)}-${id}`;

  const lastmod = product.created_at
    ? new Date(product.created_at).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  entries.set(loc, lastmod);
}

const xmlEscape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

const urls = [...entries]
  .map(([loc, lastmod]) =>
    `  <url>\n    <loc>${xmlEscape(loc)}</loc>\n    <lastmod>${xmlEscape(lastmod)}</lastmod>\n  </url>`
  )
  .join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

await writeFile(
  new URL('../public/sitemap.xml', import.meta.url),
  xml,
  'utf8'
);

console.log(
  `Generated sitemap with ${entries.size} URLs (${products.length} products returned).`
);
