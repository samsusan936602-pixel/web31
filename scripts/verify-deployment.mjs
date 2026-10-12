import assert from 'node:assert/strict';
import fs from 'node:fs';

const origin = 'https://zorvantrading.com';
const products = JSON.parse(fs.readFileSync(new URL('../src/data/products.json', import.meta.url), 'utf8'));
const failures = [];
let index = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (index < products.length) {
    const product = products[index++];
    try {
      const response = await fetch(`${origin}/product/${product.slug}/`, { signal: AbortSignal.timeout(20000) });
      const html = await response.text();
      if (response.status !== 200 || !html.includes('Add to Cart')) failures.push({ slug: product.slug, status: response.status });
    } catch (error) { failures.push({ slug: product.slug, error: error.message }); }
  }
}));
assert.deepEqual(failures, [], 'Every product must be publicly available with an add-to-cart control');
console.log(`PASS: ${products.length}/${products.length} live product URLs return HTTP 200 with add-to-cart controls.`);

for (const agent of ['Googlebot', 'bingbot', 'GPTBot', 'ClaudeBot', 'PerplexityBot']) {
  const response = await fetch(origin, { headers: { 'User-Agent': agent }, signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200, `${agent} should not be challenged`);
  assert.match(await response.text(), /ZORVAN TRADING/);
  console.log(`PASS: ${agent} user-agent request receives storefront HTML (not proof of actual indexing).`);
}
const robots = await (await fetch(origin + '/robots.txt')).text();
assert.match(robots, /Allow: \//);
assert.doesNotMatch(robots, /Disallow:\s*\//);
assert.match(robots, /https:\/\/zorvantrading.com\/sitemap.xml/);
const sitemap = await (await fetch(origin + '/sitemap.xml')).text();
for (const product of products) assert.ok(sitemap.includes(`/product/${product.slug}/`));
assert.equal((await fetch(origin + '/this-page-does-not-exist/')).status, 404);
assert.equal((await fetch(origin + '/.env')).status, 403);
console.log('PASS: robots, full product sitemap, 404 and dotfile protection.');
