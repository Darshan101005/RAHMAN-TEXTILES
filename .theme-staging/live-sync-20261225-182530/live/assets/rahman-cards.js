/* Card interaction states and safe, locale-aware Shopify cart updates. */
(() => {
  'use strict';
  if (window.rahmanCardsLoaded) return;
  window.rahmanCardsLoaded = true;
  const config = JSON.parse(document.getElementById('rt-commerce-config')?.textContent || '{}');
  const root = (config.root || '/').replace(/\/?$/, '/');
  const originals = new WeakMap();
  const resetTimers = new WeakMap();
  let refreshSequence = 0;
  const svg = paths => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  const icons = {
    bag: svg('<path d="M5 7h14l1 14H4L5 7ZM8 8V6a4 4 0 0 1 8 0v2"/>'),
    check: svg('<circle cx="12" cy="12" r="9"/><path d="m7.5 12 3 3 6-6"/>'),
    retry: svg('<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 7a7 7 0 0 1 12-1l2 3M4 15l2 3a7 7 0 0 0 12-1"/>')
  };
  function message(card, text) {
    const status = card?.querySelector('[data-rt-card-status]');
    if (status) status.textContent = text;
  }
  function buttonState(card, button, state) {
    if (!originals.has(button)) originals.set(button, { html: button.innerHTML, label: button.getAttribute('aria-label') || '' });
    const original = originals.get(button);
    card.dataset.rtCartState = state;
    const text = { adding: 'Adding…', added: 'Added', error: 'Try Again' }[state];
    if (!text) {
      button.innerHTML = original.html;
      if (original.label) button.setAttribute('aria-label', original.label);
      else button.removeAttribute('aria-label');
      return;
    }
    const icon = state === 'adding' ? '<span class="rt-card__spinner" aria-hidden="true"></span>' : icons[state === 'added' ? 'check' : 'retry'];
    const hidden = button.classList.contains('rt-card__add--icon') ? ' rt-card__sr-only' : '';
    button.innerHTML = icon + '<span class="rt-card__action-label' + hidden + '">' + text + '</span>';
    button.setAttribute('aria-label', text + ': ' + (card.dataset.rtTitle || 'product'));
  }
  async function refreshCart() {
    const sequence = ++refreshSequence;
    const response = await fetch(root + 'cart.js', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
    if (!response.ok) return;
    const cart = await response.json();
    const count = Number(cart.item_count);
    if (sequence !== refreshSequence || !Number.isSafeInteger(count) || count < 0) return;
    document.querySelectorAll('.rl-cart,#cart-icon-bubble').forEach(link => {
      let badge = link.querySelector('.rl-cart-count,.cart-count-bubble');
      if (!badge && count) {
        badge = document.createElement('span');
        badge.className = link.classList.contains('rl-cart') ? 'rl-cart-count' : 'cart-count-bubble';
        link.append(badge);
      }
      if (badge) { badge.textContent = count > 99 ? '99+' : String(count); badge.hidden = count === 0; badge.setAttribute('aria-hidden', 'true'); }
      link.setAttribute('aria-label', count ? 'Cart, ' + count + ' items' : 'Cart');
    });
    document.dispatchEvent(new CustomEvent('rahman:cart-updated', { detail: cart }));
  }
  window.RahmanCart = { refresh: refreshCart };
  function paintBadges(card, state) {
    const container = card.querySelector('[data-rt-card-badges]');
    if (!container) return;
    container.replaceChildren();
    const add = (text, kind) => {
      const badge = document.createElement('span');
      badge.className = 'rt-card__badge rt-card__badge--' + kind;
      badge.textContent = text;
      container.append(badge);
    };
    if (state.stockState === 'sold-out') return add('Out of Stock', 'stock');
    if (state.stockState === 'unavailable') return add('Unavailable', 'stock');
    const quantity = Number(state.stockQuantity);
    if (state.lowStock === true && Number.isSafeInteger(quantity) && quantity > 0 && quantity <= 5) add('Only ' + quantity + ' left', 'low');
    if (state.onSale === true) add('Sale', 'sale');
    else if (state.isNew === true) add('New', 'new');
  }
  function selectedAction(card, swatch, url, state, variantId) {
    const slot = card.querySelector('[data-rt-card-action]');
    if (!slot) return;
    const available = state.stockState === 'in-stock' && swatch.dataset.rtAvailable === 'true';
    const direct = available && swatch.dataset.rtDirectAdd === 'true';
    const control = document.createElement(available && !direct ? 'a' : 'button');
    control.className = 'rt-card__add';
    const label = available ? direct ? 'Add to Cart' : 'Choose Options' : state.stockState === 'sold-out' ? 'Sold Out' : 'Unavailable';
    control.setAttribute('aria-label', (available ? direct ? 'Quick add: ' : 'Choose options for: ' : label + ': ') + (card.dataset.rtTitle || 'product'));
    control.innerHTML = icons.bag;
    const text = document.createElement('span');
    text.textContent = label;
    control.append(text);
    slot.replaceChildren();
    if (direct) {
      const form = document.createElement('form');
      form.className = 'rt-card__form';
      form.setAttribute('data-rt-card-form', '');
      form.method = 'post';
      form.action = root + 'cart/add';
      for (const [name, value] of [['id', variantId], ['quantity', Math.max(1, Number(swatch.dataset.rtQuantity) || 1)]]) {
        const input = document.createElement('input');
        input.type = 'hidden'; input.name = name; input.value = value; form.append(input);
      }
      control.type = 'submit'; form.append(control); slot.append(form);
    } else {
      if (available) control.href = url.href;
      else { control.type = 'button'; control.disabled = true; }
      slot.append(control);
    }
  }
  document.addEventListener('click', event => {
    const swatch = event.target.closest('[data-rt-card-swatch]');
    if (!swatch || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const card = swatch.closest('[data-rt-card]');
    if (!card) return;
    let state, url;
    const variantId = Number(swatch.dataset.rtVariant);
    try {
      state = JSON.parse(swatch.dataset.rtState);
      url = new URL(swatch.href, location.origin);
      if (url.origin !== location.origin || !url.pathname.includes('/products/') || !Number.isSafeInteger(variantId) || variantId < 1) return;
      if (!['in-stock', 'sold-out', 'unavailable'].includes(state.stockState)) return;
    } catch { return; } // Native variant links remain the fallback.
    event.preventDefault();
    if (card.dataset.rtCartState === 'adding') return;
    clearTimeout(resetTimers.get(card));
    card.dataset.rtCartState = 'idle';
    card.dataset.rtStockState = state.stockState;
    card.querySelectorAll('[data-rt-card-swatch]').forEach(item => {
      item.classList.toggle('is-current', item === swatch);
      if (item === swatch) item.setAttribute('aria-current', 'true'); else item.removeAttribute('aria-current');
    });
    card.querySelectorAll('.rt-card__media,.rt-card__title a').forEach(link => { link.href = url.href; });
    const price = card.querySelector('.rt-card__price');
    if (price && typeof state.price === 'string') {
      price.textContent = state.price;
      if (state.onSale === true && state.comparePrice) {
        const compare = document.createElement('s'); compare.className = 'rt-card__compare'; compare.textContent = state.comparePrice; price.append(compare);
      }
    }
    const image = card.querySelector('.rt-card__media img');
    if (image && swatch.dataset.rtImage) {
      try {
        const source = new URL(swatch.dataset.rtImage, location.origin);
        if (source.protocol === 'https:') { image.removeAttribute('srcset'); image.removeAttribute('sizes'); image.src = source.href; }
      } catch { /* Keep the existing product photo. */ }
    }
    paintBadges(card, state);
    selectedAction(card, swatch, url, state, variantId);
    message(card, state.stockState === 'in-stock' ? '' : state.stockState === 'sold-out' ? 'This product is out of stock.' : 'This colour is unavailable. Choose another option.');
  });
  document.addEventListener('submit', async event => {
    const form = event.target.closest('[data-rt-card-form]');
    if (!form) return;
    event.preventDefault();
    const card = form.closest('[data-rt-card]');
    const button = form.querySelector('button[type="submit"]');
    if (!card || !button || button.disabled) return;
    const variantId = Number(form.elements.namedItem('id')?.value);
    const quantity = Number(form.elements.namedItem('quantity')?.value || 1);
    if (!Number.isSafeInteger(variantId) || variantId < 1 || !Number.isSafeInteger(quantity) || quantity < 1) {
      message(card, 'Please open the product to choose an available option.'); return;
    }
    if (card.dataset.rtStockState && card.dataset.rtStockState !== 'in-stock') return;
    clearTimeout(resetTimers.get(card));
    button.disabled = true; button.setAttribute('aria-busy', 'true');
    buttonState(card, button, 'adding'); message(card, 'Adding to cart…');
    let succeeded = false;
    try {
      const response = await fetch(root + 'cart/add.js', { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ items: [{ id: variantId, quantity }] }) });
      const result = await response.json();
      if (!response.ok) throw Error(typeof result.description === 'string' ? result.description : 'Could not add item. Please try again.');
      succeeded = true;
      buttonState(card, button, 'added'); message(card, 'Added to your cart.');
      void refreshCart().catch(() => {}); // A slow badge request must not hold the Added state or repeat the add.
    } catch (error) {
      buttonState(card, button, 'error');
      message(card, error.message || 'Could not confirm the cart update. Check your bag before trying again.');
    } finally {
      button.removeAttribute('aria-busy');
      if (!succeeded) button.disabled = false;
      else resetTimers.set(card, setTimeout(() => {
        if (button.isConnected && card.dataset.rtCartState === 'added') {
          buttonState(card, button, 'idle'); button.disabled = false; message(card, '');
        }
      }, 2400));
    }
  });
})();
