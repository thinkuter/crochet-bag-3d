# Tasks
| id | part | files | check |
|---|---|---|---|
| T1 | yarn | src/parts/yarn-material.js | part.html yarn |
| T2 | flap | src/parts/flap.js | part.html flap |
| T3 | stripe | src/parts/stripe.js | part.html stripe |
| T4 | body | src/parts/body.js | part.html body |
| T5 | clasp | src/parts/clasp.js | part.html clasp |
| T6 | chain | src/parts/chain.js | part.html chain |
| T7 | tassel | src/parts/tassel.js | part.html tassel |
| T8 | lighting | src/parts/lighting.js | part.html lighting |
| T9 | shell | index.html, src/main.js, src/style.css | page check with stub parts |
| T10 | tests | test/e2e.mjs | run against checks/fixture |
| T11 | blender-build | blender/build_bag.py | Blender run + GLB bbox + Draco |
| T12 | blender-bake | blender/bake_textures.py | Blender run + 6 PNG 1024, not flat |
| T13 | pattern | pattern/bag.txt | CrochetPARADE solve >= 200 nodes |
Integration (after waves): real parts + shell -> test/e2e.mjs -> screenshots, fps, console errors.
