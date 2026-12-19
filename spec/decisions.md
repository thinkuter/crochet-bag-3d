# Decisions (binding for every part)
- D1 Frame and sizes: see contract.md (metres, origin = body centre, +z = front).
- D2 Colours: beige #CFBC9C, black #161616, gold #D4A64A (metallic). Background #000.
- D3 HDRI: Poly Haven "Studio Small 09" (CC0), https://polyhaven.com/a/studio_small_09, 2k file https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/studio_small_09_2k.hdr (link only, not committed). Fallback RoomEnvironment.
- D4 Blender 4.5.18 (download.blender.org) runs only inside GitHub jobs. Bakes go to assets/textures, GLBs (Draco) to assets/.
- D5 No CDNs, no network in parts (except the HDRI url), no images except generated/baked ones, no photos.
- D6 Instanced meshes for bobbles, chain links and tassel strands; no per-frame allocation; pixel ratio <= 2.
- D7 Reused ideas: woolshader (MIT) and infinigen fabric (BSD-3) may inspire shader structure (credit kept); ProceduralFabricSwatch has no licence, so ideas only, no code.
- D8 (planner) Agents: own write-check-repair loop (farm/agent.mjs) on free OpenAI-compatible APIs. Freebuff excluded (its terms forbid automated agents, UNVERIFIED full text). OpenCode/Kilo/Cline CLIs not used in wave 1: headless key setup UNVERIFIED.
