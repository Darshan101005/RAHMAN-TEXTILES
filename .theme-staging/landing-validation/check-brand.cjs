const fs = require('node:fs');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const postcss = require('postcss');
const axe = require('axe-core');

const servedDir = process.env.RL_SERVED_DIR || '.theme-staging/brand-served';
const source = fs.readFileSync(process.env.RL_SERVED ? `${servedDir}/rahman-landing.js` : 'assets/rahman-landing.js', 'utf8');
const css = fs.readFileSync(process.env.RL_SERVED ? `${servedDir}/rahman-landing.css` : 'assets/rahman-landing.css', 'utf8');
const tree = postcss.parse(css);
assert(!/rl-blue|lavender|#22349d|#4864ef|#dbe0ff/i.test(css));
const announcement = tree.nodes.find((node) => node.type === 'rule' && node.selector === '.rl-announcement');
assert(announcement.nodes.some((node) => node.prop === 'background' && ['#000', '#000000'].includes(node.value)));
const product = (id) => ({ id, title: `Cotton fabric ${id}`, price: 'Rs. 899.00', image: `https://example.test/product-${id}.jpg`, imageAlt: `Cotton fabric detail ${id}`, url: `/products/cotton-${id}`, available: id !== 3 });
const products = Array.from({ length: 8 }, (_, index) => product(index + 1));
const brandSource = fs.readFileSync('snippets/rahman-brand.liquid', 'utf8');
const brandValue = (name) => brandSource.match(new RegExp(`assign ${name} = '([^']*)'`))[1];
const confirmedBrand = { name: brandValue('brand_name'), business: brandValue('brand_business'), address: brandValue('brand_address'), phone: brandValue('brand_phone'), phoneUrl: brandValue('brand_phone_url'), emails: [brandValue('brand_email'), brandValue('brand_support_email')], instagramUrl: brandValue('brand_instagram'), instagramHandle: brandValue('brand_instagram_handle'), mapUrl: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(brandValue('brand_address')) };
confirmedBrand.addressLines = ['No. 5, Opposite Jumma Masjid,', 'Durugam Road,', 'Kallakurichi.'];
products[0].image = '//cdn.shopify.com/cotton-1.jpg';
const collection = (title, handle, items) => ({ title, url: `/collections/${handle}`, image: `https://example.test/${handle}.jpg`, description: `${title} description`, products: items });
const baseStore = {
  brand: confirmedBrand,
  storeName: 'RAHMAN TEXTILES',
  routes: { home: '/', catalog: '/collections/all', search: '/search', cart: '/cart', account: '/account', contact: '/pages/contact', terms: '/policies/terms-of-service', privacy: '/policies/privacy-policy' },
  cartCount: 2,
  navigation: [{ title: 'Home', url: '/' }, { title: 'Catalog', url: '/collections/all' }, { title: 'Contact', url: '/pages/contact' }],
  newArrivals: products.slice(0, 7), hotItems: products.slice(1), offers: products, favoriteProducts: products.slice(0, 4),
  collections: [collection('Cotton', 'cotton', products.slice(0, 3)), collection('Silk', 'silk', products.slice(3, 6))],
  categoryCollections: [collection('Cotton', 'cotton', products.slice(0, 3)), collection('Silk', 'silk', products.slice(3, 6))], featuredCollections: [collection('Cotton', 'cotton', products.slice(0, 3)), collection('Silk', 'silk', products.slice(3, 6))], collectionUrls: { newArrivals: '/collections/cotton', offers: '/collections/silk' },
  email: 'hello@example.test', phone: '+91 98765 43210', address: 'Store address from Shopify', instagramUrl: 'https://www.instagram.com/rahman.textiles_/'
};
const newsletter = '<form id="RlNewsletterForm" class="rl-newsletter-form" action="/contact#RlNewsletterForm" method="post"><input type="hidden" name="form_type" value="customer"><input type="hidden" name="contact[tags]" value="newsletter"><label class="rl-sr-only" for="rl-email">Email</label><input id="rl-email" type="email" name="contact[email]" required><button type="submit" class="rl-button rl-button--dark">Sign Up</button></form>';

function setup(store, newsletterMarkup = newsletter) {
  const dom = new JSDOM('<!doctype html><html lang="en"><head><title>Rahman Textiles</title></head><body><rahman-landing></rahman-landing></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/' });
  const { window } = dom;
  const root = window.document.querySelector('rahman-landing');
  const config = window.document.createElement('script');
  config.type = 'application/json';
  config.dataset.rlStore = '';
  config.textContent = JSON.stringify(store);
  root.append(config);
  const template = window.document.createElement('template');
  template.dataset.rlNewsletter = '';
  template.innerHTML = newsletterMarkup;
  root.append(template);
  const intervals = [];
  window.ResizeObserver = class { observe() {} disconnect() {} };
  window.HTMLCanvasElement.prototype.getContext = () => null;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  window.setInterval = (callback) => { intervals.push(callback); return intervals.length; };
  window.clearInterval = () => {};
  window.HTMLElement.prototype.scrollBy = function({left}) { this.scrollLeft += left; };
  window.HTMLElement.prototype.scrollTo = function({left}) { this.scrollLeft = left; };
  window.HTMLDialogElement.prototype.showModal = function() { this.open = true; };
  window.HTMLDialogElement.prototype.close = function() { this.open = false; };
  window.eval(source);
  const $ = (selector) => window.document.querySelector(selector);
  const $$ = (selector) => [...window.document.querySelectorAll(selector)];
  return { dom, window, root, $, $$, intervals };
}

