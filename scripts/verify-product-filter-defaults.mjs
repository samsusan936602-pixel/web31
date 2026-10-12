import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const source = fs.readFileSync(new URL('../src/components/product/ProductFilters.tsx', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
});
const exports = {};
vm.runInNewContext(outputText, {
  exports,
  require(name) {
    if (name === './ProductCard') return { default: ({ product }) => React.createElement('article', { 'data-product-id': product.id }) };
    if (name === '@/lib/utils') return { formatPrice: n => `$${n.toFixed(2)}` };
    if (name === '@/lib/product-media') return { hasProductMedia: p => p.images.some(image => image.trim()) };
    return require(name);
  },
});
const catalogue = JSON.parse(fs.readFileSync(new URL('../src/data/products.json', import.meta.url), 'utf8'));
for (const products of [catalogue, [{ ...catalogue[0], id: 'no-photo', images: [], price: 9999.99 }, { ...catalogue[1], id: 'photographed', price: 1 }], []]) {
  const markup = renderToStaticMarkup(React.createElement(exports.default, { products }));
  const ids = [...markup.matchAll(/data-product-id="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(ids.sort(), products.map(p => p.id).sort(), 'Every product must be listed by default, including products awaiting photos and the most expensive item');
  assert.match(markup, new RegExp(`max="${Math.max(...products.map(p => p.price), 0)}"`), 'Price slider must cover the catalogue maximum');
}
console.log('PASS: all catalogue products, missing-photo products and highest-priced products are listed by default.');
