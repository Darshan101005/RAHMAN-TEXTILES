const fs = require('node:fs');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const postcss = require('postcss');
const directory = process.env.RL_SERVED_DIR;
const source = fs.readFileSync(directory ? `${directory}/rahman-landing.js` : 'assets/rahman-landing.js', 'utf8');
const css = fs.readFileSync(directory ? `${directory}/rahman-landing.css` : 'assets/rahman-landing.css', 'utf8');

function setup({ reduced = false, motionAPIs = true } = {}) {
  const dom = new JSDOM('<!doctype html><html lang="en"><head><title>Rahman Textiles</title></head><body><rahman-landing></rahman-landing></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/' });
  const w = dom.window;
  const root = w.document.querySelector('rahman-landing');
  const observers = [], animations = [], timers = new Map(), frames = new Map();
  let timerId = 0;
  const reduce = new w.EventTarget();
  reduce.matches = reduced;
  reduce.set = (value) => { reduce.matches = value; reduce.dispatchEvent(new w.Event('change')); };
  const mobile = new w.EventTarget();
  mobile.matches = false;
  w.matchMedia = (query) => query.includes('prefers-reduced-motion') ? reduce : mobile;
  w.ResizeObserver = class { observe() {} disconnect() {} };
  w.setInterval = (callback) => { timers.set(++timerId, callback); return timerId; };
  w.clearInterval = (id) => timers.delete(id);
  w.requestAnimationFrame = (callback) => { frames.set(++timerId, callback); return timerId; };
  w.cancelAnimationFrame = (id) => frames.delete(id);
  w.HTMLDialogElement.prototype.showModal = function() { this.open = true; this.querySelector('button')?.focus(); };
  w.HTMLDialogElement.prototype.close = function() { this.open = false; };
  if (motionAPIs) {
    w.IntersectionObserver = class {
      constructor(callback, options) { this.callback = callback; this.options = options; this.targets = new Set(); observers.push(this); }
      observe(target) { this.targets.add(target); }
      unobserve(target) { this.targets.delete(target); }
      disconnect() { this.targets.clear(); }
      emit(target, isIntersecting = true) { if (this.targets.has(target)) this.callback([{ target, isIntersecting }]); }
    };
    w.Element.prototype.animate = function(frames, options) {
      const animation = { element: this, frames, options, cancelled: false, cancel() { this.cancelled = true; this.oncancel?.(); }, finish() { this.onfinish?.(); } };
      animations.push(animation);
      return animation;
    };
  }
  root.storeData = {collections:[{title:'Sarees', url:'/collections/sarees',image:'/main.jpg',thumbnail:'/small.jpg',products:[{title:'One',url:'/products/one',image:'/one.jpg'},{title:'Two',url:'/products/two',image:'/two.jpg'}],details:['/detail.jpg']}]};
  w.eval(source);
  const $ = (selector) => root.querySelector(selector);
  return { dom, w, root, $, observers, animations, timers, frames, reduce, flushFrames() { const pending = [...frames.values()]; frames.clear(); pending.forEach((callback) => callback()); }, pointer(target, type = 'mouse') { const event = new w.MouseEvent('pointermove', { bubbles: true, clientX: 180, clientY: 70 }); Object.defineProperty(event, 'pointerType', { value: type }); target.dispatchEvent(event); }, intersect(target, visible = true) { observers.forEach((observer) => observer.emit(target, visible)); } };
}

