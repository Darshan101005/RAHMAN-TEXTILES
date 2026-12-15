# Rahman Textiles project instructions

This repository is for the **Rahman Textiles** Shopify theme. Do not reuse ZIAK store details, theme IDs, branding, links, or contact information.

## Confirmed brand and contact details

- Business: **Rahman Textiles — Clothing & Fabrics**, Kallakurichi. The business sells wholesale, but the owner prefers clothing-focused storefront copy without repeated "wholesale" headings or labels.
- Address: **No. 5, Opposite Jumma Masjid, Durugam Road, Kallakurichi**. Display with proper capitalization and readable lines: "No. 5, Opposite Jumma Masjid," / "Durugam Road," / "Kallakurichi." Do not use the owner's unformatted lowercase text.
- Phone: **+91 9566418243** (`tel:+919566418243`). The owner confirmed that the repeated number was a mistake; keep this single contact number.
- Primary contact email: **rahmantextiles27@gmail.com**.
- Additional contact/support email: **harismb208@gmail.com**.
- Instagram: **https://www.instagram.com/rahman.textiles_/** (`@rahman.textiles_`). The supplied QR tracking parameters are not needed for the profile destination.
- Categories: **Sarees, Dress Materials, Fabrics, Kurtis, Tops, Chudidhars, Nightwear, and Men’s Clothing**.
- The storefront source for these values is `snippets/rahman-brand.liquid`. Reuse it on the landing page, shared footer, contact page, and social links; update that source if the owner supplies a correction. Do not fall back to another business's demo data or the account's billing details.
- Use natural clothing and fabric copy. The owner confirmed free delivery above a minimum order value and orders accepted across Tamil Nadu and other states. Keep the announcement general: no minimum amount has been supplied. Do not invent quantities, discounts, further shipping promises, opening hours, certifications, reviews, or tailoring services.
- The homepage header uses an editable logo image, with an image placeholder when no logo is selected. Use the landing section's Header logo picker; preserve other saved image selections.
- Instagram posts use public post/Reel embeds. Their selected URLs can be changed through the landing section's Instagram post blocks. These are selected posts, not an automatically refreshed feed.

## Before editing

- Read this file and inspect the existing code and `git status` before making changes. Preserve unrelated local edits.
- The Rahman Textiles store is `d9r1p5-8z.myshopify.com`. The live theme was named `Rahman` with ID `197249663298` when checked on 2026-12-13. **Verify the store and current live theme ID with Shopify before every deployment; never assume the ID is still current.**
- Before changing any existing theme file, pull **only the relevant latest live files** into a separate backup/staging folder. Apply the requested changes to those live versions so edits made in Shopify's theme editor are preserved. Do not pull over the working copy.

## Protect store content and settings

- Protect uploaded pictures, videos, content, and theme settings.
- Never push `config/settings_data.json`.
- Do not overwrite templates, section groups, or image settings unless the requested change explicitly requires it and the user approves it.
- Check every changed file against the staged live version before deployment. Keep the upload list limited to files changed for the request.

## Design and behavior

- Match supplied designs carefully: fonts, spacing, alignment, image proportions, icons, and responsive layouts. Avoid cropped, stretched, overlapping, or off-centre images.
- Verify that links and buttons use the intended destinations. Use only confirmed Rahman Textiles contact details; ask when essential details are missing.

## Testing and deployment

- Test changes before deployment. Report what automated checks establish and what still needs actual visual or device testing.
- Never perform a full theme push. Push only the exact changed files to the **freshly confirmed** store and live theme ID, always with `--nodelete`. For example:

  ```powershell
  shopify theme push --store <confirmed-store> --theme <confirmed-theme-id> --allow-live --nodelete --only assets/changed-file.js --only sections/changed-section.liquid
  ```

- `--nodelete` prevents remote deletion; it does **not** prevent an uploaded file from overwriting remote settings or editor changes. Targeted pushes and merging the latest live files are both required.
- Push only when the requested work authorizes deployment. If Shopify login is required, explain the blocker and help reconnect. Never claim deployment succeeded without Shopify confirmation.
- After an authorized push, verify the updated files are being served. Do not use Kimi WebBridge or browser automation unless the user explicitly requests it; the user can check the visual result.
- In the final report, briefly explain what changed, list exactly what was deployed, and state whether images and settings were untouched. Stop when the requested work is finished.
