# Rahman Textiles

Shopify theme workspace for **Rahman Textiles**. The local files are a Dawn-based theme (the local schema identifies Dawn 16.2.0). This project is separate from ZIAK.

## Store and repository

- Shopify store: `d9r1p5-8z.myshopify.com`
- Live theme: `Rahman`, ID `197249663298` when checked on 2026-12-13. Confirm the live theme again before any deployment.
- GitHub repository: [Darshan101005/RAHMAN-TEXTILES](https://github.com/Darshan101005/RAHMAN-TEXTILES)

The folder has the standard Shopify theme directories: `assets`, `config`, `layout`, `locales`, `sections`, `snippets`, and `templates`.

## Brand and contact details

Rahman Textiles is a **wholesale clothing and fabrics business in Kallakurichi**.

Storefront copy focuses on clothing and fabrics, without repeating "wholesale" throughout headings and the footer. The announcement offers free delivery above the minimum order value and welcomes orders across Tamil Nadu and other states. No numerical minimum has been supplied.

| Detail | Confirmed value |
| --- | --- |
| Store address | Rahman Textiles, No. 5, Durugam Road, Opposite Jumma Mosque, Kottaimedu, Kallakurichi, Tamil Nadu 606202 |
| Phone | [+91 9566418243](tel:+919566418243) |
| Primary contact email | [rahmantextiles27@gmail.com](mailto:rahmantextiles27@gmail.com) |
| Additional contact/support email | [harismb208@gmail.com](mailto:harismb208@gmail.com) |
| Instagram | [@rahman.textiles_](https://www.instagram.com/rahman.textiles_/) |
| Categories | Sarees, Dress Materials, Fabrics, Kurtis, Tops, Chudidhars, Nightwear, Men’s Clothing |

`snippets/rahman-brand.liquid` supplies the same contact details to the homepage, contact page, shared footer and social links. Change this shared source when the owner confirms an update. Store admin notification/recipient settings are managed separately in Shopify; theme code does not change those settings.

## Homepage content

Open **Online Store → Themes → Customize → Rahman landing page** to select product/collection sources and images. Existing image picker IDs and saved selections must be preserved during code changes.

Under **Header logo**, choose **Logo image** and adjust **Logo width**. If no section logo is selected, the homepage uses the logo from Theme settings; if both are empty, it displays an image placeholder. Logos fit within their space without cropping or stretching.

The homepage palette uses deep burgundy (`#7B203F`, approximated from the client's reference) with ivory, gold, blush and near-black. Existing sections reveal as they enter the viewport; slides, collection tabs, product tabs and dialogs have coordinated entrance transitions. Hover effects do not zoom or crop product photos. Device **Reduce motion** preferences disable decorative animation and pause slideshow autoplay; scrolling stays native.

Burgundy surfaces use reflective gradients and light sweeps. Hero titles reveal word by word; slide and featured-image changes use directional wipes. Desktop pointer movement adds highlights and a slight tilt to collection cards. The hero's **Pause effects** control stops decorative motion and autoplay. Gloss stops outside the viewport or when the page is hidden. The header logo has a transparent, unpadded background; the uploaded logo itself is unchanged.

The Instagram area displays six selected public posts/Reels from `@rahman.textiles_` using Instagram's official embed script, loaded as the gallery approaches the viewport. To select different posts, add **Instagram post** blocks to the landing section and paste public post or Reel URLs. Removing those blocks restores the six default posts. Instagram controls embed availability; this is not an automatically refreshed feed.

## Collection pages

The shared footer now uses compact sans-serif lettering, a native Shopify newsletter form, WhatsApp/Instagram links, three page-link columns and a centered copyright line. The owner rejected the oversized wordmark. Select the image at **Theme settings → Rahman footer → Footer logo** and adjust **Footer logo width**; this single setting applies on the homepage and all theme pages. The selected logo sits on the left above the newsletter; an empty selection displays a simple placeholder in that position. The footer has generous vertical spacing while keeping small text. The new setting definitions are additive; saved settings and existing image selections are preserved. The decorative `assets/rahman-footer-saree.png` remains unchanged; its built-in generation prompt is in `.theme-staging/saree-footer-20261224/image-prompt.md`.

Following the owner's left/right correction, the contact card is on the left of the form, and header account/wishlist/cart controls are on the right with equal spacing. The store area shows a left-aligned **Visit Our Store** caption and a compact, left-aligned 180px map for the verified business CID `3211020032117378424`. The written street address and extra map title bar are omitted there; canonical address data remains in the brand snippet. Mobile footer menus remain accessible accordions. The viewport scrollbar is hidden through CSS while native wheel, touch and keyboard scrolling remain available.

The storefront now shares the homepage footer and free-delivery announcement through `snippets/rahman-footer.liquid`, `snippets/rahman-footer-links.liquid` and `snippets/rahman-announcement.liquid`. Both layouts load `assets/rahman-shell.css` and `assets/rahman-shell.js`; the homepage receives the same server-rendered markup as the other pages. Add confirmed future page links in the shared footer-links snippet. Contact values and the announcement text remain in `snippets/rahman-brand.liquid`. Mobile footer menus collapse; desktop menus remain open. Existing footer/announcement section settings and groups are preserved.

Collection filtering already uses Shopify Search & Discovery through `collection.filters`, the native facets forms and filter URL parameters. Configure the desired filters in **Apps → Search & Discovery → Filters** and ensure the relevant product/variant values are populated and published. Installing the app alone does not supply values to an empty catalog. The collection template's saved `enable_filtering` setting is already enabled and is unchanged. No app settings were edited from the theme.

The sort dropdowns have burgundy custom menus with keyboard/focus controls. Their native selects remain in Shopify's forms, receive the selected value and dispatch the native input event so sorting preserves active filters. Native controls remain usable when JavaScript is unavailable. Desktop/mobile filters, active chips and price fields share the palette; values, counts, swatches and URL behaviour remain Shopify's own.

`/collections` has a burgundy introduction and a responsive directory of the eight confirmed clothing categories. `/collections/all` repeats those categories as a native swipe row above Shopify's product grid. Matching collections supply their own links and images; categories without a matching collection use the same product-search terms as the homepage. The empty default Home page collection is omitted from the directory until it contains products.

The collection look is isolated in `assets/rahman-collections.css`, loaded only on collection routes by `layout/theme.liquid`. `assets/rahman-collections.js` adds optional category-row arrows and keyboard navigation; native touch scrolling works without JavaScript. Product rendering, filtering, sorting, pagination and quick-add still use the original Shopify components. Collection descriptions, image selections and section setting IDs are preserved. Category names come from `snippets/rahman-brand.liquid`; the category markup and fallback illustrations live in the `rahman-category-*` snippets.

## Wishlist, cart and contact

The header uses **Home / Collection / Help**, retaining the original menu destinations, and a compact clothing search field. Wishlist and cart badges stay hidden when empty and appear at the top corner after items are added. The free-delivery announcement has a shorter desktop/mobile height. The footer contact number opens **WhatsApp** at `https://wa.me/919566418243`; the contact page also retains the phone link and has a lazy-loaded Google map below the contact details. The address was updated by the owner on 2026-12-24 and is maintained in the canonical brand snippet.

The cart is titled **Your Bag** and uses the reference's product-row layout, move-to-wishlist/remove links, a folded receipt panel, a coupon field and a recommendation row. Layout is in `assets/rahman-bag.css`; interactions are in `assets/rahman-bag.js`. Native Shopify line properties, quantity rules, discount displays, tax messages and checkout controls are preserved. Coupon application uses Shopify's Cart Ajax API, retains existing codes and reports eligibility errors. Recommendations use Shopify's related-product endpoint with actual published catalog fallbacks; items already in the bag are excluded. Quick Add is available for products with one variant; products requiring option/purchase-plan selection link to their product page. No sample products or unsupported return/shipping promises are inserted.

The header heart opens `/search?view=wishlist`, a standalone alternate Shopify template that works without creating an admin Page or replacing an existing template. Product cards on the homepage and collection/search grids have save hearts. Favourites are stored in this browser on this device, not in a customer account; clearing site storage clears the saved list.

`assets/rahman-wishlist.js` uses Shopify's locale-aware Product and Cart Ajax APIs. The wishlist checks current variants, prices and stock, then moves a selected item into the cart. Cart and cart-drawer **Save to wishlist** buttons save the exact variant, quantity, properties and selling plan before removing its line by key. If storage fails, the cart is not changed. API failures retain the saved item and display a message. Bundle lines are excluded from this transfer to avoid losing their configuration.

The cart retains Shopify's original quantity, discount, checkout and payment controls. `/pages/contact` keeps the native Shopify contact form and canonical details from `snippets/rahman-brand.liquid`. The form requires an email and message and accepts international phone formatting. Shopify handles submission/spam protection and sends enquiries to the store's configured recipient; theme code does not change notification recipients or send mail directly. Test inbox delivery from the storefront separately when the owner is ready.

The shared controls and page appearance are in `assets/rahman-commerce.css`. Existing cart/contact JSON templates, section settings, uploaded media and logo selections are unchanged. Automated fixture tests cover transfer success/failure, variants, quantities, properties, selling plans, unavailable products, blocked storage and cross-tab updates; those checks do not replace actual device testing or a populated live-cart test.

## Local setup

Install [Shopify CLI](https://shopify.dev/docs/themes/tools/cli), then check the installed version and sign in with an account that has access to the Rahman Textiles store:

```powershell
shopify version
shopify auth login
```

Always include `--store d9r1p5-8z.myshopify.com` in Shopify CLI theme commands. A CLI session can remember a different store from another project.

## Theme structure

| Directory | Purpose |
| --- | --- |
| `assets/` | Stylesheets, JavaScript, and theme assets |
| `config/` | Setting definitions and saved values; never push `settings_data.json` |
| `layout/` | Shared page layouts, including `theme.liquid` |
| `locales/` | Translation and theme editor language files |
| `sections/` | Reusable page sections and section groups |
| `snippets/` | Smaller reusable Liquid components |
| `templates/` | Page templates for products, collections, articles, and more |

## Safe workflow

1. Read [AGENTS.md](AGENTS.md), inspect the relevant code, and check `git status` before editing.
2. Verify the store and current live theme ID:

   ```powershell
   shopify theme list --store d9r1p5-8z.myshopify.com
   ```

3. Pull only the files needed for the task from the confirmed live theme into a separate backup/staging folder. Work from those latest versions and preserve Shopify editor changes.
4. Test the change, review the exact files to upload, and obtain any required approval for changes to templates, section groups, or image settings.
5. When deployment is authorized, push only the changed paths with `--store`, `--theme`, `--allow-live`, `--nodelete`, and one `--only` per path. Never push the whole theme or `config/settings_data.json`.
6. Confirm Shopify accepted the push and verify that the updated files are served. Report the deployed paths and whether images and settings were touched.

`--nodelete` does not protect a remote file from being overwritten. Staging the latest live files and limiting the push paths are necessary even when `--nodelete` is used.

Browser automation, including Kimi WebBridge, requires an explicit request. Visual and device checks performed by the store owner should be reported separately from automated checks.
