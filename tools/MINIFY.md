# Minified CSS and JS

Pages load `/style.min.css` and `/script.min.js`, not `style.css` and `script.js`.
Keep editing `style.css` and `script.js` (readable source), then rebuild the
minified copies and bump the `?v=` number in every page.

Rebuild (needs esbuild: `npm install esbuild` in any temp folder):

```
esbuild style.css  --minify --target=chrome61,safari11,firefox60,edge79 --outfile=style.min.css
esbuild script.js  --minify --target=chrome61,safari11,firefox60,edge79 --outfile=script.min.js
```

Then bump the version in all pages, for example `script.min.js?v=13` to `?v=14`,
including the templates in `tools/town-pages/build.mjs` and `tools/generate_jobs.py`.

Known issue kept on purpose: `style.css` has stray `<style>` / `</style>` tags around
line 2382. Browsers ignore the `.town-hero` rule inside them and the `.projects-grid`
rule right after. The minified file keeps the same behaviour. Fixing it would change
how town heroes and project grids look, so test before cleaning it up.