const page = setup();
const { $, root, animations, timers } = page;
assert.equal(root.querySelectorAll('[data-section]').length, 19);
assert.equal(animations.length, 0, 'No off-screen entrance animations run before intersection');
const header = $('.rl-header');
assert.equal($('.rl-marquee-group span').textContent,'Sarees');
assert.equal($('.rl-brand-logo img').getAttribute('src'),'/small.jpg');
assert.deepEqual([...root.querySelectorAll('.rl-feature-thumbnails img')].map(i=>i.getAttribute('src')), ['/one.jpg','/two.jpg','/detail.jpg','/main.jpg']);
let compact = false;
for(const y of [0,179,180,179,180,181,179,121,120,121,179,180,500,0]) {
  page.w.scrollY=y;
  page.w.dispatchEvent(new page.w.Event('scroll'));
  compact = compact ? y>120 : y>=180;
  assert.equal(header.classList.contains('is-compact'),compact);
  assert.equal($('.rl-header-nav').inert || false,compact);
}
const heading = $('.rl-heading-row');
page.intersect(heading);
assert.equal(animations.filter((a) => a.element === heading).length, 1);
page.intersect(heading);
assert.equal(animations.filter((a) => a.element === heading).length, 1, 'Scroll reveals run once');
assert.equal(heading.style.opacity, '', 'No persistent hidden style is written');
const hero = $('[data-slideshow=hero]');
const heroTitle = () => hero.querySelector('[data-slide]:not([hidden]) h1').textContent;
const titleBefore = heroTitle();
[...timers.values()].forEach((tick) => tick());
assert.equal(heroTitle(), titleBefore, 'Autoplay waits while the slideshow is off-screen');
page.intersect(hero);
const slideAnimations = animations.filter(a=>a.element===hero);
assert.equal(slideAnimations.length,1);
assert.equal(slideAnimations[0].options.duration,1050);
page.intersect(hero,false);
page.intersect(hero);
assert.equal(animations.filter(a=>a.element===hero).length,1);
assert(hero.classList.contains('rl-in-view'), 'Gloss starts when the hero is visible');
[...timers.values()].forEach((tick) => tick());
assert.notEqual(heroTitle(), titleBefore, 'Visible slideshow advances');
assert(animations.some(a=>a.element.classList.contains("rl-slide-background")));
page.intersect(hero, false);
const hiddenTitle = heroTitle();
[...timers.values()].forEach((tick) => tick());
assert.equal(heroTitle(), hiddenTitle, 'Off-screen slideshow pauses');
assert(!hero.classList.contains('rl-in-view'), 'Gloss pauses outside the viewport');

const banner = $('.rl-promo-banner');
banner.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200 });
page.pointer(banner);
page.pointer(banner);
assert.equal(page.frames.size, 1, 'Pointer motion is throttled to one animation frame');
page.flushFrames();
assert.equal(banner.style.getPropertyValue('--rl-pointer-x'), '90.0%');
assert.equal(banner.style.getPropertyValue('--rl-tilt-y'), '2.80deg');
assert(banner.classList.contains('rl-pointer-active'));
page.w.dispatchEvent(new page.w.Event('scroll'));
assert.equal(banner.style.getPropertyValue('--rl-tilt-y'), '');
page.pointer(banner, 'touch');
assert.equal(page.frames.size, 0, 'Native touch scrolling does not trigger tilt');
const beforePause = animations.length;
$('[data-effects-toggle]').click();
assert(root.classList.contains('rl-effects-paused'));
assert.equal($('[data-effects-toggle]').getAttribute('aria-pressed'), 'true');
$('[data-slide-next]').click();
assert.equal(animations.length, beforePause, 'Pause effects stops JS motion while controls still work');
page.intersect(hero);
const manuallyPausedTitle = heroTitle();
[...timers.values()].forEach((tick) => tick());
assert.equal(heroTitle(), manuallyPausedTitle, 'Pause effects also pauses slideshow autoplay');
$('[data-effects-toggle]').click();
assert(!root.classList.contains('rl-effects-paused'));
assert.equal($('[data-effects-toggle]').getAttribute('aria-pressed'), 'false');

page.intersect($('.rl-product-track'));
assert(animations.some((a) => a.element === $('.rl-product-track')));
$('[data-feature="1"]').click();
assert(animations.some((a) => a.element === $('#rl-feature-panel')));
$('[data-testimonial-next]').click();
assert(animations.some((a) => a.element === $('[data-testimonial-copy]')));
$('[data-open-offers]').click();
assert($('#rl-offers-dialog').open);
assert(animations.some((a) => a.element === $('#rl-offers-dialog')), 'Dialog animates with focus already inside');
$('#rl-offers-dialog [data-close-dialog]').click();

