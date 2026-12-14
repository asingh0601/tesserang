# Versioned docs

The library's major version follows Angular's major (TesseraNG 22 is built for Angular 22). Each documented major lives on its own subdomain, like PrimeNG. Today the current major is 22; the examples below show how v23 would be cut.

| Address | Shows | Built from |
|---|---|---|
| `tesserang.com` | Landing page | `main` |
| `tesserang.dev` | Docs of the newest major | `main` |
| `v22.tesserang.dev` | Docs frozen at v22 | branch `v22` |
| `v23.tesserang.dev` | Docs frozen at v23 | branch `v23` |

The header's version picker reads `versions.json`. Old sites fetch it from `https://tesserang.dev/versions.json`
(CORS is allowed in `projects/website/public/_headers`) and fall back to their own copy, so an old version also
lists newer releases.

## Cut a new major (example: v23 while v22 is current)

1. **Freeze the old docs.** Create the branch from the last commit of the old major:
   `git branch v22 <commit>` and `git push origin v22`.
   In `projects/website/src/app/version.ts` on that branch `DOCS_VERSION` stays `'22'`.
   In `projects/website/public/versions.json` on that branch, change the v22 `url` to `https://v22.tesserang.dev`.
2. **Move `main` forward.** Set `DOCS_VERSION = '23'` and edit `versions.json`:
   ```json
   {
     "latest": "23",
     "versions": [
       { "major": "23", "label": "v23", "url": "https://tesserang.dev", "note": "latest" },
       { "major": "22", "label": "v22", "url": "https://v22.tesserang.dev" }
     ]
   }
   ```
3. **Cloudflare Pages.** Branch deploys already build every branch. Under the `tesserang` project, add the custom
   domain `v22.tesserang.dev` and point it to the `v22` branch alias (Settings, Custom domains; or add a CNAME to
   `v22.tesserang.pages.dev`). Do this once per major.
4. **Check.** Open `v22.tesserang.dev`, switch versions in the picker and confirm the same page opens in the other version.

## Notes

- The picker keeps the current path when switching (`/select` on v22 opens `/select` on v23). A page that does not exist
  in the other version falls back to the app's not-found page.
- `tesserang.dev` and every `v<N>.tesserang.dev` redirect `/` to `/components` (see `app.ts`).
- Only `main` carries the landing page that `tesserang.com` serves.
