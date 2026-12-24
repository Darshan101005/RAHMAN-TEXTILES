const fs=require('node:fs'),assert=require('node:assert/strict');
const {JSDOM,VirtualConsole}=require('jsdom');
const postcss=require('postcss');
const axe=require('axe-core');
const source=fs.readFileSync(process.env.RT_SERVED ? '.theme-staging/wishlist-cart-contact-served/rahman-wishlist.js' : 'assets/rahman-wishlist.js','utf8');
const key='rahman-textiles:wishlist:v1';
const product={handle:'cotton-kurti',title:'Cotton <Kurti>',featured_image:'https://cdn.shopify.com/kurti.jpg',variants:[{id:101,title:'Small',available:false,price:99900},{id:102,title:'Medium',available:true,price:109900},{id:103,title:'Large',available:true,price:119900}]};
const entry={id:JSON.stringify([102,[],null]),handle:product.handle,variantId:102,title:product.title,variantTitle:'Medium',quantity:1,properties:{},sellingPlan:null,configured:false};
const tick=()=>new Promise(resolve=>setTimeout(resolve,20));
function setup({entries=[],markup='',fetcher,storageFailure=false,raw}={}){
 const dom=new JSDOM(`<!doctype html><html lang="en"><head><title>Wishlist</title></head><body><script id="rt-commerce-config" type="application/json">{"root":"/en/","cart":"/en/cart","catalog":"/en/collections/all","currency":"INR"}</script><main><h1>Your wishlist</h1><a href="/en/cart" class="rt-header-wishlist" aria-label="Wishlist"><span data-rt-wishlist-count>0</span></a><h2>Your favourites</h2>${markup}</main></body></html>`,{url:'https://rahman.test/en/search?view=wishlist',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 const w=dom.window,calls=[];
 w.localStorage.setItem(key,raw===undefined?JSON.stringify(entries):raw);
 if(storageFailure)w.Storage.prototype.setItem=()=>{throw Error('Quota exceeded');};
 w.fetch=async(url,opts)=>{calls.push({url,...opts,body:opts.body?JSON.parse(opts.body):undefined});const result=await (fetcher?fetcher(url,opts):{ok:true,data:product});return {ok:result.ok!==false,json:async()=>result.data};};
 w.eval(source);
 return {dom,w,d:w.document,calls,close:()=>w.close()};
}
const heart='<button type="button" data-rt-wish="cotton-kurti" data-rt-title="Cotton Kurti" hidden>Heart</button>';
(async()=>{
 let t=setup({markup:heart});
 assert.equal(t.d.querySelector('[data-rt-wish]').hidden,false);
 t.d.querySelector('[data-rt-wish]').click();await tick();
 let saved=JSON.parse(t.w.localStorage.getItem(key));assert.equal(saved.length,1);assert.equal(saved[0].variantId,102);assert.equal(t.calls[0].url,'/en/products/cotton-kurti.js');
 assert.equal(t.d.querySelector('[data-rt-wishlist-count]').textContent,'1');assert.equal(t.d.querySelector('[data-rt-wish]').getAttribute('aria-pressed'),'true');
 t.d.querySelector('[data-rt-wish]').click();await tick();assert.equal(JSON.parse(t.w.localStorage.getItem(key)).length,0);
 t.d.querySelector('main').insertAdjacentHTML('beforeend',heart);await tick();assert([...t.d.querySelectorAll('[data-rt-wish]')].every(n=>!n.hidden));t.close();

 t=setup({markup:'<rahman-wishlist></rahman-wishlist>'});await tick();assert(t.d.querySelector('.rt-wishlist-empty'));assert(!t.d.querySelector('[data-rt-move]'));t.close();
 t=setup({raw:'{bad',markup:'<rahman-wishlist></rahman-wishlist>'+heart});await tick();assert(t.d.body.textContent.includes('Your saved list is unavailable'));t.d.querySelector('[data-rt-wish]').click();await tick();assert.equal(t.calls.length,0);assert.equal(t.w.localStorage.getItem(key),'{bad');t.close();

 t=setup({entries:[entry],markup:'<rahman-wishlist></rahman-wishlist>',fetcher:async(url)=>({data:url.endsWith('add.js')?{items:[{}]}:product})});await tick();
 assert.equal(t.d.querySelector('h3').textContent,product.title);assert(!t.d.querySelector('kurti'));
 assert.equal(t.d.querySelector('select').value,'102');assert(t.d.querySelector('option[value="101"]').disabled);
 t.d.querySelector('select').value='103';t.d.querySelector('select').dispatchEvent(new t.w.Event('change',{bubbles:true}));await tick();assert(t.d.querySelector('[data-rt-price]').textContent.includes('1,199'));
 t.d.querySelector('[data-rt-move]').click();t.d.querySelector('[data-rt-move]').click();await tick();
 const adds=t.calls.filter(x=>x.url.endsWith('cart/add.js'));assert.equal(adds.length,1);assert.deepEqual(adds[0].body,{items:[{id:103,quantity:1,properties:{}}]});assert.equal(JSON.parse(t.w.localStorage.getItem(key)).length,0);t.close();

 t=setup({entries:[entry],markup:'<rahman-wishlist></rahman-wishlist>',fetcher:async(url)=>url.endsWith('add.js')?{ok:false,data:{description:'Insufficient inventory'}}:{data:product}});await tick();t.d.querySelector('[data-rt-move]').click();await tick();assert.equal(JSON.parse(t.w.localStorage.getItem(key)).length,1);assert(t.d.querySelector('[role=status]').textContent.includes('Insufficient inventory'));t.close();

 const line={key:'102:exact-line',handle:'cotton-kurti',variant_id:102,product_title:product.title,variant_title:'Medium',image:product.featured_image,quantity:3,properties:{Monogram:'RT',_internal:'keep'},selling_plan_allocation:{selling_plan:{id:44,name:'Monthly'}}};
 const saveButton='<button type="button" data-rt-save-cart="102:exact-line" hidden>Save to wishlist</button>';
 t=setup({markup:saveButton,fetcher:async(url)=>({data:url.endsWith('cart.js')?{items:[line]}:{items:[]}})});
 t.d.querySelector('button').click();await tick();saved=JSON.parse(t.w.localStorage.getItem(key));assert.equal(saved[0].quantity,3);assert.equal(saved[0].sellingPlan,44);assert.deepEqual(saved[0].properties,line.properties);assert.equal(saved[0].configured,true);
 assert.deepEqual(t.calls.find(x=>x.url.endsWith('change.js')).body,{id:'102:exact-line',quantity:0});const configured=saved[0];t.close();
 t=setup({entries:[configured],markup:'<rahman-wishlist></rahman-wishlist>',fetcher:async(url)=>({data:url.endsWith('add.js')?{items:[{}]}:product})});await tick();assert(!t.d.querySelector('select'));assert(!t.d.body.textContent.includes('_internal'));t.d.querySelector('[data-rt-move]').click();await tick();assert.deepEqual(t.calls.find(x=>x.url.endsWith('add.js')).body,{items:[{id:102,quantity:3,properties:line.properties,selling_plan:44}]});t.close();

 t=setup({markup:saveButton,storageFailure:true,fetcher:async()=>({data:{items:[line]}})});t.d.querySelector('button').click();await tick();assert.equal(t.calls.length,1,'Storage failure must never remove a cart item');assert(t.d.querySelector('[role=status]').textContent.includes('cart has not been changed'));t.close();
 t=setup({markup:saveButton,fetcher:async(url)=>url.endsWith('change.js')?{ok:false,data:{}}:{data:{items:[line]}}});t.d.querySelector('button').click();await tick();assert.equal(JSON.parse(t.w.localStorage.getItem(key)).length,1);assert(t.d.querySelector('[role=status]').textContent.includes('could not confirm removal'));t.close();
 t=setup({markup:saveButton,fetcher:async()=>({data:{items:[{...line,key:'different-line'}]}})});t.d.querySelector('button').click();await tick();assert.equal(t.calls.length,1);assert.equal(JSON.parse(t.w.localStorage.getItem(key)).length,0);t.close();

 t=setup({entries:[entry],markup:'<rahman-wishlist></rahman-wishlist>',fetcher:async()=>({ok:false,data:{description:'Product unavailable'}})});await tick();assert(t.d.querySelector('[data-rt-move]').disabled);assert.equal(JSON.parse(t.w.localStorage.getItem(key)).length,1);t.d.querySelector('[data-rt-remove]').click();await tick();assert(t.d.querySelector('.rt-wishlist-empty'));t.close();
 t=setup({entries:[entry],markup:'<rahman-wishlist></rahman-wishlist>'});await tick();t.w.localStorage.setItem(key,'[]');t.w.dispatchEvent(new t.w.StorageEvent('storage',{key}));await tick();assert(t.d.querySelector('.rt-wishlist-empty'));assert.equal(t.d.querySelector('[data-rt-wishlist-count]').textContent,'0');t.close();

 t=setup({entries:[entry],markup:'<rahman-wishlist></rahman-wishlist>'});await tick();t.w.HTMLCanvasElement.prototype.getContext=()=>null;t.w.eval(axe.source);const scan=await t.w.axe.run(t.d,{rules:{'color-contrast':{enabled:false}}});assert.equal(scan.violations.length,0,JSON.stringify(scan.violations.map(x=>x.id)));t.close();
 postcss.parse(fs.readFileSync(process.env.RT_SERVED ? '.theme-staging/wishlist-cart-contact-served/rahman-commerce.css' : 'assets/rahman-commerce.css','utf8'));
 const baseline='.theme-staging/wishlist-cart-contact-20261217/';
 for(const f of ['sections/header.liquid','sections/main-cart-items.liquid','sections/main-page.liquid','sections/contact-form.liquid']){
  const schema=text=>JSON.parse(text.match(/{% schema %}([\s\S]*?){% endschema %}/)[1]);assert.deepEqual(schema(fs.readFileSync(f,'utf8')),schema(fs.readFileSync(baseline+f,'utf8')));
 }
 for(const f of ['templates/cart.json','templates/page.contact.json'])assert(fs.readFileSync(f).equals(fs.readFileSync(baseline+f)));
 const form=fs.readFileSync('sections/contact-form.liquid','utf8');assert(form.includes("form 'contact'"));assert(form.includes('form.posted_successfully?'));assert(form.includes('name="contact[email]"'));assert(!form.includes('pattern="[0-9'));
 console.log('PASS: hearts, persistence, dynamic cards, variant selection, successful and failed moves, exact cart lines, quantities/customisations/plans, blocked storage, stale lines, unavailable products, cross-tab updates, escaping, accessibility markup, CSS syntax and unchanged saved-setting schemas/templates.');
})().catch(error=>{console.error(error);process.exitCode=1;});
