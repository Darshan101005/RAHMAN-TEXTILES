/* Shared footer and progressive enhancement for Shopify's native sort forms. */
(() => {
  'use strict';
  if (!customElements.get('rahman-site-footer')) {
    customElements.define('rahman-site-footer', class extends HTMLElement {
      connectedCallback() {
        if (this.abort) return;
        this.abort = new AbortController();
        const mobile = matchMedia('(max-width: 767px)');
        const update = () => this.querySelectorAll('.rt-site-footer-menu').forEach(menu => { menu.open = !mobile.matches; });
        mobile.addEventListener('change', update);
        this.cleanup = () => mobile.removeEventListener('change', update);
        this.addEventListener('click', event => { if (event.target.closest('.rt-site-footer-menu summary') && !mobile.matches) event.preventDefault(); }, {signal:this.abort.signal});
        update();
      }
      disconnectedCallback() { this.abort?.abort(); this.abort = null; this.cleanup?.(); }
    });
  }
  let sequence = 0;
  if (customElements.get('rahman-sort')) return;
  customElements.define('rahman-sort', class extends HTMLElement {
    connectedCallback() {
      if (this.abort) return;
      this.select = this.querySelector('select[name="sort_by"]');
      if (!this.select) return;
      this.abort = new AbortController();
      const on = (element, type, callback) => element.addEventListener(type, callback, {signal:this.abort.signal});
      this.classList.add('rt-sort');
      const id = `rt-sort-${++sequence}`;
      const label = this.select.labels?.[0]?.textContent.trim() || 'Sort by';
      this.trigger = document.createElement('button');
      this.trigger.type = 'button';
      this.trigger.className = 'rt-sort-trigger';
      this.trigger.setAttribute('role','combobox');
      this.trigger.setAttribute('aria-haspopup','listbox');
      this.trigger.setAttribute('aria-expanded','false');
      this.trigger.setAttribute('aria-controls',id);
      this.trigger.innerHTML = '<span></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
      this.list = document.createElement('ul');
      this.list.id = id;
      this.list.className = 'rt-sort-options';
      this.list.setAttribute('role','listbox');
      this.list.setAttribute('aria-label',label);
      this.list.hidden = true;
      this.options = [...this.select.options].map(option => {
        const item = document.createElement('li');
        item.setAttribute('role','option');
        item.tabIndex = -1;
        item.dataset.value = option.value;
        item.textContent = option.textContent.trim();
        item.setAttribute('aria-disabled',String(option.disabled));
        this.list.append(item);
        on(item,'click',() => this.choose(item));
        return item;
      });
      this.append(this.trigger,this.list);
      this.select.classList.add('rt-sort-native');
      this.originalTabIndex = this.select.getAttribute('tabindex');
      this.select.tabIndex = -1;
      this.select.setAttribute('aria-hidden','true');
      this.update = () => {
        const current = this.select.selectedOptions[0];
        this.trigger.querySelector('span').textContent = current?.textContent.trim() || label;
        this.trigger.setAttribute('aria-label',`${label} ${current?.textContent.trim() || ''}`);
        this.options.forEach(option => option.setAttribute('aria-selected',String(option.dataset.value === this.select.value)));
      };
      this.update();
      on(this.select,'change',this.update);
      on(this.trigger,'click',() => this.list.hidden ? this.open() : this.close());
      [...(this.select.labels || [])].forEach(node => on(node,'click',event => { event.preventDefault(); this.trigger.focus(); this.open(); }));
      on(this,'keydown',event => this.keydown(event));
      on(document,'click',event => { if (!this.contains(event.target) && ![...(this.select.labels || [])].some(label => label.contains(event.target))) this.close(false); });
      on(this,'focusout',event => { if (!this.contains(event.relatedTarget)) this.close(false); });
    }
    open(last = false) {
      document.querySelectorAll('rahman-sort').forEach(element => { if (element !== this) element.close?.(false); });
      this.list.hidden = false;
      this.trigger.setAttribute('aria-expanded','true');
      const enabled = this.options.filter(item => item.getAttribute('aria-disabled') !== 'true');
      const selected = enabled.find(item => item.dataset.value === this.select.value);
      (last ? enabled.at(-1) : selected || enabled[0])?.focus();
    }
    close(focus = true) {
      if (!this.list || this.list.hidden) return;
      this.list.hidden = true;
      this.trigger.setAttribute('aria-expanded','false');
      if (focus) this.trigger.focus();
    }
    choose(item) {
      if (item.getAttribute('aria-disabled') === 'true') return;
      const changed = this.select.value !== item.dataset.value;
      this.select.value = item.dataset.value;
      this.update();
      this.close();
      if (changed) {
        // The native select remains the form value. Dawn listens for bubbling input events.
        this.select.dispatchEvent(new Event('input',{bubbles:true}));
        this.select.dispatchEvent(new Event('change',{bubbles:true}));
      }
    }
    keydown(event) {
      const enabled = this.options.filter(item => item.getAttribute('aria-disabled') !== 'true');
      const index = enabled.indexOf(document.activeElement);
      if (event.key === 'Escape' && !this.list.hidden) { event.preventDefault(); event.stopPropagation(); this.close(); return; }
      if (event.key === 'Tab') { this.close(false); return; }
      if (['ArrowDown','ArrowUp','Home','End'].includes(event.key)) {
        event.preventDefault();
        if (this.list.hidden) { this.open(event.key === 'End'); return; }
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length;
        enabled[next]?.focus();
      } else if (event.target !== this.trigger && ['Enter',' '].includes(event.key)) { event.preventDefault(); const item=event.target.closest('[role="option"]'); if (item) this.choose(item); }
      else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !this.list.hidden) {
        const ordered = [...enabled.slice(index+1),...enabled.slice(0,index+1)];
        ordered.find(item => item.textContent.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()))?.focus();
      }
    }
    disconnectedCallback() {
      this.abort?.abort(); this.abort = null;
      this.trigger?.remove(); this.list?.remove();
      this.select?.classList.remove('rt-sort-native');
      this.select?.removeAttribute('aria-hidden');
      if (this.select) { if (this.originalTabIndex === null) this.select.removeAttribute('tabindex'); else this.select.setAttribute('tabindex',this.originalTabIndex); }
    }
  });
})();
