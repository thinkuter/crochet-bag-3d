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
- Yarn-level work (specs/yarn-level), installed or fetched in jobs only unless noted:
  - CT2Yarn (code MIT, scan data CC BY 4.0, DOI 10.5281/zenodo.22822228), reference yarn paths for checks.
  - three-mesh-bvh (MIT), BVH for the no-intersection check (C-2).
  - pyknotid (MIT), linking numbers for the interlock check (C-3).
  - Knots Made Easy by Behnam Azimi (MIT, github.com/behnamazimi/knots), rope physics and knot steps for T024 (the only T024 engine).
  - Jolt Physics by Jorrit Rouwe and JoltPhysics.js (MIT), soft-body cloth for T060 (used in Horizon Forbidden West and Death Stranding 2).
  - PositionBasedDynamics by Jan Bender (MIT), Cosserat rods: T024 fallback only if Knots Made Easy fails C-11.
  - DisMech dismech-rods (GPL-3.0), offline yarn relaxation for T034 (later, Actions only).
  - three-gpu-pathtracer (MIT), photoreal stills; cord material is three.js MeshPhysicalMaterial anisotropy + sheen (T022).
- HDRI: Poly Haven "Studio Small 09" (CC0), linked, not committed.
