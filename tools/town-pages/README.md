# Town pages

Town pages for a district are generated from one data file:

    node tools/town-pages/build.mjs tools/town-pages/pathanamthitta.json

This rewrites `solar-company-in-<district>/<town>/index.html` for every town in the file.
Edit the JSON, then rebuild. Do not hand-edit generated pages; the next build overwrites them.

Towns not listed in the JSON (for example Thiruvalla) are left alone, but still appear in the
"Solar installation near ..." links.

## Adding a real installation

Add it to the town's `projects` list. Only add installations that really happened:

    { "title": "4 kW on-grid system – Konni", "image": "/images/projects/konni-4kw.webp",
      "points": ["Commissioned March 2026", "Saves about ₹4,000 a month"] }

Put the photo in `images/projects/` with a lowercase file name (the live server is case-sensitive),
ideally a 1280 px wide `.webp` under 150 KB.

When a town has no projects of its own, the page shows the Adoor and Thiruvalla installations
under "Recent installations in <district> district".

## Prices and subsidy

The price table lives in `build.mjs` (`PRICES`). PM Surya Ghar for Kerala homes:
₹30,000 per kW for the first 2 kW, ₹18,000 for the third kW, maximum ₹78,000.
