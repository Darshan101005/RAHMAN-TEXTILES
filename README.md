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
| Store address | No. 5, Opposite Jumma Masjid, Durugam Road, Kallakurichi |
| Phone | [+91 9566418243](tel:+919566418243) |
| Primary contact email | [rahmantextiles27@gmail.com](mailto:rahmantextiles27@gmail.com) |
| Additional contact/support email | [harismb208@gmail.com](mailto:harismb208@gmail.com) |
| Instagram | [@rahman.textiles_](https://www.instagram.com/rahman.textiles_/) |
| Categories | Sarees, Dress Materials, Fabrics, Kurtis, Tops, Chudidhars, Nightwear, Men’s Clothing |

`snippets/rahman-brand.liquid` supplies the same contact details to the homepage, contact page, shared footer and social links. Change this shared source when the owner confirms an update. Store admin notification/recipient settings are managed separately in Shopify; theme code does not change those settings.

## Homepage content

Open **Online Store → Themes → Customize → Rahman landing page** to select product/collection sources and images. Existing image picker IDs and saved selections must be preserved during code changes.

Under **Header logo**, choose **Logo image** and adjust **Logo width**. If no section logo is selected, the homepage uses the logo from Theme settings; if both are empty, it displays an image placeholder. Logos fit within their space without cropping or stretching.

The Instagram area displays six selected public posts/Reels from `@rahman.textiles_` using Instagram's official embed script, loaded as the gallery approaches the viewport. To select different posts, add **Instagram post** blocks to the landing section and paste public post or Reel URLs. Removing those blocks restores the six default posts. Instagram controls embed availability; this is not an automatically refreshed feed.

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
