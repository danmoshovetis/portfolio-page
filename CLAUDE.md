# portfolio-page — notes for Claude

Daniel Moshovetis's personal site: a first-person 3D desk scene (Three.js r170, no build step).

- Live: https://portfolio-page-two-jade.vercel.app (Vercel project `portfolio-page`, team "Daniel's projects"; every push to `main` deploys in ~30 s)
- Repo: github.com/danmoshovetis/portfolio-page

## Layout

- `index.html` — UI overlay (name tag, menu, panel, hint, loading/error screen) and the import map for Three.js from jsDelivr.
- `src/main.js` — the whole scene: room, desk, monitors on a dual arm, keyboard, mouse, desk mat, PC on a stand, wall shelf with the SymBot model, bookshelf (NASA certificate frame, bamboo, LED strips), framed UCF diploma, résumé papers, interactions and animation loop.
- `src/textures.js` — canvas-drawn textures (wood, wall, window, placeholders, plaque, pump screen, topo mat…).
- `src/github-screen.js`, `src/github-data.js` — interactive GitHub app on the curved ultrawide (live API on the site, `data/github.json` fallback).
- `src/linkedin-screen.js` — interactive LinkedIn profile (visitor view) on the 27" monitor, from `data/linkedin.json` (hand-maintained; LinkedIn has no API).
- `src/config.js` — personal details, links, asset paths.
- `scripts/fetch-github.mjs` + `.github/workflows/refresh-github-data.yml` — nightly snapshot incl. the contribution calendar (GraphQL, includes private contributions).
- `scripts/build_resume.py` — builds the résumé PDF (`--web` = public copy without phone, written to `assets/`). The full copy stays out of git (`/Daniel_Moshovetis_Resume.pdf` in `.gitignore`).

## Patterns to reuse

- **Inspectable objects**: register in `INSPECTABLE[key] = { obj, w, h, center?, rest, hoverFx }`, tag meshes with `tagHot(obj, key)`, add `hover`, `LABELS`, `PANELS` entries and optionally `GLOW` + `glowMats` (matte emissive glow while inspected). `fitClear()` frames held objects above the bottom panel.
- **Interactive monitors**: `SCREENS[key]` objects with `toCanvas(uv)`, `hover`, `click` (returns `{url}`), `scroll`, `reset`.
- **Shelf placement**: `SURFACES.wallShelf` and `SURFACES.bookshelf[]` give exact surface heights/extents.
- Menu buttons use `data-go="<key>"`.

## Gotchas (each one has bitten us)

- Never name a local `T` — it shadows the `textures.js` namespace and blanks the page.
- `Object3D.lookAt` aims +Z; use a `THREE.Camera` when you need "in front of the camera".
- `.gitignore` names without a leading `/` match in every folder.
- Animations run on wall-clock time; keep heavy lights out (RectAreaLights were replaced by fake light pools). Shadow map updates only while something moves.
- The Claude workspace can't load Three.js (CDN blocked), so the full scene can't be rendered there. Canvas-only modules (screens, textures) can be checked in headless Chrome with a stub `three` import map; the scene itself needs a screenshot from Daniel.
- Paper/certificates use `MeshLambertMaterial` (no glare); the résumé texture is ~screen-sized and drops mipmapping while held.

## Open items

- Title decided (Dec 2026): "Robotics Application Engineer" everywhere (site, plaque, résumé, LinkedIn screen data). Daniel's real LinkedIn profile still says "Applications"; he updates that himself.
- Résumé: Symbotic bullets need metrics; AWS cert still "(IP)"; NASA title/dates differ from LinkedIn ("Systems Engineering Intern, Jan–Jun 2023" vs "KSC - Digital Transformation Intern, Jan–May 2023").
- LinkedIn skills list (16) was proposed by Claude — Daniel to confirm.
- GitHub: profile has no name/bio/location/photo yet; only one public repo. New pixel-art avatar delivered (upload pending).
- Offered, not built: WebGL/software-rendering fallback (light mode + 2D page), custom domain or cleaner `.vercel.app` name.
- SymBot model built from photos; details still being tuned from Daniel's screenshots.
