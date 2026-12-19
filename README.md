# crochet-bag-3d
A phone-first website that presents one crochet bag in 3D: a boxy beige flap crossbody (22 x 16 x 7 cm, glossy cord) with six staggered bobble rows, one black stripe at the flap edge, a gold push-lock clasp, a gold curb chain and a tassel.

- Spec Kit: `spec/` (constitution, spec, contract, plan, tasks, decisions).
- Code is written by free AI models running in GitHub Actions (`.github/workflows/agents.yml`, `farm/agent.mjs`): each part is written, checked in headless Chrome or Blender, and sent back to the model with the failure until it passes. Results: `scoreboard.tsv`.
- Reusable assets and credits: `assets/INDEX.md`.

## Credits and licences
- This repo: GPL-3.0 (see LICENSE).
- three.js (MIT), installed in jobs only. puppeteer-core (Apache-2.0), jobs only.
- Blender 4.5 (GPL-2.0-or-later), run in jobs only; outputs belong to this repo.
- CrochetPARADE (GPL-3.0, codeberg.org/crochetparade/CrochetPARADE), used in jobs to solve the pattern; `farm/solve-cdp.mjs` drives it.
- Ideas (no code copied): woolshader by nicolasgfx (MIT), Infinigen fabric materials by Princeton VL (BSD-3-Clause).
- HDRI: Poly Haven "Studio Small 09" (CC0), linked, not committed.
