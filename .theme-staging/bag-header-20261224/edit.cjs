const fs=require('node:fs'),assert=require('node:assert/strict');
function edit(file,old,next){const s=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');assert(s.includes(old),file+' missing '+old.slice(0,65));fs.writeFileSync(file,s.replace(old,next));}
const brand='snippets/rahman-brand.liquid';
edit(brand,"assign brand_address = 'No. 5, Opposite Jumma Masjid, Durugam Road, Kallakurichi'","assign brand_address = 'Rahman Textiles, No. 5, Durugam Road, Opposite Jumma Mosque, Kottaimedu, Kallakurichi, Tamil Nadu 606202'");
edit(brand,"  assign brand_address_parts = brand_address | split: ', '\n",'');
edit(brand,"  assign brand_phone_url = 'tel:+919566418243'","  assign brand_phone_url = 'tel:+919566418243'\n  assign brand_whatsapp_url = 'https://wa.me/919566418243'");
edit(brand,"{%- capture brand_address_display -%}{{ brand_address_parts[0] }}, {{ brand_address_parts[1] }},|{{ brand_address_parts[2] }},|{{ brand_address_parts[3] }}.{%- endcapture -%}","{%- capture brand_address_display -%}Rahman Textiles|No. 5, Durugam Road,|Opposite Jumma Mosque, Kottaimedu,|Kallakurichi, Tamil Nadu 606202.{%- endcapture -%}");
edit(brand,'      "phoneUrl": {{ brand_phone_url | json }},','      "phoneUrl": {{ brand_phone_url | json }},\n      "whatsappUrl": {{ brand_whatsapp_url | json }},');
edit(brand,"{% render 'rahman-shell-icon', name: 'phone' %}<div><h2>Call Us</h2><a href=\"{{ brand_phone_url }}\">", "{% render 'rahman-shell-icon', name: 'whatsapp' %}<div><h2>WhatsApp No.</h2><a href=\"{{ brand_whatsapp_url }}\" target=\"_blank\" rel=\"noopener noreferrer\">");
edit(brand,"  {%- when 'category_names' -%}",`  {%- when 'map' -%}
    <section class="rt-store-map" aria-labelledby="rt-store-map-title">
      <div><h2 id="rt-store-map-title">Find Our Store</h2><a href="{{ brand_map_url | escape }}" target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a></div>
      <iframe title="Rahman Textiles store location in Kallakurichi" src="https://maps.google.com/maps?q={{ brand_map_query }}&amp;z=17&amp;output=embed" width="600" height="300" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
    </section>
  {%- when 'category_names' -%}`);
edit('sections/contact-form.liquid',"<aside>{% render 'rahman-brand', mode: 'contact' %}</aside>","<aside>{% render 'rahman-brand', mode: 'contact' %}{% render 'rahman-brand', mode: 'map' %}</aside>");
edit('snippets/rahman-shell-icon.liquid',"{%- when 'phone' -%}",`{%- when 'whatsapp' -%}<path d="M21 11.5a9 9 0 0 1-13.4 7.8L3 21l1.6-4.6A9 9 0 1 1 21 11.5Z"/><path d="m8 7 2 3-1.2 1.1c1 1.8 2 2.8 3.8 3.6l1-1.4 3 1.6c-.1 1.7-1.1 2.3-2.7 1.8-3.4-1-6.4-3.9-7.1-7.2C6.6 8.2 6.9 7.5 8 7Z"/>
{%- when 'shield' -%}<path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6l8-4Z"/><path d="m8 12 3 3 5-6"/>
{%- when 'truck' -%}<path d="M2 5h12v12H2V5ZM14 9h4l4 4v4h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><path d="M1 9h5M1 12h4"/>
{%- when 'headset' -%}<path d="M4 14v-3a8 8 0 0 1 16 0v3M4 18H2v-7h4v7H4ZM20 18h2v-7h-4v7h2ZM20 18c0 3-4 4-7 4"/>
{%- when 'phone' -%}`);

for(const file of ['snippets/header-dropdown-menu.liquid','snippets/header-mega-menu.liquid','snippets/header-drawer.liquid']){
 let s=fs.readFileSync(file,'utf8');s=s.replace(/\{\{-?\s*link.title \| escape\s*-?\}\}/g,"{% render 'rahman-nav-label', title: link.title %}");fs.writeFileSync(file,s);
}
const header='sections/header.liquid';
edit(header,'<header class="header header--','<header class="header rt-store-header header--');
edit(header,"      if render_search_left\n        render 'header-search', input_id: 'Search-In-Modal-1'\n      endif",'');
edit(header,'    <div class="header__icons',"    {% render 'rahman-header-search' %}\n    <div class=\"header__icons");
edit(header,"      {% render 'header-search', input_id: 'Search-In-Modal' %}",'');
edit(header,'<span class="rt-wishlist-badge" data-rt-wishlist-count aria-hidden="true">0</span>','<span class="rt-wishlist-badge" data-rt-wishlist-count aria-hidden="true" hidden></span>');
for(const file of [header,'sections/cart-icon-bubble.liquid'])edit(file,'{%- if cart != empty -%}','{%- if cart.item_count > 0 -%}');

const landing='assets/rahman-landing.js';
edit(landing,'    data.newArrivals = products(store.newArrivals);',"    data.navigation = data.navigation.map(item => ({...item, title: /^catalog$/i.test(item.title) ? 'Collection' : /^contact$/i.test(item.title) ? 'Help' : item.title}));\n    data.newArrivals = products(store.newArrivals);");
edit(landing,"{ icon: 'phone', title: 'Call Us', links: [{ text: brand.phone || 'Contact us', url: safeUrl(brand.phoneUrl, data.routes.contact) }] }","{ icon: 'phone', title: 'WhatsApp No.', links: [{ text: brand.phone || 'Contact us', url: safeUrl(brand.whatsappUrl, data.routes.contact) }] }");
edit(landing,'placeholder="What are you looking for?"','placeholder="Search for kurtas, sarees, fabrics..."');
edit(landing,'<span class="rt-wishlist-badge" data-rt-wishlist-count aria-hidden="true">0</span>','<span class="rt-wishlist-badge" data-rt-wishlist-count aria-hidden="true" hidden></span>');

const wishlist='assets/rahman-wishlist.js';
edit(wishlist,"document.querySelectorAll('[data-rt-wishlist-count]').forEach(node => { const value = String(entries.length); if (node.textContent !== value) node.textContent = value; });",`document.querySelectorAll('[data-rt-wishlist-count]').forEach(node => {
      const badge = node.classList.contains('rt-wishlist-badge');
      const value = badge && !entries.length ? '' : entries.length > 99 ? '99+' : String(entries.length);
      if (badge) node.hidden = entries.length === 0;
      if (node.textContent !== value) node.textContent = value;
    });`);
// The cart page retains its native cart form and section IDs for quantity/checkout updates.
const layout='layout/theme.liquid';
edit(layout,"    {% render 'rahman-shell-assets' %}","    {% render 'rahman-shell-assets' %}\n    {% if request.page_type == 'cart' %}{{ 'rahman-bag.css' | asset_url | stylesheet_tag }}<script src=\"{{ 'rahman-bag.js' | asset_url }}\" defer=\"defer\"></script>{% endif %}");
edit(layout,'<body class="gradient','<body class="gradient{% if request.page_type == \'cart\' %} rt-bag-page{% endif %}');
edit(layout,'      {{ content_for_layout }}',`      {% if request.page_type == 'cart' %}
        <rahman-bag class="rt-bag-page-inner page-width">
          {% render 'rahman-bag-heading' %}
          <div class="rt-bag-layout">{{ content_for_layout }}</div>
          {% render 'rahman-bag-extras' %}
        </rahman-bag>
      {% else %}{{ content_for_layout }}{% endif %}`);

const items='sections/main-cart-items.liquid';
let s=fs.readFileSync(items,'utf8').replace(/\r\n/g,'\n');
const start=s.indexOf('    <div class="rt-cart-intro">'),end=s.indexOf('    <div class="cart__warnings">');assert(start>0&&end>start);s=s.slice(0,start)+s.slice(end);
s=s.replace("                      {% render 'rahman-save-cart', item: item %}\n",'');
s=s.replace('                    </td>\n\n                    <td class="cart-item__totals right medium-hide large-up-hide">',`                      <div class="rt-bag-line-actions">
                        {% render 'rahman-save-cart', item: item %}
                        {%- assign bag_can_remove = item.instructions.can_remove | default: true, allow_false: true -%}
                        {% if bag_can_remove %}<cart-remove-button data-index="{{ item.index | plus: 1 }}"><a href="{{ item.url_to_remove }}" aria-label="Remove {{ item.product.title | escape }} from your bag"><span aria-hidden="true">×</span> Remove</a></cart-remove-button>{% endif %}
                      </div>
                    </td>

                    <td class="cart-item__totals right medium-hide large-up-hide">`);
assert(s.includes('rt-bag-line-actions'));
s=s.replace("{{ 'sections.cart.empty' | t }}","Your bag is empty");
s=s.replace('</cart-items>','</cart-items>\n{% render \'rahman-bag-actions\' %}');
fs.writeFileSync(items,s);
edit('snippets/rahman-save-cart.liquid','<span>Save to wishlist</span>','<span>Move to Wishlist</span>');

const footer='sections/main-cart-footer.liquid';
edit(footer,'      <div class="cart__blocks">','      <div class="cart__blocks rt-bag-receipt"><h2 class="rt-bag-receipt-heading">Order Receipt</h2>');
edit(footer,'              <div class="js-contents" {{ block.shopify_attributes }}>',`              <div class="js-contents" {{ block.shopify_attributes }}>
                <dl class="rt-bag-receipt-lines"><div><dt>Subtotal</dt><dd>{{ cart.items_subtotal_price | money }}</dd></div><div><dt>Shipping</dt><dd>Calculated at checkout</dd></div></dl>`);
edit(footer,"{{ 'sections.cart.estimated_total' | t }}",'Total');
edit(footer,"{{ 'sections.cart.checkout' | t }}",'Proceed to Checkout <span aria-hidden="true">→</span>');
