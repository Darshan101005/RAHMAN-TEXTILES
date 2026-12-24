const fs = require('node:fs');
const assert = require('node:assert/strict');
const { Liquid } = require('../collection-validation/node_modules/liquidjs');
const { JSDOM } = require('jsdom');
const postcss = require('postcss');
const axe = require('axe-core');
const engine = new Liquid({ root: 'snippets', extname: '.liquid' });
engine.registerFilter('json', (value) => JSON.stringify(value));
engine.registerFilter('image_url', (image) => image.src);
engine.registerFilter('image_tag', (url) => `<img src="${url}" width="600" height="600" alt="" loading="lazy">`);
const routes = { root_url: '/', collections_url: '/collections', all_products_collection_url: '/collections/all', search_url: '/search' };
const expected = ['Sarees','Dress Materials','Fabrics','Kurtis','Tops','Chudidhars','Nightwear','Men’s Clothing'];
const css = fs.readFileSync(process.env.RL_COLLECTIONS_SERVED ? '.theme-staging/collection-design-served/rahman-collections.css' : 'assets/rahman-collections.css', 'utf8');
const source = fs.readFileSync(process.env.RL_COLLECTIONS_SERVED ? '.theme-staging/collection-design-served/rahman-collections.js' : 'assets/rahman-collections.js', 'utf8');
const page = (content) => new JSDOM(`<!doctype html><html lang="en"><head><title>Rahman collections</title></head><body class="rt-catalog"><main>${content}</main></body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/collections/all' });
const render = (snippet, data = {}) => engine.renderFile(snippet, data, { globals: { routes, collections: data.collections || [], collection: data.collection } });

(async () => {
  const brand = JSON.parse(await render('rahman-brand', { mode: 'json' }));
  assert.deepEqual(brand.categories, expected, 'Category names come from the canonical brand source');
  assert.equal(brand.phone, '+91 9566418243');
  const row = await render('rahman-category-navigation');
  const dom = page(`<h1>All clothing &amp; fabrics</h1>${row}`);
  const doc = dom.window.document;
  assert.deepEqual([...doc.querySelectorAll('.rt-category-name')].map((node) => node.textContent), expected);
  const links = [...doc.querySelectorAll('.rt-category-link')];
  assert.equal(links.length, 8);
  assert(links.every((link) => link.getAttribute('href').startsWith('/search?type=product&q=')), 'Missing collections have working product-search destinations');
  assert.equal(links[0].getAttribute('href'), '/search?type=product&q=saree');
  assert.equal(doc.querySelectorAll('.rt-category-image svg').length, 8);
  assert(doc.querySelector('[data-category-controls]').hidden, 'Native swipe row works before JS controls are enabled');
  dom.window.HTMLCanvasElement.prototype.getContext = () => null;
  dom.window.eval(axe.source);
  const scan = await dom.window.axe.run(doc, { rules: { 'color-contrast': { enabled: false } } });
  assert.equal(scan.violations.length, 0, JSON.stringify(scan.violations.map((item) => ({ id: item.id, targets: item.nodes.map((node) => node.target) }))));

  const matched = [
    { title: 'Saree', handle: 'silk-saree', url: '/collections/silk-saree', image: {src: 'https://cdn.example.test/saree.jpg'} },
    { title: 'Kurtas', handle: 'kurtas', url: '/collections/kurtas', products: [{featured_image: {src:'https://cdn.example.test/kurta.jpg'}}] },
    { title: "Men's Clothing", handle: 'mens-clothing', url: '/collections/mens-clothing' }
  ];
  const selected = page(await render('rahman-category-navigation', { collections: matched, collection: matched[0] }));
  const selectedLinks = [...selected.window.document.querySelectorAll('.rt-category-link')];
  assert.equal(selectedLinks[0].getAttribute('href'), '/collections/silk-saree');
  assert.equal(selectedLinks[0].getAttribute('aria-current'), 'page');
  assert.equal(selectedLinks[0].querySelector('img').getAttribute('src'), 'https://cdn.example.test/saree.jpg');
  assert.equal(selectedLinks[3].getAttribute('href'), '/collections/kurtas');
  assert.equal(selectedLinks[3].querySelector('img').getAttribute('src'), 'https://cdn.example.test/kurta.jpg');
  assert.equal(selectedLinks[7].getAttribute('href'), '/collections/mens-clothing');
  assert.equal(selected.window.document.querySelectorAll('[aria-current=page]').length, 1);
  selected.window.close();
  const grid = page(`<h1>Collections</h1><ul class="rt-category-grid">${await render('rahman-category-items',{variant:'grid'})}</ul>`);
  assert.equal(grid.window.document.querySelectorAll('.rt-category-cta').length, 8);
  grid.window.close();

  const w = dom.window;
  let reduced = false;
  w.matchMedia = () => ({ get matches() { return reduced; } });
  const observers = [];
  w.ResizeObserver = class { constructor(callback) { this.callback=callback; observers.push(this); } observe() {} disconnect() { this.disconnected=true; } };
  const track = doc.querySelector('[data-category-track]');
  let scrollWidth=900, clientWidth=328;
  Object.defineProperty(track, 'scrollWidth', { get: () => scrollWidth });
  Object.defineProperty(track, 'clientWidth', { get: () => clientWidth });
  track.firstElementChild.getBoundingClientRect = () => ({width:88});
  const moves=[];
  track.scrollBy = (options) => { moves.push(options); track.scrollLeft = Math.max(0,Math.min(scrollWidth-clientWidth,track.scrollLeft+options.left)); track.dispatchEvent(new w.Event('scroll')); };
  track.scrollTo = (options) => { moves.push(options); track.scrollLeft = Math.max(0,Math.min(scrollWidth-clientWidth,options.left)); track.dispatchEvent(new w.Event('scroll')); };
  w.eval(source);
  assert(!doc.querySelector('[data-category-controls]').hidden);
  assert(doc.querySelector('[data-category-prev]').disabled);
  doc.querySelector('[data-category-next]').click();
  assert(track.scrollLeft > 0);
  assert(!doc.querySelector('[data-category-prev]').disabled);
  assert.equal(moves.at(-1).behavior,'smooth');
  track.dispatchEvent(new w.KeyboardEvent('keydown', { key:'End', bubbles:true, cancelable:true }));
  assert(doc.querySelector('[data-category-next]').disabled);
  reduced=true;
  track.dispatchEvent(new w.KeyboardEvent('keydown', { key:'Home', bubbles:true, cancelable:true }));
  assert.equal(track.scrollLeft,0);
  assert.equal(moves.at(-1).behavior,'auto');
  clientWidth=1000;
  observers[0].callback();
  assert(doc.querySelector('[data-category-controls]').hidden, 'Arrows disappear when all categories fit on desktop');
  const component=doc.querySelector('rahman-category-row');
  component.remove();
  assert(observers.every((observer)=>observer.disconnected));
  doc.querySelector('main').append(component);
  assert.equal(observers.length,2);
  w.eval(source);
  assert.equal(observers.length,2,'Repeated script load does not duplicate the custom element');
  dom.window.close();

  postcss.parse(css);
  for (const file of ['sections/main-list-collections.liquid','sections/main-collection-banner.liquid','sections/main-collection-product-grid.liquid']) {
    const current=fs.readFileSync(file,'utf8'), baseline=fs.readFileSync('.theme-staging/collection-design-20261217/'+file,'utf8');
    const schema=(source)=>JSON.parse(source.match(/{% schema %}([\s\S]*?){% endschema %}/)[1]);
    assert.deepEqual(schema(current),schema(baseline),`Saved setting definitions preserved: ${file}`);
  }
  const currentGrid=fs.readFileSync('sections/main-collection-product-grid.liquid','utf8');
  const oldGrid=fs.readFileSync('.theme-staging/collection-design-20261217/sections/main-collection-product-grid.liquid','utf8');
  const productLoop=(source)=>source.match(/{%- for product in collection.products -%}[\s\S]*?{%- endfor -%}/)[0];
  assert.equal(productLoop(currentGrid),productLoop(oldGrid),'Product rendering, prices, availability and quick-add are preserved');
  const facets=(source)=>source.match(/{% render 'facets',[\s\S]*?%}/)[0];
  assert.equal(facets(currentGrid),facets(oldGrid),'Native Shopify filter and sort inputs remain unchanged');
  for (const file of ['templates/collection.json','templates/list-collections.json']) assert(fs.readFileSync(file).equals(fs.readFileSync('.theme-staging/collection-design-20261217/'+file)),`Template untouched: ${file}`);
  if(process.env.RL_COLLECTIONS_SERVED){
    for(const [file,count] of [['collections.html',8],['all.html',8]]){
      const live=page(fs.readFileSync('.theme-staging/collection-design-served/'+file,'utf8'));
      assert.equal(live.window.document.querySelectorAll('.rt-category-name').length,count);
      assert(!live.window.document.body.textContent.includes('Liquid error'));
      live.window.close();
    }
  }
  console.log('PASS: all eight canonical categories, real collection aliases and images, search fallbacks, accessible markup, mobile/desktop row controls, reduced motion, editor cleanup, unchanged section schemas/templates and native product/facet rendering.');
  console.log('Liquid fixtures and DOM/CSS checks do not replace actual visual/device testing or a live populated catalog check.');
})().catch((error)=>{console.error(error);process.exitCode=1;});
