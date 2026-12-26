/* Rahman Textiles: device-local wishlist using Shopify's locale-aware Ajax API. */
(() => {
  'use strict';
  if (window.rahmanWishlistLoaded) return;
  window.rahmanWishlistLoaded = true;
  const config = JSON.parse(document.getElementById('rt-commerce-config')?.textContent || '{}');
  const root = (config.root || '/').replace(/\/?$/, '/');
  const storageKey = 'rahman-textiles:wishlist:v1';
  const heart = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const validHandle = value => typeof value === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(value);
  const safeImage = value => { try { const url = new URL(value, location.origin); return value && url.protocol === 'https:' ? url.href : ''; } catch { return ''; } };
  const productUrl = entry => `${root}products/${encodeURIComponent(entry.handle)}?variant=${entry.variantId}`;
  const money = value => new Intl.NumberFormat(document.documentElement.lang || 'en-IN', { style: 'currency', currency: config.currency || 'INR' }).format(value / 100);
  const cache = new Map();
  let busy = false;
  let toastTimer;

  function read() {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const entries = JSON.parse(raw);
    if (!Array.isArray(entries) || entries.some(item => !validHandle(item.handle) || !Number.isSafeInteger(item.variantId) || item.variantId < 1 || typeof item.id !== 'string')) throw Error('Your saved list could not be read. Please check your browser storage settings.');
    return entries;
  }
  function write(entries) {
    if (entries.length > 100) throw Error('Your wishlist is full. Remove a saved item before adding another.');
    try { localStorage.setItem(storageKey, JSON.stringify(entries)); }
    catch { throw Error('Your browser could not save this item. Allow site storage and try again. Your cart has not been changed.'); }
    sync();
  }
  function say(message, error = false) {
    let status = document.getElementById('rt-wishlist-status');
    if (!status) { status = document.createElement('div'); status.id = 'rt-wishlist-status'; status.className = 'rt-wishlist-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); document.body.append(status); }
    status.textContent = message;
    status.hidden = false;
    status.classList.toggle('is-error', error);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { status.hidden = true; }, error ? 12000 : 6000);
  }
  async function api(path, body) {
    const response = await fetch(root + path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    let result;
    try { result = await response.json(); } catch { throw Error('Shopify could not be reached. Please try again.'); }
    if (!response.ok) throw Error(typeof result.description === 'string' ? result.description : 'This item could not be updated. Please try again.');
    return result;
  }
  function getProduct(handle, fresh = false) {
    if (!validHandle(handle)) return Promise.reject(Error('This product is unavailable.'));
    if (fresh || !cache.has(handle)) cache.set(handle, api(`products/${encodeURIComponent(handle)}.js`).catch(error => { cache.delete(handle); throw error; }));
    return cache.get(handle);
  }
  function sync() {
    let entries = [];
    try { entries = read(); } catch { /* A visible error is shown when an action is attempted. */ }
    document.querySelectorAll('[data-rt-wishlist-count]').forEach(node => {
      const badge = node.classList.contains('rt-wishlist-badge');
      const value = badge && !entries.length ? '' : entries.length > 99 ? '99+' : String(entries.length);
      if (badge) node.hidden = entries.length === 0;
      if (node.textContent !== value) node.textContent = value;
    });
    document.querySelectorAll('[data-rt-wish]').forEach(button => {
      button.hidden = false;
      const saved = entries.some(entry => entry.handle === button.dataset.rtWish);
      const pressed = String(saved);
      if (button.getAttribute('aria-pressed') !== pressed) button.setAttribute('aria-pressed', pressed);
      const label = `${saved ? 'Remove from' : 'Add to'} wishlist: ${button.dataset.rtTitle || 'product'}`;
      if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
    });
    document.querySelectorAll('[data-rt-save-cart]').forEach(button => { button.hidden = false; });
  }
  function entryId(variantId, properties = {}, plan = null) { return JSON.stringify([variantId, Object.entries(properties).sort(([a], [b]) => a.localeCompare(b)), plan]); }
  function save(entry) {
    const list = read();
    const existing = list.findIndex(item => item.id === entry.id);
    if (existing >= 0) list[existing] = entry; else list.push(entry);
    write(list);
  }
  function remove(id) { write(read().filter(entry => entry.id !== id)); }
  async function toggle(button) {
    const handle = button.dataset.rtWish;
    if (!validHandle(handle)) throw Error('This product is unavailable.');
    const list = read();
    if (list.some(entry => entry.handle === handle)) {
      write(list.filter(entry => entry.handle !== handle));
      say('Removed from your wishlist.');
    } else {
      const selectedId = Number(button.dataset.rtVariant);
      const explicitVariant = Number.isSafeInteger(selectedId) && selectedId > 0;
      if ('rtVariant' in button.dataset && !explicitVariant) throw Error('Choose an available product option first.');
      const selectedQuantity = Number(button.dataset.rtQuantity || 1);
      const product = await getProduct(handle);
      const variant = explicitVariant ? product.variants.find(item => item.id === selectedId) : product.variants.find(item => item.available) || product.variants[0];
      if (!variant) throw Error('This product is unavailable.');
      const quantity = explicitVariant && Number.isSafeInteger(selectedQuantity) && selectedQuantity > 0 ? selectedQuantity : 1;
      save({ id: entryId(variant.id), handle, variantId: variant.id, title: product.title, variantTitle: variant.title, image: safeImage(variant.featured_image?.src || product.featured_image), quantity, properties: {}, sellingPlan: null, configured: explicitVariant });
      say('Saved to your wishlist.');
    }
  }
  async function saveCart(button) {
    // Read the current cart by its exact line key: identical variants can have different customisations.
    const cart = await api('cart.js');
    const item = cart.items.find(line => line.key === button.dataset.rtSaveCart);
    if (!item) throw Error('Your cart has changed. Refresh the page and try again.');
    if (item.parent_relationship || item.item_components?.length) throw Error('This item is part of a bundle. Save the individual product from its collection page instead.');
    const plan = item.selling_plan_allocation?.selling_plan?.id || null;
    const properties = item.properties || {};
    const entry = { id: entryId(item.variant_id, properties, plan), handle: item.handle, variantId: item.variant_id, title: item.product_title, variantTitle: item.variant_title, image: safeImage(item.image), quantity: item.quantity, properties, sellingPlan: plan, planName: item.selling_plan_allocation?.selling_plan?.name || '', configured: true };
    if (!validHandle(entry.handle)) throw Error('This item cannot be saved to your wishlist.');
    save(entry); // Never remove a cart line unless persistent storage succeeded first.
    try { await api('cart/change.js', { id: item.key, quantity: 0 }); }
    catch { throw Error('Saved to your wishlist, but Shopify could not confirm removal from your cart. Check your cart before trying again.'); }
    location.assign(config.cart || root + 'cart');
  }
  async function moveToCart(button) {
    const entry = read().find(item => item.id === button.dataset.rtMove);
    if (!entry) throw Error('This item has already been removed.');
    const product = await getProduct(entry.handle, true);
    const card = button.closest('[data-rt-entry]');
    const selectedId = Number(card.querySelector('select')?.value || entry.variantId);
    const variant = product.variants.find(item => item.id === selectedId);
    if (!variant?.available) throw Error('This option is sold out or unavailable. Choose another option or view the product.');
    if (product.requires_selling_plan && !entry.sellingPlan) throw Error('Please open the product to choose a purchase plan.');
    const quantity = entry.configured ? entry.quantity : Math.max(1, variant.quantity_rule?.min || 1);
    const item = { id: variant.id, quantity, properties: entry.properties || {} };
    if (entry.sellingPlan) item.selling_plan = entry.sellingPlan;
    await api('cart/add.js', { items: [item] }); // Sold-out/API errors leave the saved item intact.
    try { remove(entry.id); } catch { say('Added to your cart. The saved copy could not be removed from this browser.', true); }
    location.assign(config.cart || root + 'cart');
  }

  function priceMarkup(variant) {
    if (!variant) return "Currently unavailable";
    const price = escape(money(variant.price));
    return variant.compare_at_price > variant.price ? price + '<s class="rt-card__compare">' + escape(money(variant.compare_at_price)) + "</s>" : price;
  }

  class RahmanWishlist extends HTMLElement {
    connectedCallback() { this.render(); }
    disconnectedCallback() { this.generation = (this.generation || 0) + 1; }
    async render() {
      const generation = this.generation = (this.generation || 0) + 1;
      let entries;
      try { entries = read(); } catch { this.innerHTML = '<div class="rt-wishlist-empty"><h2>Your saved list is unavailable</h2><p>Allow site storage in your browser to save and view your favourites.</p></div>'; return; }
      if (!entries.length) {
        this.innerHTML = `<div class="rt-wishlist-empty"><div class="rt-wishlist-empty-icon">${heart}</div><h2>A place for your favourites</h2><p>Tap the heart on a product to save it here for later.</p><a class="rt-button" href="${escape(config.catalog || root + 'collections/all')}">Discover clothing &amp; fabrics</a></div>`;
        return;
      }
      this.setAttribute('aria-busy', 'true');
      const products = new Map();
      // Limit concurrent product requests, including larger saved lists.
      const handles = [...new Set(entries.map(entry => entry.handle))];
      await Promise.all(Array.from({length: Math.min(4, handles.length)}, async () => { while (handles.length) { const handle = handles.shift(); try { products.set(handle, await getProduct(handle)); } catch { products.set(handle, null); } } }));
      if (!this.isConnected || generation !== this.generation) return;
      this.innerHTML = `<ul class="rt-wishlist-grid" role="list">${entries.map((entry, index) => {
        const product = products.get(entry.handle);
        const variant = product?.variants.find(item => item.id === entry.variantId);
        const available = entry.configured ? variant?.available : product?.variants.some(item => item.available);
        const selected = variant?.available ? variant : !entry.configured ? product?.variants.find(item => item.available) || variant : variant;
        const image = safeImage(selected?.featured_image?.src || product?.featured_image || entry.image);
        const properties = Object.entries(entry.properties || {}).filter(([name, value]) => name[0] !== '_' && value).map(([name, value]) => `<span>${escape(name)}: ${escape(value)}</span>`).join('');
        const title = escape(product?.title || entry.title);
        const url = escape(productUrl(selected ? { ...entry, variantId: selected.id } : entry));
        const badge = !available ? '<span class="rt-card__badge rt-card__badge--stock">Unavailable</span>' :
          selected.compare_at_price > selected.price ? '<span class="rt-card__badge rt-card__badge--sale">Sale</span>' : "";
        return `<li class="rt-card rt-card--common rt-saved-card" data-rt-entry="${escape(entry.id)}">
          <a class="rt-card__media" href="${url}" aria-label="${title}">
            ${image ? `<img class="rt-card__image" src="${escape(image)}" alt="${title}" loading="lazy">` : heart}
          </a>
          <div class="rt-card__badges">${badge}</div>
          <button type="button" class="rt-product-heart rt-card__heart" data-rt-remove="${escape(entry.id)}" aria-pressed="true" aria-label="Remove ${title} from wishlist">${heart}</button>
          <div class="rt-card__info">
            <h3 class="rt-card__title"><a href="${url}">${title}</a></h3>
            <p class="rt-card__price" data-rt-price>${priceMarkup(selected)}</p>
            ${product && !entry.configured && product.variants.length > 1 ? `<label for="rt-variant-${index}">Choose an option</label><select id="rt-variant-${index}" data-rt-select="${escape(entry.handle)}">${product.variants.map(item => `<option value="${item.id}"${item.id === selected?.id ? ' selected' : ''}${item.available ? '' : ' disabled'}>${escape(item.title)}${item.available ? '' : ' — Sold out'}</option>`).join('')}</select>` : `<p class="rt-wishlist-option">${escape(entry.variantTitle && entry.variantTitle !== 'Default Title' ? entry.variantTitle : '')}</p>`}${entry.configured ? `<div class="rt-wishlist-properties"><span>Quantity: ${escape(entry.quantity)}</span>${properties}${entry.planName ? `<span>${escape(entry.planName)}</span>` : ''}</div>` : ''}
            <div class="rt-card__footer">
              <button type="button" class="rt-card__add" data-rt-move="${escape(entry.id)}"${available ? "" : " disabled"}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m4 7 1.5 14h13L20 7H4Z M8 8V6a4 4 0 0 1 8 0v2"/></svg>
                ${available ? "Add to Cart" : product ? "Sold out" : "Unavailable"}
              </button>
            </div>
          </div>
        </li>`;
      }).join('')}</ul>`;
      this.removeAttribute('aria-busy');
    }
  }
  customElements.define('rahman-wishlist', RahmanWishlist);

  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-rt-wish],[data-rt-save-cart],[data-rt-move],[data-rt-remove]');
    if (!button) return;
    event.preventDefault();
    if (busy || button.disabled) return;
    busy = true; button.disabled = true; button.setAttribute('aria-busy', 'true');
    try {
      if (button.hasAttribute('data-rt-wish')) await toggle(button);
      else if (button.hasAttribute('data-rt-save-cart')) await saveCart(button);
      else if (button.hasAttribute('data-rt-move')) await moveToCart(button);
      else { remove(button.dataset.rtRemove); await button.closest('rahman-wishlist')?.render(); document.querySelector('.rt-wishlist-heading a')?.focus(); say('Removed from your wishlist.'); }
    } catch (error) { say(error.message || 'Something went wrong. Please try again.', true); }
    finally { busy = false; button.disabled = false; button.removeAttribute('aria-busy'); }
  });
  document.addEventListener('change', async event => {
    const select = event.target.closest('[data-rt-select]');
    if (!select) return;
    try {
      const product = await getProduct(select.dataset.rtSelect);
      const variant = product.variants.find(item => item.id === Number(select.value));
      if (!variant) return;
      const card = select.closest('[data-rt-entry]');
      card.querySelector('[data-rt-price]').innerHTML = priceMarkup(variant);
      card.querySelector('.rt-card__badges').innerHTML = variant.compare_at_price > variant.price
        ? '<span class="rt-card__badge rt-card__badge--sale">Sale</span>' : '';
      card.querySelectorAll('a').forEach(link => { link.href = `${root}products/${encodeURIComponent(product.handle)}?variant=${variant.id}`; });
      const image = card.querySelector('img');
      const src = safeImage(variant.featured_image?.src || product.featured_image);
      if (image && src) image.src = src;
    } catch { say('This option could not be loaded. Please try again.', true); }
  });
  window.addEventListener('storage', event => { if (event.key === storageKey || event.key === null) { sync(); document.querySelectorAll('rahman-wishlist').forEach(element => element.render()); } });
  new MutationObserver(records => {
    if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1 && (node.matches('[data-rt-wish],[data-rt-save-cart],[data-rt-wishlist-count]') || node.querySelector('[data-rt-wish],[data-rt-save-cart],[data-rt-wishlist-count]'))))) sync();
  }).observe(document.body, { childList: true, subtree: true });
  sync();
})();
