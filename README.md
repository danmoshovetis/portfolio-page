# portfolio-page

Personal website to showcase my skills and work/education history: a first-person desk scene built with Three.js.

Live: https://portfolio-page-two-jade.vercel.app (Vercel, deploys from `main`)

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

## GitHub screen data

The ultrawide is an interactive GitHub view (repos, README preview, activity, languages).
It loads live from the GitHub API on the deployed (Vercel) site, and falls back to `data/github.json`,
which `.github/workflows/refresh-github-data.yml` regenerates every night
(run it once by hand from the Actions tab after the first push). Locally:

```bash
GITHUB_TOKEN=<token> npm run fetch:github
```

Pin 4–6 repositories on your GitHub profile; pinned ones are shown first.

## Files

- `index.html`: UI overlay and import map
- `src/main.js`: scene, animations, interaction
- `src/textures.js`: canvas-drawn screens, résumé preview, diploma placeholder, wood
- `src/config.js`: your details
- `src/github-screen.js`, `src/github-data.js`: the interactive GitHub monitor
- `scripts/fetch-github.mjs`: writes `data/github.json`

## Deploy

Vercel, imported from this repo: Framework Preset **Other**, no build command, output directory = root.
Every push to `main` deploys to production; other branches get preview URLs.
