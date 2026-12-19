#!/usr/bin/env python3
"""blender/bake_textures.py

Headless Blender 4.5 script to bake procedural yarn textures.

Usage:
    blender -b --factory-startup -P blender/bake_textures.py -- <outDir>

Outputs (PNG 8-bit, 1024x1024, Non-Color):
    sc_normal.png, sc_ao.png, sc_rough.png,
    bobble_normal.png, bobble_ao.png, bobble_rough.png
"""
import bpy
import os
import sys
import time


def main():
    t0 = time.time()

    def log(msg):
        print(f"[{time.time() - t0:7.1f}s] {msg}", flush=True)

    # ---- parse output dir ----
    outDir = "."
    if "--" in sys.argv:
        idx = sys.argv.index("--")
        if idx + 1 < len(sys.argv):
            outDir = sys.argv[idx + 1]
    os.makedirs(outDir, exist_ok=True)
    log(f"outDir={outDir}")

    # ---- clear scene ----
    for collection in (
        bpy.data.objects,
        bpy.data.meshes,
        bpy.data.materials,
        bpy.data.textures,
        bpy.data.images,
        bpy.data.node_groups,
    ):
        for item in list(collection):
            try:
                collection.remove(item)
            except Exception:
                pass
    log("scene cleared")

    # ---- cycles / bake settings ----
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.render.bake.margin = 8
    scene.render.bake.use_selected_to_active = True
    scene.render.bake.use_cage = True
    scene.render.bake.cage_extrusion = 0.01
    scene.render.bake.use_clear = True
    log("cycles configured (CPU, 16 samples, margin 8)")

    # ---- helpers ----
    def create_plane(name, size=0.1):
        mesh = bpy.data.meshes.new(name + "_mesh")
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        h = size / 2.0
        mesh.from_pydata(
            [(-h, -h, 0.0), (h, -h, 0.0), (h, h, 0.0), (-h, h, 0.0)],
            [],
            [[0, 1, 2, 3]],
        )
        uv = mesh.uv_layers.new(name="UVMap")
        uv.data[0].uv = (0.0, 0.0)
        uv.data[1].uv = (1.0, 0.0)
        uv.data[2].uv = (1.0, 1.0)
        uv.data[3].uv = (0.0, 1.0)
        mesh.update()
        return obj

    def safe_set(obj, **kwargs):
        for key, value in kwargs.items():
            try:
                setattr(obj, key, value)
            except Exception:
                pass

    def add_subsurf(obj, levels=6):
        mod = obj.modifiers.new("Subsurf", "SUBSURF")
        mod.levels = levels
        mod.render_levels = levels
        return mod

    def make_texture(name, kind):
        tex = bpy.data.textures.new(name, kind.upper())
        if kind == "clouds":
            safe_set(tex, noise_scale=3.0)
            safe_set(tex, noise_type="SOFT_NOISE")
            safe_set(tex, noise_depth=5)
        elif kind == "voronoi":
            safe_set(tex, noise_scale=4.0)
            safe_set(tex, feature="F1")
            safe_set(tex, distance_metric="EUCLIDEAN")
        return tex

    def add_displace(obj, tex, strength):
        mod = obj.modifiers.new("Displace", "DISPLACE")
        mod.texture = tex
        mod.strength = strength
        mod.mid_level = 0.0
        try:
            mod.direction = "NORMAL"
        except Exception:
            pass
        return mod

    def new_image(name):
        img = bpy.data.images.new(name, width=1024, height=1024)
        img.colorspace_settings.name = "Non-Color"
        img.file_format = "PNG"
        return img

    def build_material(name, kind):
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        nt = mat.node_tree
        nodes = nt.nodes
        links = nt.links
        nodes.clear()

        output = nodes.new("ShaderNodeOutputMaterial")
        output.location = (700, 0)
        bsdf = nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.location = (300, 0)
        try:
            bsdf.inputs["Roughness"].default_value = 0.6
        except Exception:
            pass

        tex_coord = nodes.new("ShaderNodeTexCoord")
        tex_coord.location = (-900, 300)
        mapping = nodes.new("ShaderNodeMapping")
        mapping.location = (-650, 300)
        try:
            mapping.inputs["Scale"].default_value = (4.0, 4.0, 4.0)
        except Exception:
            pass
        links.new(tex_coord.outputs["UV"], mapping.inputs["Vector"])

        # procedural driver for bump
        if kind == "sc":
            driver = nodes.new("ShaderNodeTexWave")
            driver.location = (-400, 300)
            try:
                driver.wave_type = "BANDS"
            except Exception:
                pass
            try:
                driver.inputs["Scale"].default_value = 40.0
            except Exception:
                pass
        else:
            driver = nodes.new("ShaderNodeTexVoronoi")
            driver.location = (-400, 300)
            try:
                driver.feature = "F1"
                driver.distance = "EUCLIDEAN"
            except Exception:
                pass
            try:
                driver.inputs["Scale"].default_value = 20.0
            except Exception:
                pass

        # fibre fuzz noise
        noise = nodes.new("ShaderNodeTexNoise")
        noise.location = (-400, -200)
        try:
            noise.inputs["Scale"].default_value = 30.0
        except Exception:
            pass

        bump = nodes.new("ShaderNodeBump")
        bump.location = (0, 0)
        try:
            bump.inputs["Strength"].default_value = 0.2
            bump.inputs["Distance"].default_value = 0.01
        except Exception:
            pass

        # connect driver -> bump height
        height_sock = bump.inputs["Height"] if "Height" in bump.inputs else bump.inputs[0]
        links.new(driver.outputs[0], height_sock)
        links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

        # roughness variation from noise
        links.new(mapping.outputs["Vector"], noise.inputs[0])
        links.new(noise.outputs[0], bsdf.inputs["Roughness"])
        links.new(mapping.outputs["Vector"], driver.inputs[0])

        links.new(bsdf.outputs["BSDF"], output.inputs["Surface"])

        # image texture nodes that receive the bakes
        n_normal = nodes.new("ShaderNodeTexImage")
        n_normal.location = (-300, 300)
        n_normal.name = "img_normal"
        n_ao = nodes.new("ShaderNodeTexImage")
        n_ao.location = (-300, 0)
        n_ao.name = "img_ao"
        n_rough = nodes.new("ShaderNodeTexImage")
        n_rough.location = (-300, -300)
        n_rough.name = "img_rough"

        return mat, {"NORMAL": n_normal, "AO": n_ao, "ROUGHNESS": n_rough}

    BAKES = [("NORMAL", "normal"), ("AO", "ao"), ("ROUGHNESS", "rough")]

    def bake_swatch(kind):
        log(f"=== swatch: {kind} ===")
        # high-res geometry: subdivided + displaced (real geometry, modifiers unapplied)
        high = create_plane(kind + "_high")
        add_subsurf(high, 6)
        tex = make_texture(kind + "_tex", "clouds" if kind == "sc" else "voronoi")
        strength = 0.003 if kind == "sc" else 0.008
        add_displace(high, tex, strength)
        log(f"  high-res geometry ready ({kind})")

        # low-res flat target with UVs
        low = create_plane(kind + "_low")

        # material + bake target images
        mat, nodes_by_type = build_material(kind + "_mat", kind)
        low.data.materials.append(mat)
        images = {btype: new_image(kind + "_" + ext + "_img") for btype, ext in BAKES}
        for btype, ext in BAKES:
            nodes_by_type[btype].image = images[btype]

        # select high + low, active = low (selected-to-active)
        bpy.ops.object.select_all(action="DESELECT")
        high.select_set(True)
        low.select_set(True)
        bpy.context.view_layer.objects.active = low

        for btype, ext in BAKES:
            bt = time.time()
            nt = mat.node_tree
            nt.nodes.active = nodes_by_type[btype]
            scene.render.bake.use_clear = True
            try:
                bpy.ops.object.bake(type=btype)
            except Exception as exc:
                log(f"  ERROR baking {btype} for {kind}: {exc}")
                continue
            fp = os.path.join(outDir, f"{kind}_{ext}.png")
            img = images[btype]
            img.filepath_raw = fp
            img.save()
            log(f"  baked {btype:10s} -> {fp} ({time.time() - bt:5.1f}s)")

    bake_swatch("sc")
    bake_swatch("bobble")

    log(f"DONE total time {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
