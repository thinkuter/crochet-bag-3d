# Plan (how)
- Web: three.js r174 (MIT), vendored at build into vendor/three. Parts are independent ES modules (contract.md) so each can be written, checked and replaced alone. Bobbles, chain links and tassel strands are InstancedMesh (one draw call each). LOD: on screens < 500 px wide or when fps < 50, halve instance detail and pixel ratio max 2.
- Blender 4.5 (4.5.18) headless inside GitHub jobs only: procedural geometry + yarn shader, bakes normal/AO/roughness into 1024 PNG, exports Draco GLB. Web can use these baked maps (assets/textures) instead of the canvas normal maps.
- Hero frames: three-gpu-pathtracer (MIT) optional, later wave.
- Agents: farm/agent.mjs (write -> check -> feed failure back, up to 4 rounds) on free models; 3 agents per job, up to 20 jobs; best passing answer per part wins (fewest rounds, then smallest). Scoreboard: scoreboard.tsv.
- Checks: checks/part.html renders one part in headless Chrome (SwiftShader) and asserts the contract; Blender parts are checked by running Blender and reading the GLB/PNG outputs; pattern by solving it with CrochetPARADE (GPL-3.0) in Chrome.