const focusedCard = $('.rl-category');
page.intersect($('.rl-category-track'));
focusedCard.focus();
assert(animations.filter((a) => a.element === $(".rl-category-track")).every((a) => a.cancelled), 'Focused links are immediately visible');
page.reduce.set(true);
assert(animations.every((a) => a.cancelled), 'Changing to reduced motion cancels all active animations');
assert.equal($('[data-autoplay]').getAttribute('aria-label'), 'Play slideshow');
const countAtReduce = animations.length;
$('[data-feature="2"]').click();
$('[data-testimonial-prev]').click();
assert.equal(animations.length, countAtReduce, 'Manual interactions work without motion when reduced');
page.intersect(hero);
const reducedTitle = heroTitle();
[...timers.values()].forEach((tick) => tick());
assert.equal(heroTitle(), reducedTitle);
$('[data-slide-next]').click();
assert.notEqual(heroTitle(), reducedTitle, 'Manual slide navigation remains available');
page.reduce.set(false);
page.intersect($('.rl-approach'));
assert(animations.length > countAtReduce, 'Re-enabling motion observes new sections');
root.remove();
assert(page.observers.every((observer) => observer.targets.size === 0), 'Observers disconnect on section unload');
assert.equal(timers.size, 0, 'Timers are cleared on section unload');
assert.equal(page.frames.size, 0, 'Pointer frames are cleared on section unload');
assert(animations.every((a) => a.cancelled));
page.w.document.body.append(root);
assert.equal(root.querySelectorAll('[data-section]').length, 19, 'Theme Editor reconnection renders one page');
assert.equal(timers.size, 1, 'Theme Editor reconnection creates only one autoplay timer');
page.dom.window.close();

const reducedPage = setup({ reduced: true });
reducedPage.intersect(reducedPage.$('[data-slideshow=hero]'));
reducedPage.$('[data-slide-next]').click();
assert.equal(reducedPage.animations.length, 0, 'Initial reduced-motion preference is honored');
assert.equal(reducedPage.$('[data-autoplay]').getAttribute('aria-label'), 'Play slideshow');
reducedPage.dom.window.close();
const fallback = setup({ motionAPIs: false });
assert.equal(fallback.root.querySelectorAll('[data-section]').length, 19);
fallback.$('[data-feature="1"]').click();
assert.equal(fallback.$('[data-feature="1"]').getAttribute('aria-selected'), 'true');
assert.equal(fallback.animations.length, 0, 'Unsupported motion APIs leave a functional page');
fallback.dom.window.close();

const tree = postcss.parse(css);
const rootRule = tree.nodes.find((node) => node.type === 'rule' && node.selector === ':root');
const token = (name) => rootRule.nodes.find((node) => node.prop === name).value;
assert.equal(token('--rl-burgundy'), '#7b203f');
const logo = tree.nodes.find((node) => node.type === 'rule' && node.selector === '.rl-logo-image');
assert.equal(logo.nodes.find((node) => node.prop === 'background').value, 'transparent', 'Logo has no background box');
assert.equal(logo.nodes.find((node) => node.prop === 'padding').value, '0', 'Logo has no padded frame');
function luminance(hex) {
  const linear = hex.match(/[a-f\d]{2}/gi).map((channel) => parseInt(channel, 16) / 255).map((channel) => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
  return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
}
function contrast(a, b) { const values = [luminance(a), luminance(b)].sort((a,b) => b-a); return (values[0] + .05) / (values[1] + .05); }
for (const [fg,bg] of [['--rl-ivory','--rl-burgundy'],['--rl-burgundy','--rl-ivory'],['--rl-wine','--rl-champagne'],['--rl-gold-light','--rl-burgundy']]) assert(contrast(token(fg),token(bg)) >= 4.5, `Text contrast: ${fg} on ${bg}`);
for (const burgundy of ['#923351','#9a3b59','#8c294b','#882947']) assert(contrast('#fffaf4', burgundy) >= 4.5, 'Ivory copy on glossy burgundy');
assert(tree.nodes.some((node) => node.type === 'atrule' && /prefers-reduced-motion:reduce/.test(node.params) && node.toString().includes('animation:none!important')));
console.log('PASS: viewport reveals, layered slides, off-screen autoplay pause, product/tab transitions, focused controls, live/initial reduced motion, API fallback, editor unload/reconnect cleanup, and main palette text contrast.');
console.log('These are DOM/state and static CSS checks, not browser rendering or device performance tests.');
