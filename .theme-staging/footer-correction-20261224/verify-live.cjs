const fs=require('node:fs'),assert=require('node:assert/strict'),{JSDOM}=require('../landing-validation/node_modules/jsdom');
const base='https://d9r1p5-8z.myshopify.com',cookies=new Map(),out='.theme-staging/footer-correction-served';
async function req(path,options={},depth=0){assert(depth<8);const url=new URL(path,base);assert.equal(url.origin,base);const r=await fetch(url,{...options,redirect:'manual',headers:{...options.headers,Cookie:[...cookies].map(([k,v])=>`${k}=${v}`).join('; ')},signal:AbortSignal.timeout(20000)});for(const c of r.headers.getSetCookie()){const p=c.split(';')[0],i=p.indexOf('=');cookies.set(p.slice(0,i),p.slice(i+1));}if([301,302,303].includes(r.status))return req(new URL(r.headers.get('location'),url).href,{},depth+1);return r;}
(async()=>{
 fs.mkdirSync(out,{recursive:true});await req('/');await req('/password',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({form_type:'storefront_password',utf8:'\u2713',password:process.env.RT_STORE_PASSWORD,return_to:'/'}).toString()});
 const assets=new Map();let signature;
 for(const [name,path] of [['home','/'],['contact','/pages/contact'],['cart','/cart'],['all','/collections/all'],['collections','/collections'],['wishlist','/search?view=wishlist']]){
  const r=await req(path);assert.equal(r.status,200);const html=await r.text();assert(!html.includes('Liquid error'));fs.writeFileSync(out+'/'+name+'.html',html);const dom=new JSDOM(html,{url:base+path}),d=dom.window.document;assert(!d.querySelector('form[action="/password"]'));
  const container=name==='home'?d.querySelector('[data-rl-footer]').content:d.body;const footer=container.querySelector('rahman-site-footer');assert(footer);assert(!footer.querySelector('.rt-footer-wordmark'));assert(footer.querySelector('.rt-footer-logo'));assert(footer.querySelector('.rt-footer-logo-placeholder')||footer.querySelector('.rt-footer-logo img'));assert.equal(footer.querySelectorAll('form').length,1);assert(footer.querySelector('input[name="form_type"][value=customer]'));assert.equal(footer.querySelectorAll('.rt-site-footer-menu').length,3);
  const links=[...footer.querySelectorAll('a')].map(n=>[n.getAttribute('href'),n.textContent.trim()]);if(signature)assert.deepEqual(links,signature);else signature=links;
  if(name!=='home'){
   const header=d.querySelector('.rt-store-header');assert(header.lastElementChild.classList.contains('header__icons'));assert.equal(header.querySelectorAll('shopify-account .svg-wrapper svg circle').length,1);assert(header.querySelector('.rt-wishlist-badge').hidden);
  }
  if(name==='contact'){
   assert(d.querySelector('.rt-contact-layout').firstElementChild.classList.contains('rt-contact-sidebar'));const store=d.querySelector('.rt-contact-store');assert.equal(store.querySelector('h3').textContent,'Visit Our Store');assert(!store.querySelector('a'));assert(!store.textContent.includes('No. 5'));assert(!store.textContent.includes('Find Our Store'));assert(!store.querySelector('.rt-store-map>div'));assert.equal(new URL(store.querySelector('iframe').src).searchParams.get('cid'),'3211020032117378424');assert(d.querySelector('#ContactForm'));
  }
  for(const file of ['rahman-shell.css','rahman-commerce.css','rahman-shell.js','rahman-landing.js']){const tag=d.querySelector(file.endsWith('.css')?`link[href*="${file}"]`:`script[src*="${file}"]`);if(tag)assets.set(file,new URL(tag.getAttribute('href')||tag.getAttribute('src'),base));}
  console.log(JSON.stringify({path,status:r.status,compactSharedFooter:true,rightLogoArea:true,contactSidebar:name==='contact'?'left with map only':undefined}));dom.window.close();
 }
 for(const [file,url] of assets){const r=await fetch(url,{signal:AbortSignal.timeout(20000)});assert.equal(r.status,200);fs.writeFileSync(out+'/'+file,await r.text());console.log('PASS served asset: '+file);}
 console.log('PASS: live shared footer/logo area, native newsletter form, right-side header DOM order and left contact card with only Visit Our Store/map. No forms submitted.');
})().catch(error=>{console.error(error);process.exitCode=1});
