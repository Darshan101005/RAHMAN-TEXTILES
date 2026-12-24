const fs=require('node:fs'),assert=require('node:assert/strict'),{JSDOM}=require('../landing-validation/node_modules/jsdom');
const base='https://d9r1p5-8z.myshopify.com',cookies=new Map(),out='.theme-staging/bag-header-served';
async function req(path,options={},depth=0){assert(depth<8);const url=new URL(path,base);assert.equal(url.origin,base);const r=await fetch(url,{...options,redirect:'manual',headers:{...options.headers,Cookie:[...cookies].map(([k,v])=>`${k}=${v}`).join('; ')},signal:AbortSignal.timeout(20000)});for(const c of r.headers.getSetCookie()){const p=c.split(';')[0],i=p.indexOf('=');cookies.set(p.slice(0,i),p.slice(i+1));}if([301,302,303].includes(r.status))return req(new URL(r.headers.get('location'),url).href,{},depth+1);return r;}
const api=async(path,body)=>{const r=await req(path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});const json=await r.json();assert(r.ok,JSON.stringify(json));return json;};
(async()=>{
 fs.mkdirSync(out,{recursive:true});await req('/');await req('/password',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({form_type:'storefront_password',utf8:'\u2713',password:process.env.RT_STORE_PASSWORD,return_to:'/'}).toString()});
 const assets=new Map();
 for(const [name,path] of [['home','/'],['cart','/cart'],['contact','/pages/contact'],['all','/collections/all'],['collections','/collections'],['wishlist','/search?view=wishlist']]){
  const r=await req(path);assert.equal(r.status,200);const html=await r.text();assert(!html.includes('Liquid error'));fs.writeFileSync(out+'/'+name+'.html',html);const dom=new JSDOM(html,{url:base+path}),d=dom.window.document;assert(!d.querySelector('form[action="/password"]'));
  const footer=name==='home'?d.querySelector('[data-rl-footer]').content:d.body;
  assert(footer.querySelector('a[href="https://wa.me/919566418243"]'));assert(footer.textContent.includes('Kottaimedu'));assert(footer.textContent.includes('606202'));
  if(name!=='home'){
   const heart=d.querySelector('.header__icons .rt-header-wishlist');assert(heart.querySelector('svg'));assert(heart.querySelector('.rt-wishlist-badge').hidden);assert.equal(heart.querySelector('.rt-wishlist-badge').textContent,'');assert(!d.querySelector('#cart-icon-bubble .cart-count-bubble'));
   assert.equal(d.querySelectorAll('.rt-header-search').length,1);assert.equal(d.querySelectorAll('.header__search').length,0);
   const labels=[...d.querySelectorAll('.header__inline-menu>ul>li')].map(n=>n.textContent.trim());assert(labels.includes('Collection'));assert(labels.includes('Help'));assert(!labels.includes('Catalog'));assert(!labels.includes('Contact'));
  }
  if(name==='contact'){const map=d.querySelector('.rt-store-map iframe');assert(map);assert(new URL(map.src).searchParams.get('q').includes('Kottaimedu'));assert(d.querySelector('#ContactForm'));}
  if(name==='cart'){assert.equal(d.querySelector('h1').textContent,'Your Bag');assert(d.querySelector('.rt-bag-layout'));assert(d.querySelector('rahman-bag-actions'));assert(d.querySelector('.rt-bag-receipt-heading'));assert(d.querySelector('rahman-bag-recommendations'));}
  for(const file of ['rahman-bag.css','rahman-bag.js','rahman-commerce.css','rahman-wishlist.js','rahman-shell.css','rahman-landing.js']){const tag=d.querySelector(file.endsWith('.css')?`link[href*="${file}"]`:`script[src*="${file}"]`);if(tag)assets.set(file,new URL(tag.getAttribute('href')||tag.getAttribute('src'),base));}
  console.log(JSON.stringify({path,status:r.status,newAddress:true,whatsappFooter:true,map:!!d.querySelector('.rt-store-map'),headerSearch:name==='home'?'dynamic homepage':!!d.querySelector('.rt-header-search')}));dom.window.close();
 }
 for(const [file,url] of assets){const r=await fetch(url,{signal:AbortSignal.timeout(20000)});assert.equal(r.status,200);fs.writeFileSync(out+'/'+file,await r.text());console.log('PASS served asset: '+file);}
 // A fresh cookie jar isolates these cart checks from customer/browser carts.
 const start=await api('/cart.js');assert.equal(start.item_count,0,'Guest cart must start empty');
 const feed=await api('/products.json?limit=10');const product=feed.products.find(p=>p.variants.some(v=>v.available));
 if(product){const p=await api('/products/'+product.handle+'.js');if(!p.requires_selling_plan){const variant=p.variants.find(v=>v.available);const quantity=Math.max(1,variant.quantity_rule?.min||1);let added=false;
  try{
   await api('/cart/add.js',{items:[{id:variant.id,quantity}]});added=true;
   const cart=await api('/cart.js');assert.equal(cart.item_count,quantity);
   const r=await req('/cart');const html=await r.text();assert(!html.includes('Liquid error'));fs.writeFileSync(out+'/cart-populated.html',html);const dom=new JSDOM(html),d=dom.window.document;
   assert(d.querySelector('.rt-bag-line-actions [data-rt-save-cart]'));assert(d.querySelector('.rt-bag-line-actions cart-remove-button'));assert(d.querySelector('.rt-bag-unit-price'));assert(d.querySelector('#Quantity-1'));assert(d.querySelector('#checkout[form="cart"]'));assert(d.querySelector('.rt-bag-receipt .totals__total-value'));assert.equal(d.querySelector('#cart-icon-bubble .cart-count-bubble span[aria-hidden=true]').textContent.trim(),String(quantity));
   const removed=await api('/cart/change.js',{id:cart.items[0].key,quantity:0});assert.equal(removed.item_count,0);console.log('PASS: isolated guest cart add, populated product row, wishlist/remove controls, actual receipt, checkout form, nonzero header badge, and exact-line removal. No order or checkout submitted.');dom.window.close();
  }finally{if(added){const cleared=await api('/cart/clear.js',{});assert.equal(cleared.item_count,0);console.log('Guest test cart cleared.');}}
 }}
 console.log('PASS: served pages and assets match the requested header, address, map and bag changes.');
})().catch(error=>{console.error(error);process.exitCode=1});
