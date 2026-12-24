const fs=require('node:fs'),assert=require('node:assert/strict');
function edit(file,old,replacement){const s=fs.readFileSync(file,'utf8');assert(s.includes(old),file+' missing match '+old.slice(0,60));fs.writeFileSync(file,s.replace(old,replacement));}
for(const file of ['sections/footer.liquid','sections/announcement-bar.liquid']){
 const s=fs.readFileSync(file,'utf8'),schema=s.slice(s.indexOf('{% schema %}'));
 const markup=file.includes('announcement')?"{% render 'rahman-announcement' %}\n":"{% render 'rahman-footer' %}\n{% for block in section.blocks %}{% if block.type == '@app' %}{% render block %}{% endif %}{% endfor %}\n";
 fs.writeFileSync(file,markup+'\n'+schema);
}
for(const file of ['layout/theme.liquid','layout/rahman-landing.liquid'])edit(file,"    {% render 'rahman-commerce' %}","    {% render 'rahman-commerce' %}\n    {% render 'rahman-shell-assets' %}");
edit('sections/rahman-landing.liquid','  <template data-rl-newsletter>',"  <template data-rl-footer>{% render 'rahman-footer' %}</template>\n  <template data-rl-announcement>{% render 'rahman-announcement' %}</template>\n  <template data-rl-newsletter>");
edit('assets/rahman-landing.js','  function render(data, newsletterMarkup) {',"  function render(data, newsletterMarkup, footerMarkup = '', announcementMarkup = '') {");
edit('assets/rahman-landing.js','      <div class="rl-announcement" data-section="announcement" role="region" aria-label="Store announcement"><p>${escape(data.announcement)}</p></div>','      ${announcementMarkup || `<div class="rl-announcement" data-section="announcement" role="region" aria-label="Store announcement"><p>${escape(data.announcement)}</p></div>`}');
edit('assets/rahman-landing.js','      <footer class="rl-footer">','      ${footerMarkup || `<footer class="rl-footer">');
edit('assets/rahman-landing.js','      </footer>','      </footer>`}');
edit('assets/rahman-landing.js','      this.innerHTML = render(data, this.newsletterMarkup);',`      this.footerMarkup = this.querySelector('[data-rl-footer]')?.innerHTML || this.footerMarkup || '';
      this.announcementMarkup = this.querySelector('[data-rl-announcement]')?.innerHTML || this.announcementMarkup || '';
      this.innerHTML = render(data, this.newsletterMarkup, this.footerMarkup, this.announcementMarkup);`);
// Keep the no-template fallback navigable as well (for editor/fixture use).
edit('assets/rahman-landing.js',"    data.footerMenus.forEach((menu) => menu.links.forEach((link) => { link.url = data.routes.search; }));",`    data.footerMenus = [
      {title:'Company',links:[{title:'Home',url:data.routes.home},{title:'Contact Us',url:data.routes.contact}]},
      {title:'Collections',links:[{title:'Shop by Category',url:data.routes.home.replace(/\\/?$/, '/')+'collections'},{title:'All Clothing & Fabrics',url:data.routes.catalog},{title:'Search Products',url:data.routes.search}]},
      {title:'Your Shopping',links:[{title:'Wishlist',url:data.routes.search+'?view=wishlist'},{title:'Your Cart',url:data.routes.cart},{title:'My Account',url:data.routes.account}]}
    ];`);
// Native Shopify controls stay in place as a fallback and as the submitted form value.
for(const file of ['snippets/facets.liquid','sections/main-collection-product-grid.liquid']){
 const s=fs.readFileSync(file,'utf8');let count=0;
 const next=s.replace(/<div class="select">(\s*(?:\{%- assign sort_by[^\n]*\n\s*)?<select\s+name="sort_by"[\s\S]*?<\/select>\s*<span class="svg-wrapper">[\s\S]*?<\/span>\s*)<\/div>/g,(all,inside)=>{count++;return '<rahman-sort class="select">'+inside+'</rahman-sort>';});
 assert.equal(count,file.includes('facets')?3:1,file+' sort controls found');fs.writeFileSync(file,next);
}
