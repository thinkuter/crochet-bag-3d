# assets/INDEX.md

Reusable parts for the bag page. All code here was written by free models in GitHub Actions
(see waves/) and is licensed GPL-3.0 with the repo.

| Asset | Path | Status | Made by | Licence / credit |
|---|---|---|---|---|
| Yarn material module (beige `#CFBC9C`, black `#161616`; kinds sc, bobble, cord; MeshPhysicalMaterial + sheen + procedural normal/roughness) | js/yarn-material.js | ready (check passed) | nemotron-ultra (NVIDIA free API), wave w1 | GPL-3.0; uses three.js (MIT) |
| Whole bag GLB, Draco, 7 meshes, 0.246 x 0.163 x 0.083 m | glb/bag.glb | ready (check passed) | gemini-flash, blender/build_bag.py, wave w1 | GPL-3.0; Blender (GPL), Draco (Apache-2.0) |
| Bobble flap GLB, Draco | glb/flap.glb | ready | same | same |
| Black stripe GLB, Draco | glb/stripe.glb | ready | same | same |
| Baked textures (normal, AO, roughness) | textures/ | pending (blender-bake wave) | - | - |
| Studio HDRI (link only, not stored) | https://polyhaven.com/a/studio_small_09 | link | Poly Haven | CC0 |
| Body preview render | shots/body.png | preview | nemotron-ultra, wave w2 | GPL-3.0 |

Ideas credited (no code copied): woolshader (MIT), ProceduralFabricSwatch (no licence, ideas only),
infinigen (BSD-3), three-gpu-pathtracer (MIT).
