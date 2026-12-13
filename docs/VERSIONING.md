# Versioned docs

Each documented major lives on its own subdomain, like PrimeNG:

| Address | Shows | Built from |
|---|---|---|
| `tesserang.com` | Landing page | `main` |
| `tesserang.dev` | Docs of the newest major | `main` |
| `v1.tesserang.dev` | Docs frozen at v1 | branch `v1` |
| `v2.tesserang.dev` | Docs frozen at v2 | branch `v2` |

The header's version picker reads `versions.json`. Old sites fetch it from `https://tesserang.dev/versions.json`
(CORS is allowed in `projects/website/public/_headers`) and fall back to their own copy, so an old version also
lists newer releases.

## Cut a new major (example: v2 while v1 is current)

1. **Freeze the old docs.** Create the branch from the last commit of the old major:
   `git branch v1 <commit>` and `git push origin v1`.
   In `projects/website/src/app/version.ts` on that branch `DOCS_VERSION` stays `'1'`.
   In `projects/website/public/versions.json` on that branch, change the v1 `url` to `https://v1.tesserang.dev`.
2. **Move `main` forward.** Set `DOCS_VERSION = '2'` and edit `versions.json`:
   ```json
   {
     "latest": "2",
     "versions": [
       { "major": "2", "label": "v2", "url": "https://tesserang.dev", "note": "latest" },
       { "major": "1", "label": "v1", "url": "https://v1.tesserang.dev" }
     ]
   }
   ```
3. **Cloudflare Pages.** Branch deploys already build every branch. Under the `tesserang` project, add the custom
   domain `v1.tesserang.dev` and point it to the `v1` branch alias (Settings, Custom domains; or add a CNAME to
   `v1.tesserang.pages.dev`). Do this once per major.
4. **Check.** Open `v1.tesserang.dev`, switch versions in the picker and confirm the same page opens in the other version.

## Notes

- The picker keeps the current path when switching (`/select` on v1 opens `/select` on v2). A page that does not exist
  in the other version falls back to the app's not-found page.
- `tesserang.dev` and every `v<N>.tesserang.dev` redirect `/` to `/components` (see `app.ts`).
- Only `main` carries the landing page that `tesserang.com` serves.
