/* Native touch scrolling with optional, keyboard-accessible category controls. */
(() => {
  if (customElements.get('rahman-category-row')) return;
  class RahmanCategoryRow extends HTMLElement {
    connectedCallback() {
      if (this.abort) return;
      const track = this.querySelector('[data-category-track]');
      const previous = this.querySelector('[data-category-prev]');
      const next = this.querySelector('[data-category-next]');
      const controls = this.querySelector('[data-category-controls]');
      if (!track || !previous || !next || !controls) return;
      this.abort = new AbortController();
      const on = (element, type, handler, options = {}) => element.addEventListener(type, handler, { ...options, signal: this.abort.signal });
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      const behavior = () => reduced.matches ? 'auto' : 'smooth';
      const update = () => {
        const max = Math.max(0, track.scrollWidth - track.clientWidth);
        controls.hidden = max <= 2;
        previous.disabled = track.scrollLeft <= 2;
        next.disabled = track.scrollLeft >= max - 2;
      };
      const move = (direction) => {
        const width = track.firstElementChild?.getBoundingClientRect().width || 100;
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        track.scrollBy({ left: direction * (width + gap), behavior: behavior() });
      };
      on(previous, 'click', () => move(-1));
      on(next, 'click', () => move(1));
      on(track, 'scroll', update, { passive: true });
      on(track, 'keydown', (event) => {
        if (event.target !== track || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
        event.preventDefault();
        if (event.key === 'Home' || event.key === 'End') track.scrollTo({ left: event.key === 'Home' ? 0 : track.scrollWidth, behavior: behavior() });
        else move(event.key === 'ArrowRight' ? 1 : -1);
      });
      if ('ResizeObserver' in window) {
        this.resize = new ResizeObserver(update);
        this.resize.observe(track);
      } else on(window, 'resize', update);
      update();
    }
    disconnectedCallback() {
      this.abort?.abort();
      this.resize?.disconnect();
      this.abort = null;
      this.resize = null;
    }
  }
  customElements.define('rahman-category-row', RahmanCategoryRow);
})();