(async () => {
  const { dom, window, root, $, $$, intervals } = setup(baseStore);
  assert.equal($$('[data-section]').length, 19);
  assert.equal($('.rl-announcement').textContent.trim(), 'Free delivery above the minimum order value · Orders accepted across Tamil Nadu & other states');
  assert.equal($$('.rl-announcement a, .rl-announcement nav').length, 0);
  assert.equal($('.rl-logo').getAttribute('href'), '/');
  assert($('.rl-logo-placeholder'), 'An empty logo selection displays an image placeholder');
  assert(!$('.rl-logo').textContent.includes('RAHMAN TEXTILES'), 'Text logo is replaced');
  assert.equal($('.rl-newsletter h2').textContent, 'Join Our Newsletter');
  assert.equal($('#rl-offers-heading').textContent, 'Our Collections');
  assert(!/wholesale/i.test(root.textContent), 'Repeated wholesale copy is removed');
  assert.equal($('.rl-cart').getAttribute('href'), '/cart');
  assert.equal($('.rl-cart-count').textContent, '2');
  assert.equal($('.rl-account').getAttribute('href'), '/account');
  assert.equal($('.rl-search').getAttribute('action'), '/search');
  assert.equal($('.rl-search [name=type]').value, 'product');
  assert.equal($('.rl-search').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })), true, 'Search must submit natively');
  assert.equal($('#RlNewsletterForm [name="form_type"]').value, 'customer');
  assert.equal($('#RlNewsletterForm [name="contact[email]"]').type, 'email');
  assert.equal($('#RlNewsletterForm').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })), true, 'Newsletter must submit natively');
  assert.equal($$('#rl-arrival-products .rl-product').length, 7);
  assert.equal($('[data-product-id="1"] h3').textContent, 'Cotton fabric 1');
  assert.equal($('[data-product-id="1"] p').textContent, 'Rs. 899.00');
  assert.equal($('[data-product-id="1"] img').getAttribute('alt'), 'Cotton fabric detail 1');
  assert.equal($('[data-product-id="1"] a').getAttribute('href'), '/products/cotton-1');
  assert($$('[data-product-id="1"] img').every((image) => image.getAttribute('src') === 'https://cdn.shopify.com/cotton-1.jpg'), 'Shopify protocol-relative image URLs must stay usable');
  assert.equal($$('.rl-category-track .rl-category').length, 2);
  assert.equal($('.rl-category-track .rl-category').getAttribute('href'), '/collections/cotton');
  assert.equal($('[data-slideshow=hero] .rl-button').getAttribute('href'), '/search?type=product&q=saree');
  assert.equal($('.rl-arrivals-promo .rl-button').getAttribute('href'), '/collections/cotton');
  assert.equal($('[data-section=offers] .rl-shop-all').getAttribute('href'), '/collections/silk');
  assert.equal($('[data-feature="0"]').textContent, 'Cotton');
  $('[data-feature="1"]').click();
  assert.equal($('#rl-feature-panel img').getAttribute('src'), 'https://example.test/silk.jpg');
  assert.equal($$('[data-feature-products], .rl-feature-products').length, 0);
  $('[data-products=hotItems]').click();
  assert.equal($('#rl-arrival-products [data-product-id]').dataset.productId, '2');
  $('[data-testimonial-next]').click();
  assert.equal($('[data-favorite-product] [data-product-id]').dataset.productId, '2');
  assert.equal($('.rl-reviewer').textContent, 'Rahman Textiles');
  const heroTitle = () => $('[data-slideshow=hero] [data-slide]:not([hidden]) h1').textContent;
  assert.equal(heroTitle(), 'Sarees for Every Occasion');
  intervals[0]();
  assert.equal(heroTitle(), 'Create Your Next Look');
  $('[data-autoplay]').click();
  intervals[0]();
  assert.equal(heroTitle(), 'Create Your Next Look');
  $('[data-open-drawer]').click();
  assert.equal($('#rl-menu-drawer').open, true);
  $('#rl-menu-drawer [data-close-dialog]').click();
  assert.equal($('#rl-menu-drawer').open, false);
  $('[data-open-offers]').click();
  assert.equal($('#rl-offers-dialog').open, true);
  $('#rl-offers-dialog [data-close-dialog]').click();
  assert.equal($('.rl-instagram-handle').getAttribute('href'), 'https://www.instagram.com/rahman.textiles_/');
  assert.equal($$('.instagram-media').length, 6);
  assert($$('.instagram-media').every((post) => /^https:\/\/www\.instagram\.com\/(p|reel)\/[A-Za-z0-9_-]+\/$/.test(post.dataset.instgrmPermalink)));
  assert.equal($$('script[data-rl-instagram-sdk]').length, 1);
  assert.equal($('script[data-rl-instagram-sdk]').getAttribute('src'), 'https://www.instagram.com/embed.js');
  assert.equal(confirmedBrand.phone, '+91 9566418243');
  assert.equal(confirmedBrand.business, 'Clothing & Fabrics');
  assert.equal(confirmedBrand.address, 'No. 5, Opposite Jumma Masjid, Durugam Road, Kallakurichi');
  assert.equal($('.rl-service:last-child a').textContent, confirmedBrand.addressLines.join('\n'));
  assert.deepEqual(confirmedBrand.emails, ['rahmantextiles27@gmail.com', 'harismb208@gmail.com']);
  assert.equal($('.rl-service a[href="tel:+919566418243"]').textContent, '+91 9566418243');
  assert($('.rl-service a[href="mailto:rahmantextiles27@gmail.com"]'));
  assert($('.rl-service a[href="mailto:harismb208@gmail.com"]'));
  assert(!/Sofa|Stool|Chair|Danish|Dining|Kitchen|bollards|garacestore|Jenny Wilson|New Mexico|Eco-Certified|Free Express|\$500|10%/i.test(root.textContent));
  assert($$('a').every((link) => link.getAttribute('href') && (link.getAttribute('href') !== '#')));
  assert.equal(new Set($$('[id]').map((item) => item.id)).size, $$('[id]').length);
  assert(!root.textContent.includes('Example product title'));
  assert(!root.textContent.includes('touch@garacestore.com'));
  window.eval(axe.source);
  const scan = await window.axe.run(window.document, { rules: { 'color-contrast': { enabled: false } } });
  assert.equal(scan.violations.length, 0, JSON.stringify(scan.violations.map((item) => ({ id: item.id, nodes: item.nodes.map((node) => node.target) }))));
  dom.window.close();

  const empty = setup({ routes: { contact: '/pages/contact' }, newArrivals: [], hotItems: [], offers: [], collections: [] });
  assert.equal(empty.$$('.rl-product').length, 0);
  assert.equal(empty.$$('.rl-mini-product, .rl-mini-product--empty').length, 0);
  assert.equal(empty.$$('.rl-promo-banner .rl-illustration').length, 0);
  assert(empty.$$('.rl-product-empty').length >= 3);
  assert(empty.$$('a').every((link) => link.getAttribute('href') !== '#'));
  assert(!empty.root.textContent.includes('Rs. 19.99'));
  assert(!empty.root.textContent.includes('+1 888'));
  empty.$('[data-feature="1"]').click();
  empty.$('[data-products=hotItems]').click();
  empty.$('[data-testimonial-next]').click();
  assert(empty.$('[data-favorite-product] .rl-product-empty'));
  empty.dom.window.close();

  const noCollections = setup({ ...baseStore, collections: [], featuredCollections: [] });
  assert.equal(noCollections.$$('[data-feature-products]').length, 0, 'Featured product row stays removed without curated collections');
  noCollections.dom.window.close();
  const clothingDefaults = setup({ ...baseStore, categoryCollections: [], featuredCollections: [] });
  assert.deepEqual(clothingDefaults.$$('.rl-category-grid .rl-category span').map((node) => node.textContent), ['Sarees', 'Dress Materials', 'Fabrics', 'Kurtis', 'Tops', 'Chudidhars', 'Nightwear', 'Men’s Clothing']);
  assert.equal(clothingDefaults.$('.rl-category-grid').dataset.count, '8');
  assert.equal(clothingDefaults.$('[data-feature="0"]').textContent, 'Sarees');
  clothingDefaults.dom.window.close();
  const customPosts = setup({ ...baseStore, instagramPosts: ['https://example.test/p/fake/', 'javascript:alert(1)', 'https://www.instagram.com/p/Dgpsjj9k6R_/?utm_source=qr'] });
  assert.equal(customPosts.$$('.instagram-media').length, 1);
  assert.equal(customPosts.$('.instagram-media').dataset.instgrmPermalink, 'https://www.instagram.com/p/Dgpsjj9k6R_/');
  customPosts.dom.window.close();
  const image = (name, fit = 'contain') => ({ src: `//cdn.shopify.com/${name}.jpg`, srcset: `//cdn.shopify.com/${name}-600.jpg 600w, //cdn.shopify.com/${name}.jpg 1600w`, width: 1600, height: 1000, alt: `${name} photo`, fit, position: '20% 60%', mobileSrcset: `//cdn.shopify.com/${name}-mobile.jpg 900w`, mobilePosition: '70% 40%' });
  const imageStore = {
    ...baseStore,
    header: { logo: image('logo'), logoWidth: 250 },
    featuredCollections: [collection('Cotton', 'cotton', products.slice(0, 3)), collection('Silk', 'silk', products.slice(3, 6)), collection('Linen', 'linen', products.slice(0, 3))],
    images: {
      hero: [image('hero-1'), image('hero-2'), image('hero-3')],
      promotion: image('promotion'),
      banners: [image('banner-1'), image('banner-2'), image('banner-3'), image('banner-4')],
      featured: [image('feature-1'), image('feature-2'), image('feature-3')],
      favoritesBackground: image('favorites'),
      deals: [image('deal-1'), image('deal-2')],
      offerTiles: [image('tile-1'), image('tile-2'), image('tile-3'), image('tile-4', 'cover')]
    }
  };
  const photo = setup(imageStore);
  assert.equal(photo.$('.rl-logo img').getAttribute('src'), 'https://cdn.shopify.com/logo.jpg');
  assert.equal(photo.$('.rl-logo img').getAttribute('alt'), 'logo photo');
  assert.equal(photo.$('.rl-logo img').getAttribute('loading'), 'eager');
  assert.match(photo.$('.rl-logo').getAttribute('style'), /--rl-logo-width:250px/);
  assert.equal(photo.$$('.rl-logo-placeholder').length, 0);
  assert.equal(photo.$$('.rl-hero .rl-editor-media').length, 3);
  assert.equal(photo.$('.rl-hero img').getAttribute('loading'), 'eager');
  assert.equal(photo.$('.rl-hero img').getAttribute('fetchpriority'), 'high');
  assert.equal(photo.$('.rl-hero source').getAttribute('media'), '(max-width: 767px)');
  assert.match(photo.$('.rl-hero source').getAttribute('srcset'), /hero-1-mobile/);
  assert.equal(photo.$('.rl-promotion-background img').getAttribute('src'), 'https://cdn.shopify.com/promotion.jpg');
  photo.$('[data-products=hotItems]').click();
  assert.equal(photo.$('.rl-promotion-background img').getAttribute('src'), 'https://cdn.shopify.com/promotion.jpg');
  assert.equal(photo.$$('.rl-promo-banner').length, 4);
  photo.$$('.rl-promo-banner').forEach((banner, index) => {
    assert.equal(banner.tagName, 'A');
    assert.equal(banner.querySelector('img').getAttribute('src'), `https://cdn.shopify.com/banner-${index + 1}.jpg`);
    assert.equal(banner.querySelectorAll('.rl-mini-product, .rl-illustration').length, 0);
  });
  for (let index = 0; index < 3; index++) {
    photo.$(`[data-feature="${index}"]`).click();
    assert.equal(photo.$('#rl-feature-panel img').getAttribute('src'), `https://cdn.shopify.com/feature-${index + 1}.jpg`);
    assert.equal(photo.$$('[data-feature-products]').length, 0);
  }
  assert.equal(photo.$('.rl-favorite-background img').getAttribute('src'), 'https://cdn.shopify.com/favorites.jpg');
  assert(photo.$('[data-favorite-product] .rl-product'), 'The favorites product slider remains');
  assert.equal(photo.$$('[data-slideshow=split] .rl-editor-media').length, 2);
  assert.equal(photo.$$('.rl-offer-tile .rl-editor-media').length, 4);
  assert.match(photo.$('.rl-offer-tile:last-child .rl-editor-media').getAttribute('style'), /--rl-image-fit:cover/);
  assert.match(photo.$('.rl-hero .rl-editor-media').getAttribute('style'), /--rl-image-position:20% 60%/);
  assert.match(photo.$('.rl-hero .rl-editor-media').getAttribute('style'), /--rl-mobile-image-position:70% 40%/);
  photo.window.eval(axe.source);
  const imageScan = await photo.window.axe.run(photo.window.document, { rules: { 'color-contrast': { enabled: false } } });
  assert.equal(imageScan.violations.length, 0, JSON.stringify(imageScan.violations.map((item) => ({ id: item.id, nodes: item.nodes.map((node) => node.target) }))));
  photo.dom.window.close();
  const sectionSource = fs.readFileSync('sections/rahman-landing.liquid', 'utf8');
  const schema = JSON.parse(sectionSource.match(/{% schema %}([\s\S]*?){% endschema %}/)[1]);
  const oldSection = fs.readFileSync('.theme-staging/image-controls-20261215-220044/sections/rahman-landing.liquid', 'utf8');
  const oldSchema = JSON.parse(oldSection.match(/{% schema %}([\s\S]*?){% endschema %}/)[1]);
  const ids = schema.settings.filter((item) => item.id).map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  oldSchema.settings.filter((item) => item.id).forEach((item) => assert(ids.includes(item.id), `Saved setting ID preserved: ${item.id}`));
  assert.equal(schema.settings.filter((item) => item.type === 'image_picker').length, 25);
  assert(schema.settings.find((item) => item.id === 'header_logo' && item.type === 'image_picker'));
  assert(schema.settings.find((item) => item.id === 'header_logo_width' && item.type === 'range'));
  assert.equal(schema.settings.filter((item) => item.type === 'select').length, 7);
  assert(schema.settings.filter((item) => item.type === 'select').every((item) => item.default === 'contain'));
  console.log('PASS: every requested image area, optional mobile pictures, responsive sources, focal points, fit/fill controls, clean clickable black banners, removed featured product row, existing setting IDs, and photo-state DOM accessibility.');
  if (process.env.RL_SERVED) {
    const liveStore = JSON.parse(fs.readFileSync(`${servedDir}/store.json`, 'utf8'));
    const liveHtml = new JSDOM(fs.readFileSync(`${servedDir}/index.html`, 'utf8'));
    const liveNewsletter = liveHtml.window.document.querySelector('template[data-rl-newsletter]').innerHTML;
    const live = setup(liveStore, liveNewsletter);
    assert.equal(live.$$('[data-section]').length, 19);
    assert.equal(live.$$('.rl-announcement a').length, 0);
    assert.equal(live.$('.rl-announcement p').textContent, 'Free delivery above the minimum order value · Orders accepted across Tamil Nadu & other states');
    assert(!/wholesale/i.test(live.root.textContent));
    assert(live.$('.rl-logo-placeholder, .rl-logo-image'));
    assert(live.$$('a').every((link) => link.getAttribute('href') && link.getAttribute('href') !== '#'));
    assert.equal(live.$('#RlNewsletterForm [name="form_type"]').value, 'customer');
    assert.equal(live.$('#RlNewsletterForm [name="contact[email]"]').type, 'email');
    assert(live.$('#RlNewsletterForm').getAttribute('action').includes('/contact'));
    if (liveStore.newArrivals.length === 0) assert.equal(live.$$('#rl-arrival-products .rl-product').length, 0);
    live.dom.window.close();
    liveHtml.window.close();
    console.log('PASS: actual live Shopify JSON and newsletter markup render with the Shopify-served assets.');
  }
  console.log('PASS: Shopify product image/title/price/URL mapping, live collection and route links, all links navigable, zero-product behavior, native search/newsletter submission, merchandising tabs, synchronized favorites, slideshow, dialogs, unique IDs, DOM accessibility, palette/CSS parsing. No store data was submitted.');
  console.log('Actual visual/device checks and newsletter delivery are not covered by these automated checks.');
})().catch((error) => { console.error(error); process.exitCode = 1; });
