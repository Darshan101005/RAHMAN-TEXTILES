from pathlib import Path

def edit(file, old, new, count=1):
    p=Path(file)
    s=p.read_text(encoding='utf-8')
    assert s.count(old)>=count, (file,old[:70])
    p.write_text(s.replace(old,new,count),encoding='utf-8')

edit('layout/theme.liquid','<!doctype html>',"""{%- liquid
  assign rahman_service = false
  if request.page_type == 'cart' or template.suffix == 'wishlist' or page.handle == 'contact'
    assign rahman_service = true
  endif
-%}
<!doctype html>""")
edit('layout/theme.liquid',"request.page_type == 'collection' or request.page_type == 'list-collections'", "request.page_type == 'collection' or request.page_type == 'list-collections' or rahman_service",3)
edit('layout/theme.liquid','{{ page_title }}',"{% if template.suffix == 'wishlist' %}Your wishlist{% else %}{{ page_title }}{% endif %}")
edit('layout/theme.liquid','  </head>',"    {% render 'rahman-commerce' %}\n    {% if template.suffix == 'wishlist' %}<meta name=\"robots\" content=\"noindex,follow\">{% endif %}\n  </head>")
edit('layout/theme.liquid','<body class="gradient','<body class="gradient{% if rahman_service %} rt-service{% endif %}{% if page.handle == \'contact\' %} rt-contact-page{% endif %}')
edit('layout/rahman-landing.liquid','  </head>',"    {% render 'rahman-commerce' %}\n  </head>")

edit('sections/header.liquid', '      <a href="{{ routes.cart_url }}" class="header__icon header__icon--cart', '''      <a href="{{ routes.search_url }}?view=wishlist" class="header__icon rt-header-wishlist link focus-inset" aria-label="Wishlist">
        {% render 'rahman-heart' %}<span class="rt-wishlist-badge" data-rt-wishlist-count aria-hidden="true">0</span>
      </a>
      <a href="{{ routes.cart_url }}" class="header__icon header__icon--cart''')
edit('snippets/card-product.liquid','    <div class="card-wrapper product-card-wrapper underline-links-hover">','''    <div class="card-wrapper product-card-wrapper underline-links-hover">
      <button type="button" class="rt-product-heart" data-rt-wish="{{ card_product.handle | escape }}" data-rt-title="{{ card_product.title | escape }}" aria-label="Add {{ card_product.title | escape }} to wishlist" aria-pressed="false" hidden>{% render 'rahman-heart' %}</button>''')
for file in ['sections/main-cart-items.liquid','snippets/cart-drawer.liquid']:
    edit(file,'<div class="cart-item__title">',"{% render 'rahman-save-cart', item: item %}\n                      <div class=\"cart-item__title\">")
edit('sections/main-cart-items.liquid','<div class="title-wrapper-with-link">','''<div class="rt-cart-intro"><p class="rt-eyebrow">YOUR SELECTION</p><p>Keep your favourites close. Review your pieces before checkout.</p><a href="{{ routes.search_url }}?view=wishlist" class="rt-text-link">View your wishlist <span aria-hidden="true">↗</span></a></div>
    <div class="title-wrapper-with-link">''')
edit('sections/main-cart-items.liquid', '<h1 class="cart__empty-text">', '<h2 class="cart__empty-text">')
edit('sections/main-cart-items.liquid', "{{ 'sections.cart.empty' | t }}</h1>", "{{ 'sections.cart.empty' | t }}</h2>\n      <p class=\"rt-cart-empty-note\">Your next favourite is waiting. Browse our collection or revisit your wishlist.</p>\n      <a class=\"rt-text-link\" href=\"{{ routes.search_url }}?view=wishlist\">Open wishlist ↗</a>")

edit('sections/main-page.liquid','<div class="page-width page-width--narrow section-', '<div class="page-width page-width--narrow{% if page.handle == \'contact\' %} rt-contact-intro{% endif %} section-')
edit('sections/main-page.liquid','  <h1 class="main-page-title', '''  {% if page.handle == 'contact' %}<p class="rt-eyebrow">WE’RE HERE TO HELP</p>{% endif %}
  <h1 class="main-page-title''')
edit('sections/main-page.liquid','  <div class="rte', '''  {% if page.handle == 'contact' %}<p class="rt-contact-lead">A question about a fabric, a style or your order? We’d love to hear from you.</p>{% endif %}
  <div class="rte''')
edit('sections/contact-form.liquid','<div class="contact page-width page-width--narrow section-', '<div class="contact rt-contact page-width page-width--narrow section-')
edit('sections/contact-form.liquid',"    {% render 'rahman-brand', mode: 'contact' %}","    <div class=\"rt-contact-layout\"><aside>{% render 'rahman-brand', mode: 'contact' %}</aside>\n    <div class=\"rt-contact-message\"><h2>Send us a message</h2><p>Tell us what you’re looking for or how we can help.</p>")
edit('sections/contact-form.liquid',"    {%- endform -%}","    {%- endform -%}\n    </div></div>")
edit('sections/contact-form.liquid','          pattern="[0-9\\-]*"\n','')
edit('sections/contact-form.liquid','            aria-required="true"','            required\n            aria-required="true"')
edit('sections/contact-form.liquid','          rows="10"','          rows="7"\n          required\n          aria-required="true"')
edit('sections/contact-form.liquid',"{{- 'templates.contact.form.comment' | t -}}", "{{- 'templates.contact.form.comment' | t -}} <span aria-hidden=\"true\">*</span>")
edit('sections/contact-form.liquid','      <div class="contact__button">','''      <p class="rt-contact-privacy">We’ll use your details to reply to your enquiry.{% if shop.privacy_policy != blank %} <a href="{{ shop.privacy_policy.url }}">Privacy policy</a>{% endif %}</p>
      <div class="contact__button">''')

edit('assets/rahman-landing.js',"    bag: '","""    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
    trolley: '<path d="M2 3h3l3 12h11l3-9H6"/><path d="M8 15l-1 3h13"/><circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/>',
    bag: '""")
edit('assets/rahman-landing.js','<a class="rl-icon-button rl-cart"','<a class="rl-icon-button rt-header-wishlist" href="${escape(data.routes.search)}?view=wishlist" aria-label="Wishlist">${icon(\'heart\')}<span class="rt-wishlist-badge" data-rt-wishlist-count aria-hidden="true">0</span></a><a class="rl-icon-button rl-cart"')
edit('assets/rahman-landing.js',"${icon('bag')}${data.cartCount", "${icon('trolley')}${data.cartCount")
edit('assets/rahman-landing.js','data-product-id="${escape(item.id)}"><a', '''data-product-id="${escape(item.id)}"><button type="button" class="rt-product-heart" data-rt-wish="${escape(item.url.split('/products/')[1]?.split(/[?#]/)[0] || '')}" data-rt-title="${escape(item.title)}" aria-label="Add ${escape(item.title)} to wishlist" aria-pressed="false" hidden>${icon('heart')}</button><a''')

for name in ['icon-cart','icon-cart-empty']:
    Path('assets/'+name+'.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" class="icon '+name+'" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 9h4l3.5 15H29l3-11H13"/><path d="m15.5 24-1 4H29"/><circle cx="17" cy="32" r="1.5"/><circle cx="28" cy="32" r="1.5"/></svg>\n',encoding='utf-8')
