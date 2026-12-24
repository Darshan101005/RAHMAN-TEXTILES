/* Presentation and merchandising around Shopify's native cart, quantity and checkout controls. */
(() => {
  'use strict';
  const config = JSON.parse(document.getElementById('rt-commerce-config')?.textContent || '{}');
  const root = (config.root || '/').replace(/\/?$/, '/');
  const cartUrl = config.cart || root + 'cart';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const money = cents => new Intl.NumberFormat(document.documentElement.lang || 'en-IN',{style:'currency',currency:config.currency || 'INR'}).format(cents/100);
  const safeImage = value => { try { const url = new URL(value,location.origin); return value && url.protocol === 'https:' ? url.href : ''; } catch { return ''; } };
  async function api(path, body, signal) {
    const response = await fetch(root+path,{method:body?'POST':'GET',credentials:'same-origin',headers:{Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),...(signal?{signal}:{})});
    const result = await response.json();
    if (!response.ok) throw Error(typeof result.description === 'string' ? result.description : 'Shopify could not update your bag. Please try again.');
    return result;
  }
  async function waitForQuantities() {
    const CartItems = customElements.get('cart-items');
    document.querySelectorAll('cart-items').forEach(element => element.debouncedOnChange?.flush?.());
    const failures = CartItems?.failedQuantitySaves;
    while (CartItems?.pendingQuantitySaves?.size) await Promise.all([...CartItems.pendingQuantitySaves]);
    if (CartItems && failures !== CartItems.failedQuantitySaves) throw Error('Please check the quantity message on your item before trying again.');
  }
  if (!customElements.get('rahman-bag')) customElements.define('rahman-bag',class extends HTMLElement {
    connectedCallback() {
      if (this.unsubscribe) return;
      if (typeof subscribe === 'function' && typeof PUB_SUB_EVENTS !== 'undefined') this.unsubscribe = subscribe(PUB_SUB_EVENTS.cartUpdate, event => {
        const cart = event.cartData;
        if (!cart || typeof cart.item_count !== 'number') return;
        this.querySelectorAll('[data-rt-bag-count]').forEach(node => { node.textContent = `${cart.item_count} ${cart.item_count===1?'item':'items'}`; });
      });
    }
    disconnectedCallback() { this.unsubscribe?.(); this.unsubscribe=null; }
  });
  if (!customElements.get('rahman-bag-actions')) customElements.define('rahman-bag-actions',class extends HTMLElement {
    connectedCallback() {
      if (this.abort) return;
      this.abort = new AbortController();
      const form = this.querySelector('form');
      form.addEventListener('submit',async event => {
        event.preventDefault();
        if (this.busy || !form.reportValidity()) return;
        const input=form.querySelector('input[name="discount"]'),button=form.querySelector('button'),status=form.querySelector('[role=status]');
        const code=input.value.trim();
        if (!code) return;
        this.busy=true;button.disabled=true;button.setAttribute('aria-busy','true');status.textContent='Checking your code…';
        try {
          await waitForQuantities();
          const current=await api('cart.js');
          const existing=(current.discount_codes || []).map(item=>item.code).filter(Boolean);
          const codes=[...new Set([...existing,code])];
          const updated=await api('cart/update.js',{discount:codes.join(',')});
          const applied=(updated.discount_codes || []).some(item=>item.code.toLowerCase()===code.toLowerCase() && item.applicable);
          const application=[...(updated.cart_level_discount_applications || []),...(updated.items || []).flatMap(item=>item.line_level_discount_allocations || [])].some(item=>(item.title || item.discount_application?.title || '').toLowerCase()===code.toLowerCase());
          if (applied || application) { status.textContent='Code applied. Updating your bag…'; location.assign(cartUrl); }
          else status.textContent='This code is not applicable to your bag. Please check the code and its conditions.';
        } catch(error) { status.textContent=error.message || 'Your code could not be checked. Please try again.'; }
        finally { this.busy=false;button.disabled=false;button.removeAttribute('aria-busy'); }
      },{signal:this.abort.signal});
    }
    disconnectedCallback() { this.abort?.abort();this.abort=null; }
  });
  function productCard(product) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(product.handle || '')) return '';
    const url=root+'products/'+encodeURIComponent(product.handle);
    const variants=(product.variants || []).filter(variant=>variant.available);
    const variant=variants[0];
    if (!variant) return '';
    const image=safeImage(product.featured_image || product.images?.[0]);
    const simple=product.variants.length===1 && !product.requires_selling_plan;
    return `<li class="rt-bag-recommendation-card"><a class="rt-bag-recommendation-image" href="${escape(url)}">${image?`<img src="${escape(image)}" alt="${escape(product.title)}" width="600" height="450" loading="lazy">`:''}</a><div><h3><a href="${escape(url)}">${escape(product.title)}</a></h3><p>${escape(money(product.price))}</p>${simple?`<form action="${root}cart/add" method="post"><input type="hidden" name="id" value="${variant.id}"><input type="hidden" name="quantity" value="${Math.max(1,variant.quantity_rule?.min || 1)}"><button type="submit" data-rt-bag-quick-add aria-label="Add ${escape(product.title)} to your bag">Quick Add <span aria-hidden="true">＋</span></button></form>`:`<a class="rt-bag-choose" href="${escape(url)}">Choose Options <span aria-hidden="true">＋</span></a>`}</div></li>`;
  }
  if (!customElements.get('rahman-bag-recommendations')) customElements.define('rahman-bag-recommendations',class extends HTMLElement {
    connectedCallback() {
      if (this.abort) return;
      this.abort = new AbortController();
      this.addEventListener('submit',async event => {
        const form=event.target.closest('form');
        if (!form?.querySelector('[data-rt-bag-quick-add]')) return;
        event.preventDefault();if(this.busy)return;
        const button=form.querySelector('button'),status=this.querySelector('[role=status]');
        this.busy=true;button.disabled=true;status.textContent='Adding to your bag…';
        try {
          await waitForQuantities();
          const variantId=Number(form.querySelector('[name=id]').value),quantity=Number(form.querySelector('[name=quantity]').value);
          if (!Number.isSafeInteger(variantId) || variantId<1 || !Number.isInteger(quantity) || quantity<1) throw Error('Please open the product to choose your options.');
          await api('cart/add.js',{items:[{id:variantId,quantity}]});
          status.textContent='Added to your bag.';location.assign(cartUrl);
        } catch(error) { status.textContent=error.message || 'This item could not be added. Please try again.'; }
        finally { this.busy=false;button.disabled=false; }
      },{signal:this.abort.signal});
      this.load(this.abort.signal);
    }
    async load(signal) {
      if (!/^\d+$/.test(this.dataset.productId || '')) return;
      try {
        const result=await api(`recommendations/products.json?product_id=${this.dataset.productId}&limit=10&intent=related`,null,signal);
        if (!this.isConnected || signal.aborted) return;
        const inCart=new Set((this.dataset.cartProducts || '').split(','));
        const products=(result.products || []).filter(product=>product.available && !inCart.has(String(product.id))).slice(0,4);
        const markup=products.map(productCard).filter(Boolean).join('');
        if (!markup) return; // The actual published catalog provides the server-rendered fallback.
        this.querySelector('ul').innerHTML=markup;
        this.querySelector('.rt-bag-no-recommendations')?.remove();
      } catch { /* Keep the actual catalog fallback if recommendations are unavailable. */ }
    }
    disconnectedCallback() { this.abort?.abort();this.abort=null; }
  });
})();
