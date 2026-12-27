/* Gallery, variant selection and Shopify cart actions for Rahman clothing products. */
(() => {
  'use strict';
  if (customElements.get('rahman-product-page')) return;
  const findVariant = (variants, selected) => variants.find(variant => variant.options.length === selected.length && variant.options.every((value, index) => value === selected[index])) || null;
  function quantityFor(value, variant) {
    const rule = variant?.quantityRule || {};
    const min = Math.max(1, Number(rule.min) || 1);
    const step = Math.max(1, Number(rule.increment) || 1);
    const max = Number(rule.max) > 0 ? Math.max(min, Number(rule.max)) : Infinity;
    let quantity = Number(value);
    if (!Number.isFinite(quantity)) quantity = min;
    quantity = min + Math.max(0, Math.floor((quantity - min) / step)) * step;
    if (quantity > max) quantity = min + Math.floor((max - min) / step) * step;
    return quantity;
  }
  customElements.define('rahman-product-page', class extends HTMLElement {
    connectedCallback() {
      if (this.abort) return;
      try {
        this.data = JSON.parse(this.querySelector('[data-rt-pdp-data]').textContent);
        this.variants = this.data.variants.filter(variant => Number.isSafeInteger(Number(variant.id)) && Number(variant.id) > 0 && Array.isArray(variant.options));
        if (!this.variants.length) return;
      } catch { return; } // The native option menu and form remain available.
      this.abort = new AbortController();
      const on = (element, type, handler, options = {}) => element?.addEventListener(type, handler, { ...options, signal: this.abort.signal });
      this.form = this.querySelector('[data-rt-pdp-form]');
      this.idField = this.querySelector('[data-rt-pdp-id]');
      this.quantity = this.querySelector('[data-rt-pdp-quantity]');
      this.add = this.querySelector('[data-rt-pdp-add]');
      this.addLabel = this.querySelector('[data-rt-pdp-add-label]');
      this.buy = this.querySelector('[data-rt-pdp-buy]');
      this.wish = this.querySelector('[data-rt-pdp-wish]');
      if (!this.form || !this.idField || !this.quantity || !this.add || !this.buy) { this.abort.abort(); this.abort = null; return; }
      this.root = (this.data.routes?.root || '/').replace(/\/?$/, '/');
      this.variant = this.variants.find(variant => String(variant.id) === String(this.data.initialVariantId)) || this.variants.find(variant => variant.available) || this.variants[0];
      this.selected = [...this.variant.options];
      this.busy = false; this.feedback = 'idle';
      this.idField.disabled = false;
      const fallback = this.querySelector('[data-rt-pdp-fallback]');
      if (fallback) fallback.disabled = true;
      this.panels = [...this.querySelectorAll('[data-rt-media-panel]')];
      this.thumbs = [...this.querySelectorAll('[data-rt-media-thumb]')];
      this.stage = this.querySelector('[data-rt-media-stage]');
      this.galleryIndex = Math.max(0, this.panels.findIndex(panel => !panel.hidden));
      this.thumbs.forEach(thumb => on(thumb, 'click', () => this.showMedia(thumb.dataset.rtMediaThumb)));
      this.querySelectorAll('[data-rt-detail-photo]').forEach(photo => on(photo, 'click', () => {
        this.showMedia(photo.dataset.rtDetailPhoto);
        this.stage.focus({ preventScroll: true });
        this.stage.scrollIntoView({ block: 'start' });
      }));
      on(this.stage, 'keydown', event => {
        if (event.target.closest('video,iframe,input,button,a') || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const index = event.key === 'Home' ? 0 : event.key === 'End' ? this.panels.length - 1 : this.galleryIndex + (event.key === 'ArrowLeft' ? -1 : 1);
        this.stepMedia(index);
      });
      on(this.stage, 'touchstart', event => {
        this.touch = null;
        if (window.innerWidth > 990 || event.touches.length !== 1 || event.target.closest('video,iframe,button,a')) return;
        const touch = event.touches[0]; this.touch = { x: touch.clientX, y: touch.clientY, id: touch.identifier };
      }, { passive: true });
      on(this.stage, 'touchmove', event => {
        if (!this.touch) return;
        if (event.touches.length !== 1 || event.touches[0].identifier !== this.touch.id) { this.touch = null; return; }
        const dx = event.touches[0].clientX - this.touch.x, dy = event.touches[0].clientY - this.touch.y;
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.3 && event.cancelable) event.preventDefault();
      }, { passive: false });
      on(this.stage, 'touchend', event => {
        const start = this.touch; this.touch = null;
        const touch = event.changedTouches[0];
        if (!start || !touch || event.touches.length || touch.identifier !== start.id) return;
        const dx = touch.clientX - start.x, dy = touch.clientY - start.y;
        if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.3) this.stepMedia(this.galleryIndex + (dx < 0 ? 1 : -1));
      }, { passive: true });
      on(this.stage, 'touchcancel', () => { this.touch = null; }, { passive: true });
      on(this, 'change', event => {
        const choice = event.target.closest('[data-rt-choice]');
        if (choice && !this.busy) {
          this.selected[Number(choice.dataset.optionIndex)] = choice.value;
          this.variant = findVariant(this.variants, this.selected);
          this.resetFeedback(); this.updateVariant(true);
        }
        if (event.target === this.quantity && !this.busy) { this.resetFeedback(); this.syncQuantity(); this.syncControls(); }
      });
      on(this.quantity, 'input', () => { if (!this.busy) this.syncWish(); });
      this.querySelectorAll('[data-rt-quantity-change]').forEach(button => on(button, 'click', () => {
        if (this.busy || !this.variant) return;
        const step = Math.max(1, Number(this.variant.quantityRule?.increment) || 1);
        this.quantity.value = quantityFor(Number(this.quantity.value) + Number(button.dataset.rtQuantityChange) * step, this.variant);
        this.resetFeedback(); this.syncQuantity(); this.syncControls();
      }));
      on(this.form, 'submit', event => this.submit(event));
      this.classList.add('is-ready'); this.updateVariant(false);
    }
    say(text) { const status = this.querySelector('[data-rt-pdp-status]'); if (status) status.textContent = text; }
    resetFeedback() { clearTimeout(this.resetTimer); this.feedback = 'idle'; this.add?.classList.remove('is-added'); this.say(''); }
    syncQuantity() {
      const rule = this.variant?.quantityRule || {};
      this.quantity.min = Math.max(1, Number(rule.min) || 1);
      this.quantity.step = Math.max(1, Number(rule.increment) || 1);
      if (Number(rule.max) > 0) this.quantity.max = rule.max; else this.quantity.removeAttribute('max');
      this.quantity.value = quantityFor(this.quantity.value, this.variant);
      this.syncWish();
    }
    syncWish() {
      if (!this.wish) return;
      this.wish.dataset.rtVariant = this.variant ? String(this.variant.id) : '';
      this.wish.dataset.rtQuantity = String(quantityFor(this.quantity.value, this.variant));
      this.wish.disabled = !this.variant;
    }
    syncControls() {
      const enabled = Boolean(this.variant?.available);
      const locked = this.busy || this.feedback === 'added';
      this.add.disabled = !enabled || locked; this.buy.disabled = !enabled || locked;
      this.add.setAttribute('aria-busy', String(this.busy)); this.buy.setAttribute('aria-busy', String(this.busy));
      if (this.addLabel) this.addLabel.textContent = this.busy ? 'Adding…' : this.feedback === 'added' ? 'Added to Cart' : !this.variant ? 'Unavailable' : !enabled ? 'Sold Out' : 'Add to Cart';
      this.buy.textContent = this.busy && this.buying ? 'Opening…' : enabled ? 'Buy Now — ' + this.variant.price : 'Buy Now';
      this.quantity.disabled = this.busy || !this.variant;
      this.querySelectorAll('[data-rt-choice]').forEach(choice => { choice.disabled = this.busy; });
      this.querySelectorAll('[data-rt-quantity-change]').forEach(button => {
        const value = Number(this.quantity.value), min = Number(this.quantity.min), max = Number(this.quantity.max);
        button.disabled = this.busy || !this.variant || (Number(button.dataset.rtQuantityChange) < 0 ? value <= min : max > 0 && value >= max);
      });
    }
    updateVariant(updateUrl) {
      this.idField.value = this.variant?.id || '';
      const price = this.querySelector('[data-rt-pdp-price]'), compare = this.querySelector('[data-rt-pdp-compare]'), stock = this.querySelector('[data-rt-pdp-stock]');
      if (price) price.textContent = this.variant?.price || 'Unavailable';
      if (compare) { compare.textContent = this.variant?.comparePrice || ''; compare.hidden = !this.variant?.comparePrice; }
      const discount = this.querySelector('[data-rt-discount]');
      if (discount) {
        discount.hidden = !this.variant?.discount;
        discount.textContent = discount.hidden ? '' : this.variant.discount + '% OFF';
      }
      if (stock) { stock.textContent = !this.variant ? 'Unavailable' : this.variant.available ? 'In stock' : 'Out of stock'; stock.classList.toggle('is-unavailable', !this.variant?.available); }
      this.querySelectorAll('[data-rt-choice]').forEach(choice => {
        const index = Number(choice.dataset.optionIndex);
        choice.checked = this.selected[index] === choice.value;
        const test = [...this.selected]; test[index] = choice.value;
        const available = Boolean(findVariant(this.variants, test)?.available);
        choice.nextElementSibling?.classList.toggle('is-unavailable', !available);
        choice.nextElementSibling?.setAttribute('title', choice.value + (available ? '' : ' — unavailable with these options'));
      });
      this.querySelectorAll('[data-rt-option-index]').forEach(group => {
        const label = group.querySelector('[data-rt-option-label]');
        if (label) label.textContent = this.selected[Number(group.dataset.rtOptionIndex)] || '';
      });
      this.syncQuantity(); this.syncControls();
      if (this.variant?.mediaId) this.showMedia(String(this.variant.mediaId));
      if (!this.variant) this.say('This combination is unavailable. Choose another colour or size.');
      if (updateUrl) {
        const url = new URL(location.href);
        if (this.variant) url.searchParams.set('variant', String(this.variant.id)); else url.searchParams.delete('variant');
        history.replaceState({}, '', url.href);
      }
    }
    stepMedia(index) {
      if (!this.panels.length) return;
      const next = ((index % this.panels.length) + this.panels.length) % this.panels.length;
      this.showMedia(this.panels[next].dataset.rtMediaPanel);
    }
    showMedia(id) {
      const index = this.panels.findIndex(panel => panel.dataset.rtMediaPanel === String(id));
      if (index < 0) return;
      this.galleryIndex = index;
      this.panels.forEach((panel, position) => {
        if (position !== index && !panel.hidden) {
          panel.querySelectorAll('video').forEach(video => video.pause());
          panel.querySelectorAll('iframe').forEach(frame => { const src = frame.getAttribute('src'); if (src) frame.setAttribute('src', src); });
        }
        panel.hidden = position !== index;
      });
      this.thumbs.forEach(thumb => { thumb.setAttribute('aria-pressed', String(thumb.dataset.rtMediaThumb === String(id))); });
      const status = this.querySelector('[data-rt-media-status]'); if (status) status.textContent = 'Image ' + (index + 1) + ' of ' + this.panels.length;
      const thumb = this.thumbs[index], rail = this.querySelector('.rt-pdp__thumbs');
      if (thumb && rail && typeof rail.scrollBy === 'function') {
        const box = thumb.getBoundingClientRect(), viewport = rail.getBoundingClientRect();
        if (box.left < viewport.left || box.right > viewport.right || box.top < viewport.top || box.bottom > viewport.bottom) rail.scrollBy({ left: box.left - viewport.left, top: box.top - viewport.top, behavior: 'auto' });
      }
    }
    async refreshCounter() {
      if (window.RahmanCart?.refresh) { await window.RahmanCart.refresh(); return; }
      const response = await fetch(this.root + 'cart.js', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
      if (!response.ok) return;
      const cart = await response.json();
      document.querySelectorAll('.cart-count-bubble,.rl-cart-count').forEach(badge => { badge.textContent = cart.item_count > 99 ? '99+' : String(cart.item_count); badge.hidden = !cart.item_count; });
    }
    async submit(event) {
      event.preventDefault();
      if (this.busy || this.feedback === 'added') return;
      if (!this.variant?.available) { this.say('Choose an available product option before adding it to your cart.'); return; }
      this.syncQuantity();
      const payload = new FormData(this.form); // Preserve app-added line properties and file uploads.
      payload.set('id', String(this.variant.id)); payload.set('quantity', String(quantityFor(this.quantity.value, this.variant)));
      const surface = document.querySelector('cart-drawer') || document.querySelector('cart-notification');
      if (surface?.getSectionsToRender) {
        payload.set('sections', surface.getSectionsToRender().map(section => section.id).join(','));
        payload.set('sections_url', location.pathname);
        surface.setActiveElement?.(document.activeElement);
      }
      this.busy = true; this.buying = event.submitter === this.buy;
      this.resetFeedback(); this.syncControls(); this.say(this.buying ? 'Preparing checkout…' : 'Adding to your cart…');
      try {
        const response = await fetch(this.root + 'cart/add.js', { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json' }, body: payload });
        let result;
        try { result = await response.json(); } catch { throw Error('Could not confirm the cart update. Check your bag before trying again.'); }
        if (!response.ok) throw Error(typeof result?.description === 'string' ? result.description : 'This option could not be added. Please try again.');
        this.feedback = 'added'; this.add.classList.add('is-added'); this.say('Added to your cart.');
        void this.refreshCounter().catch(() => {});
        if (this.buying && this.isConnected) {
          const checkout = new URL(this.data.routes?.checkout || this.root + 'checkout', location.origin);
          if (checkout.origin === location.origin && /\/checkout\/?$/.test(checkout.pathname)) location.assign(checkout.href);
        } else if (surface?.renderContents && result?.sections) {
          try { const update = surface.renderContents({ ...result, id: result.id || result.items?.[0]?.id }); Promise.resolve(update).catch(() => {}); } catch { /* Cart success must not depend on drawer rendering. */ }
        }
        this.resetTimer = setTimeout(() => { if (this.isConnected) { this.resetFeedback(); this.syncControls(); } }, 2400);
      } catch (error) {
        this.feedback = 'error'; this.say(error.message || 'Could not add this item. Please try again.');
      } finally {
        this.busy = false; this.buying = false;
        if (this.isConnected) this.syncControls();
      }
    }
    disconnectedCallback() { this.abort?.abort(); this.abort = null; clearTimeout(this.resetTimer); this.touch = null; }
  });
})();
