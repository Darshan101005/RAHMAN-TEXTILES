# Rahman Textiles

Shopify theme workspace for **Rahman Textiles**. The local files are a Dawn-based theme (the local schema identifies Dawn 16.2.0). This project is separate from ZIAK.

## Store and repository

- Shopify store: `d9r1p5-8z.myshopify.com`
- Live theme: `Rahman`, ID `197249663298` when checked on 2026-12-13. Confirm the live theme again before any deployment.
- GitHub repository: [Darshan101005/RAHMAN-TEXTILES](https://github.com/Darshan101005/RAHMAN-TEXTILES)

The folder has the standard Shopify theme directories: `assets`, `config`, `layout`, `locales`, `sections`, `snippets`, and `templates`. Store contact details and approved external links have not been documented here yet; do not invent or copy them from another project.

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
