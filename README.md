# desk-portfolio

Personal site for Daniel Moshovetis: a first-person desk scene built with Three.js.

- Left monitor: lean in, open GitHub
- Right monitor: lean in, open LinkedIn
- Papers: pick up the résumé
- Degree on the wall: inspect it like a game item (drag to rotate, scroll to zoom)

No build step. Three.js (r170) loads from jsDelivr through an import map.

## Run locally

```bash
npx serve .        # or: python3 -m http.server 8080
```

ES modules need a server; opening `index.html` from disk won't work.

## Make it yours

Everything personal is in `src/config.js`:

| Field | What to put there |
|---|---|
| `linkedin.url`, `linkedin.handle` | Your LinkedIn profile |
| `resume.pdf` | e.g. `assets/resume.pdf` |
| `resume.previewImage` | PNG of page 1, shown on the paper you pick up |
| `degree.image` | PNG/JPG of your digital diploma, e.g. `assets/degree.png` |
| `degree.title`, `degree.year` | Shown on the drawn placeholder and résumé preview |

Put files in `assets/`.

## Files

- `index.html`: UI overlay and import map
- `src/main.js`: scene, animations, interaction
- `src/textures.js`: canvas-drawn screens, résumé preview, diploma placeholder, wood
- `src/config.js`: your details

## Deploy

GitHub Pages: Settings → Pages → Deploy from branch → `main` / root.
