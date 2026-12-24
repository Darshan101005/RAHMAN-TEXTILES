const fs=require('node:fs'),assert=require('node:assert/strict');
const {Liquid}=require('../collection-validation/node_modules/liquidjs');
const {JSDOM,VirtualConsole}=require('jsdom');
const postcss=require('postcss'),axe=require('axe-core');
const engine=new Liquid({root:'snippets',extname:'.liquid'});
engine.registerTag('doc',{parse(token,tokens){const stream=engine.parser.parseStream(tokens).on('tag:enddoc',()=>stream.stop());stream.start();},render(){return '';}});
engine.registerFilter('json',JSON.stringify);
engine.registerFilter('asset_url',name=>'/assets/'+name);
engine.registerFilter('stylesheet_tag',url=>`<link rel="stylesheet" href="${url}">`);
engine.registerFilter('inline_asset_content',()=>'<svg viewBox="0 0 24 24" aria-hidden="true"></svg>');
engine.registerFilter('standard_event_data',()=>({}));
engine.registerFilter('applicable_disclosures',()=>[]);
engine.registerFilter('money',value=>'Rs. '+(value/100).toFixed(2));
engine.registerFilter('money_with_currency',value=>'Rs. '+(value/100).toFixed(2)+' INR');
engine.registerFilter('image_url',value=>value?.src || 'https://cdn.shopify.com/example.jpg');
engine.registerFilter('image_tag',(src)=>`<img src="${src}" width="600" height="600" alt="Clothing" loading="lazy">`);
engine.registerFilter('t',value=>value);
const routes={root_url:'/',search_url:'/search',cart_url:'/cart',cart_add_url:'/cart/add',collections_url:'/collections',all_products_collection_url:'/collections/all'};
const globals={routes,pages:{contact:{url:'/pages/contact'}},shop:{currency:'INR',shipping_policy:{body:''}},settings:{cart_type:'page'},section:{id:'fixture',settings:{padding_top:0,padding_bottom:0}},template:{name:'cart'}};
const render=(name,data={})=>engine.renderFile(name,data,{globals:{...globals,...data}});
const source=file=>fs.readFileSync(process.env.RT_BAG_SERVED?'.theme-staging/bag-header-served/'+file:'assets/'+file,'utf8');
const tick=()=>new Promise(resolve=>setTimeout(resolve,15));
function setup(content='',fetcher){
 const dom=new JSDOM(`<!doctype html><html lang="en"><head><title>Rahman Textiles</title></head><body><script id="rt-commerce-config" type="application/json">{"root":"/en/","cart":"/en/cart","currency":"INR"}</script><main>${content}</main></body></html>`,{url:'https://rahman.test/en/cart',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});const w=dom.window,calls=[],subscriptions=new Set();
 w.subscribe=(name,cb)=>{subscriptions.add(cb);return()=>subscriptions.delete(cb)};w.PUB_SUB_EVENTS={cartUpdate:'cart-update'};
 w.fetch=async(url,opts={})=>{calls.push({url,...opts,body:opts.body?JSON.parse(opts.body):undefined});const result=await(fetcher?fetcher(url,opts):{data:{}});return {ok:result.ok!==false,json:async()=>result.data};};
 return {dom,w,d:w.document,calls,subscriptions,close:()=>w.close()};
}
(async()=>{
 const brand=JSON.parse(await render('rahman-brand',{mode:'json'}));
 assert.equal(brand.address,'Rahman Textiles, No. 5, Durugam Road, Opposite Jumma Mosque, Kottaimedu, Kallakurichi, Tamil Nadu 606202');
 assert.deepEqual(brand.addressLines,['Rahman Textiles','No. 5, Durugam Road,','Opposite Jumma Mosque, Kottaimedu,','Kallakurichi, Tamil Nadu 606202.']);
 assert.equal(brand.whatsappUrl,'https://wa.me/919566418243');
 let t=setup(await render('rahman-brand',{mode:'footer_services'}));
 const whatsapp=[...t.d.querySelectorAll('a')].find(n=>n.href===brand.whatsappUrl);assert(whatsapp);assert(whatsapp.closest('.rt-site-service').textContent.includes('WhatsApp No.'));t.close();
 t=setup(await render('rahman-brand',{mode:'map'}));const frame=t.d.querySelector('iframe');assert(frame.title.includes('Rahman Textiles'));assert.equal(new URL(frame.src).searchParams.get('q'),brand.address);assert.equal(new URL(frame.src).searchParams.get('output'),'embed');assert.equal(frame.getAttribute('loading'),'lazy');t.close();
 for(const [input,output] of [['Catalog','Collection'],['Contact','Help'],['Home','Home'],['Fabric & Silk','Fabric &amp; Silk']])assert.equal(await render('rahman-nav-label',{title:input}),output);
 t=setup(await render('rahman-header-search'));assert.equal(t.d.querySelector('form').action,'https://rahman.test/search');assert(t.d.querySelector('input[name=q]').placeholder.includes('kurtas, sarees, fabrics'));assert(t.d.querySelector('input[name=type][value=product]'));t.close();

 // Actual native cart section markup, including line properties, rules and updated totals.
 const product={id:1,title:'Cotton Kurti',vendor:'Rahman Textiles',has_only_default_variant:false,metafields:{shopify:{}}};
 const item={index:0,key:'101:custom',product,product_id:1,title:'Cotton Kurti - Medium',url:'/products/cotton-kurti?variant=101',url_to_remove:'/cart/change?line=1&quantity=0',image:{src:'https://cdn.shopify.com/kurti.jpg',aspect_ratio:1},quantity:2,original_price:99900,final_price:89900,original_line_price:199800,final_line_price:179800,options_with_values:[{name:'Size',value:'Medium'},{name:'Colour',value:'Blue'}],properties:{Monogram:'RT'},variant:{id:101,inventory_management:'shopify',inventory_policy:'deny',inventory_quantity:5,quantity_rule:{min:1,max:5,increment:1},quantity_price_breaks:[]},instructions:{can_update_quantity:true,can_remove:true},line_level_discount_allocations:[]};
 const cart={items:[item],item_count:2,total_price:179800,items_subtotal_price:179800,cart_level_discount_applications:[],taxes_included:true,duties_included:false};
 const sectionSource=file=>fs.readFileSync(file,'utf8').split('{% schema %}')[0].replace(/{%-? style -?%}/g,'<style>').replace(/{%-? endstyle -?%}/g,'</style>');
 const itemsHtml=await engine.parseAndRender(sectionSource('sections/main-cart-items.liquid'),{},{globals:{...globals,cart}});
 t=setup(itemsHtml);assert(t.d.querySelector('.rt-bag-unit-price').textContent.includes('899.00'));assert(t.d.querySelector('.rt-bag-line-actions [data-rt-save-cart="101:custom"]'));assert(t.d.querySelector('.rt-bag-line-actions cart-remove-button[data-index="1"]'));assert(t.d.querySelector('#Quantity-1[name="updates[]"]'));assert.equal(t.d.querySelector('#Quantity-1').value,'2');assert(t.d.querySelector('#Quantity-1').max==='5');assert(t.d.body.textContent.includes('Monogram:'));assert(!t.d.querySelector('.rt-cart-intro'));t.close();
 const receiptSection={...globals.section,blocks:[{type:'subtotal'},{type:'buttons'}]};
 const receipt=await engine.parseAndRender(sectionSource('sections/main-cart-footer.liquid'),{},{globals:{...globals,section:receiptSection,cart}});
 t=setup(receipt);assert.equal(t.d.querySelector('.rt-bag-receipt-heading').textContent,'Order Receipt');assert(t.d.querySelector('.js-contents .rt-bag-receipt-lines').textContent.includes('1798.00'));assert(t.d.querySelector('#checkout[form=cart][name=checkout]'));assert(t.d.querySelector('#checkout').textContent.includes('Proceed to Checkout'));t.close();
 const noRemove={...item,instructions:{can_remove:false}};t=setup(await engine.parseAndRender(sectionSource('sections/main-cart-items.liquid'),{},{globals:{...globals,cart:{...cart,items:[noRemove]}}}));assert(!t.d.querySelector('.rt-bag-line-actions cart-remove-button'));t.close();

 // Header badges are hidden at zero and only become visible after saving.
 const heartButton='<button data-rt-wish="cotton-kurti" data-rt-title="Cotton Kurti">Save</button>';
 t=setup('<a class="rt-header-wishlist" href="/search?view=wishlist"><span class="rt-wishlist-badge" data-rt-wishlist-count hidden></span></a>'+heartButton,async()=>({data:{handle:'cotton-kurti',title:'Cotton Kurti',variants:[{id:101,title:'Medium',available:true}]}}));
 t.w.eval(source('rahman-wishlist.js'));let badge=t.d.querySelector('.rt-wishlist-badge');assert(badge.hidden);assert.equal(badge.textContent,'');t.d.querySelector('button').click();await tick();assert(!badge.hidden);assert.equal(badge.textContent,'1');t.d.querySelector('button').click();await tick();assert(badge.hidden);assert.equal(badge.textContent,'');t.close();

 const actions=await render('rahman-bag-actions');
 t=setup(`<rahman-bag><span data-rt-bag-count>2 items</span>${actions}</rahman-bag>`,async url=>({data:url.endsWith('cart.js')?{discount_codes:[{code:'EXISTING',applicable:true}]}:{discount_codes:[{code:'EXISTING',applicable:true},{code:'NEW',applicable:true}]}}));
 t.w.eval(source('rahman-bag.js'));assert.equal(t.subscriptions.size,1);t.subscriptions.forEach(cb=>cb({cartData:{item_count:1}}));assert.equal(t.d.querySelector('[data-rt-bag-count]').textContent,'1 item');
 t.d.querySelector('[name=discount]').value='NEW';t.d.querySelector('form').dispatchEvent(new t.w.Event('submit',{bubbles:true,cancelable:true}));await tick();assert.deepEqual(t.calls.find(c=>c.url.endsWith('update.js')).body,{discount:'EXISTING,NEW'});assert(t.d.querySelector('[role=status]').textContent.includes('Code applied'));t.d.querySelector('rahman-bag').remove();assert.equal(t.subscriptions.size,0);t.close();
 t=setup(actions,async()=>({data:{discount_codes:[]}}));t.w.eval(source('rahman-bag.js'));t.d.querySelector('input').value='INVALID';t.d.querySelector('form').dispatchEvent(new t.w.Event('submit',{bubbles:true,cancelable:true}));await tick();assert(t.d.querySelector('[role=status]').textContent.includes('not applicable'));assert(!t.d.querySelector('button').disabled);t.close();
 t=setup(actions,async()=>({ok:false,data:{description:'Temporary Shopify error'}}));t.w.eval(source('rahman-bag.js'));t.d.querySelector('input').value='CODE';t.d.querySelector('form').dispatchEvent(new t.w.Event('submit',{bubbles:true,cancelable:true}));await tick();assert(t.d.querySelector('[role=status]').textContent.includes('Temporary Shopify error'));t.close();

 const suggestion=(id,options=1)=>({id,handle:'product-'+id,title:`Product <${id}>`,available:true,price:99900,featured_image:'https://cdn.shopify.com/item.jpg',variants:Array.from({length:options},(_,index)=>({id:id*10+index,title:'Option '+index,available:true,quantity_rule:{min:1}}))});
 const recommendations='<rahman-bag-recommendations data-product-id="1" data-cart-products="1"><ul class="rt-bag-recommendation-grid"><li>Existing catalog fallback</li></ul><p role="status"></p></rahman-bag-recommendations>';
 t=setup(recommendations,async url=>({data:url.includes('recommendations')?{products:[suggestion(1),suggestion(2),suggestion(3,2)]}:{items:[{}]}}));t.w.eval(source('rahman-bag.js'));await tick();assert.equal(t.d.querySelectorAll('.rt-bag-recommendation-card').length,2);assert(!t.d.querySelector('a[href="/en/products/product-1"]'));assert.equal(t.d.querySelectorAll('[data-rt-bag-quick-add]').length,1);assert(t.d.querySelector('a.rt-bag-choose'));assert(t.d.querySelector('h3').textContent.includes('<2>'));assert(!t.d.querySelector('h3 product'));
 const quickForm=t.d.querySelector('form');quickForm.dispatchEvent(new t.w.Event('submit',{bubbles:true,cancelable:true}));quickForm.dispatchEvent(new t.w.Event('submit',{bubbles:true,cancelable:true}));await tick();assert.equal(t.calls.filter(c=>c.url.endsWith('cart/add.js')).length,1);assert.deepEqual(t.calls.find(c=>c.url.endsWith('cart/add.js')).body,{items:[{id:20,quantity:1}]});t.close();
 t=setup(recommendations,async()=>({ok:false,data:{description:'Unavailable'}}));t.w.eval(source('rahman-bag.js'));await tick();assert(t.d.querySelector('ul').textContent.includes('Existing catalog fallback'));t.close();

 for(const file of ['rahman-bag.css','rahman-commerce.css','rahman-shell.css'])postcss.parse(source(file));
 for(const file of ['sections/header.liquid','sections/main-cart-items.liquid','sections/main-cart-footer.liquid','sections/contact-form.liquid']){const schema=s=>JSON.parse(s.match(/{% schema %}([\s\S]*?){% endschema %}/)[1]);assert.deepEqual(schema(fs.readFileSync(file,'utf8')),schema(fs.readFileSync('.theme-staging/bag-header-20261224/'+file,'utf8')));}
 assert(fs.readFileSync('templates/cart.json').equals(fs.readFileSync('.theme-staging/bag-header-20261224/templates/cart.json')));
 assert(fs.readFileSync('assets/cart.js').equals(fs.readFileSync('.theme-staging/bag-header-20261224/assets/cart.js')),'Native quantity/checkout code preserved');
 console.log('PASS: canonical address/map/WhatsApp, header labels/search, zero/nonzero badge behaviour, real cart-section fixtures, variants/properties/quantity/removal rules, receipt checkout, discount success/failure/preservation, recommendations/quick-add/options, count updates, cleanup, CSS syntax and preserved schemas/settings/native cart JS.');
})().catch(error=>{console.error(error);process.exitCode=1});
