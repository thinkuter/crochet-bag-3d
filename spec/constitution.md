# Constitution (crochet-bag-3d)
1. One subject: the bag described in spec.md. Nothing else on the page.
2. Free models write all product code (src/, blender/, pattern/, test/e2e.mjs). The planner writes spec, harness and checks only. A failed part goes back to a free model with the check output; the planner never patches product code.
3. Licence GPL-3.0. Reused parts keep their licence and are credited in assets/INDEX.md and README.md. No CC BY-NC(-SA) text, no photos, no keys, no personal details in the repo.
4. iPhone first: 390x844, 60 fps target. Instancing, LOD, Draco GLB, KTX2/webp textures, no per-frame allocation.
5. Look: pure black #000, thin colourful 1px outlines, Apple system font (-apple-system, system-ui), fewest words, line icons, all text in one bottom panel except the short headline upper-left.
6. Done = checks pass + 390x844 screenshots + zero console errors + fps measured + pattern solves.
