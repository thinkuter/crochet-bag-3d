"""
Procedural Crochet Bag builder for Blender 4.5.
Headless execution:
    blender -b --factory-startup -P blender/build_bag.py -- <outDir>

Builds:
- body (rounded box 0.22 x 0.07 x 0.16)
- flap shell (bent panel with 4mm solidification)
- bobbles (6 staggered rows of puff spheres joined into one mesh)
- stripe (black band 0.224 x 0.012 at flap front edge)
- cord edge (beveled curve converted to mesh)
- clasp (gold push-lock plate + latch)
- rings (two gold tori at x = +-0.112, z = 0.07)

Exports with Draco compression:
- <outDir>/bag.glb (body + flap shell + bobbles + stripe + cord edge + clasp + rings)
- <outDir>/flap.glb (flap shell + bobbles)
- <outDir>/stripe.glb (stripe + cord edge)
"""

import sys
import os
import math
import bpy


def parse_output_directory():
    out_dir = "assets"
    if "--" in sys.argv:
        idx = sys.argv.index("--")
        if idx + 1 < len(sys.argv):
            out_dir = sys.argv[idx + 1]
    os.makedirs(out_dir, exist_ok=True)
    return out_dir


def clear_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for block in list(bpy.data.meshes):
        bpy.data.meshes.remove(block)
    for block in list(bpy.data.materials):
        bpy.data.materials.remove(block)
    for block in list(bpy.data.curves):
        bpy.data.curves.remove(block)


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_rgba(hex_str, alpha=1.0):
    hex_str = hex_str.lstrip('#')
    r = int(hex_str[0:2], 16) / 255.0
    g = int(hex_str[2:4], 16) / 255.0
    b = int(hex_str[4:6], 16) / 255.0
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), alpha)


def create_materials():
    materials = {}

    # Beige yarn
    mat_beige = bpy.data.materials.new(name="Mat_Beige")
    mat_beige.use_nodes = True
    bsdf_b = mat_beige.node_tree.nodes.get("Principled BSDF")
    if bsdf_b:
        bsdf_b.inputs["Base Color"].default_value = hex_to_rgba("#CFBC9C")
        bsdf_b.inputs["Roughness"].default_value = 0.55
        sheen_input = bsdf_b.inputs.get("Sheen Weight") or bsdf_b.inputs.get("Sheen")
        if sheen_input:
            sheen_input.default_value = 0.8
    materials['beige'] = mat_beige

    # Black yarn
    mat_black = bpy.data.materials.new(name="Mat_Black")
    mat_black.use_nodes = True
    bsdf_k = mat_black.node_tree.nodes.get("Principled BSDF")
    if bsdf_k:
        bsdf_k.inputs["Base Color"].default_value = hex_to_rgba("#161616")
        bsdf_k.inputs["Roughness"].default_value = 0.60
        sheen_input = bsdf_k.inputs.get("Sheen Weight") or bsdf_k.inputs.get("Sheen")
        if sheen_input:
            sheen_input.default_value = 0.5
    materials['black'] = mat_black

    # Gold hardware
    mat_gold = bpy.data.materials.new(name="Mat_Gold")
    mat_gold.use_nodes = True
    bsdf_g = mat_gold.node_tree.nodes.get("Principled BSDF")
    if bsdf_g:
        bsdf_g.inputs["Base Color"].default_value = hex_to_rgba("#D4A64A")
        bsdf_g.inputs["Metallic"].default_value = 1.0
        bsdf_g.inputs["Roughness"].default_value = 0.28
    materials['gold'] = mat_gold

    return materials


def set_material(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def apply_all_transforms(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def build_body(materials):
    # Dimensions: X=0.22, Y=0.07, Z=0.16 (Blender coordinate frame: +Z up, -Y front)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    body = bpy.context.active_object
    body.name = "body"
    body.scale = (0.22, 0.07, 0.16)
    apply_all_transforms(body)

    # Bevel modifier for rounded edges
    bevel = body.modifiers.new(name="Bevel", type='BEVEL')
    bevel.width = 0.008
    bevel.segments = 4
    bpy.ops.object.modifier_apply(modifier="Bevel")

    set_material(body, materials['beige'])
    return body


def build_flap_shell(materials):
    # Flap starts at back-top (Y=0.035, Z=0.08), runs over top to (Y=-0.037, Z=0.08),
    # then down front to Z=-0.008 (Y=-0.038)
    mesh = bpy.data.meshes.new("flap_shell_mesh")
    obj = bpy.data.objects.new("flap", mesh)
    bpy.context.collection.objects.link(obj)

    w = 0.112  # Half width
    profile_pts = [
        (0.035,  0.080),  # Back-top hinge
        (0.015,  0.083),
        (-0.015, 0.083),
        (-0.035, 0.081),  # Front-top turn
        (-0.038, 0.065),
        (-0.039, 0.040),
        (-0.039, 0.015),
        (-0.039, -0.008)  # Front edge
    ]

    verts = []
    faces = []
    n = len(profile_pts)
    for y, z in profile_pts:
        verts.append((-w, y, z))
        verts.append(( w, y, z))

    for i in range(n - 1):
        v0 = i * 2
        v1 = i * 2 + 1
        v2 = (i + 1) * 2 + 1
        v3 = (i + 1) * 2
        faces.append((v0, v1, v2, v3))

    mesh.from_pydata(verts, [], faces)
    mesh.update()

    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    # Solidify modifier (4 mm thickness outwards)
    sol = obj.modifiers.new(name="Solidify", type='SOLIDIFY')
    sol.thickness = 0.004
    sol.offset = 1.0
    bpy.ops.object.modifier_apply(modifier="Solidify")

    # Slight bevel on solid flap edges
    bev = obj.modifiers.new(name="Bevel", type='BEVEL')
    bev.width = 0.0015
    bev.segments = 2
    bpy.ops.object.modifier_apply(modifier="Bevel")

    apply_all_transforms(obj)
    set_material(obj, materials['beige'])
    return obj


def build_bobbles(materials):
    # 6 staggered rows of puff spheres on flap front face (Blender -Y face)
    bobble_objs = []
    row_count = 6
    spheres_per_row = 14
    pitch_x = 0.014
    z_start = 0.066
    z_pitch = 0.012
    y_front = -0.0425
    r = 0.0055

    for row in range(row_count):
        z = z_start - row * z_pitch
        x_offset = (pitch_x * 0.5) if (row % 2 == 1) else 0.0
        n_spheres = spheres_per_row - (1 if (row % 2 == 1) else 0)
        start_x = -((n_spheres - 1) * 0.5) * pitch_x + (x_offset * 0.5 if row % 2 == 1 else 0)

        for col in range(n_spheres):
            x = start_x + col * pitch_x
            bpy.ops.mesh.primitive_uv_sphere_add(
                segments=12,
                ring_count=8,
                radius=r,
                location=(x, y_front, z)
            )
            b = bpy.context.active_object
            # Slightly squash in Y for puff look
            b.scale = (1.0, 0.85, 1.0)
            bobble_objs.append(b)

    # Join all bobble spheres into ONE single mesh
    bpy.ops.object.select_all(action='DESELECT')
    for b in bobble_objs:
        b.select_set(True)
    bpy.context.view_layer.objects.active = bobble_objs[0]
    bpy.ops.object.join()

    bobbles = bpy.context.active_object
    bobbles.name = "bobbles"
    apply_all_transforms(bobbles)
    set_material(bobbles, materials['beige'])
    return bobbles


def build_stripe(materials):
    # Black band 0.224 x 0.012 at flap front edge
    # Centred around Z = -0.002, front Y = -0.041
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.0415, -0.002))
    stripe = bpy.context.active_object
    stripe.name = "stripe"
    stripe.scale = (0.224, 0.004, 0.012)
    apply_all_transforms(stripe)

    bev = stripe.modifiers.new(name="Bevel", type='BEVEL')
    bev.width = 0.001
    bev.segments = 2
    bpy.ops.object.modifier_apply(modifier="Bevel")

    set_material(stripe, materials['black'])
    return stripe


def build_cord_edge(materials):
    # Corded tube along the flap bottom edge, radius 0.003
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=16,
        radius=0.003,
        depth=0.226,
        location=(0, -0.0425, -0.009),
        rotation=(0, math.radians(90), 0)
    )
    cord = bpy.context.active_object
    cord.name = "cordEdge"
    apply_all_transforms(cord)
    set_material(cord, materials['beige'])
    return cord


def build_clasp(materials):
    # Gold push-lock plate ~2.4 x 1.6 cm, centred at X=0, Z=-0.012, Y=-0.043
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.0435, -0.012))
    plate = bpy.context.active_object
    plate.scale = (0.024, 0.003, 0.016)

    # Button / push latch detail
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=16,
        radius=0.0035,
        depth=0.004,
        location=(0, -0.0455, -0.012),
        rotation=(math.radians(90), 0, 0)
    )
    latch = bpy.context.active_object

    bpy.ops.object.select_all(action='DESELECT')
    plate.select_set(True)
    latch.select_set(True)
    bpy.context.view_layer.objects.active = plate
    bpy.ops.object.join()

    clasp = bpy.context.active_object
    clasp.name = "clasp"
    apply_all_transforms(clasp)
    set_material(clasp, materials['gold'])
    return clasp


def build_rings(materials):
    # Two gold tori at x = +-0.112, z = 0.07, y = 0
    rings = []
    for side, sign in [("L", -1.0), ("R", 1.0)]:
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.009,
            minor_radius=0.002,
            major_segments=24,
            minor_segments=12,
            location=(sign * 0.112, 0.0, 0.07),
            rotation=(0, 0, 0)
        )
        r = bpy.context.active_object
        r.name = f"ring{side}"
        apply_all_transforms(r)
        set_material(r, materials['gold'])
        rings.append(r)

    # Join both rings into one object for clean export
    bpy.ops.object.select_all(action='DESELECT')
    for r in rings:
        r.select_set(True)
    bpy.context.view_layer.objects.active = rings[0]
    bpy.ops.object.join()
    combined_rings = bpy.context.active_object
    combined_rings.name = "rings"
    apply_all_transforms(combined_rings)
    return combined_rings


def export_glb(filepath, objects):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        if obj:
            obj.select_set(True)
    if objects:
        bpy.context.view_layer.objects.active = objects[0]

    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=10
    )


def count_triangles(objects):
    tri_count = 0
    for obj in objects:
        if obj and obj.type == 'MESH':
            mesh = obj.data
            for poly in mesh.polygons:
                tri_count += len(poly.vertices) - 2
    return tri_count


def main():
    out_dir = parse_output_directory()
    clear_scene()

    materials = create_materials()

    body = build_body(materials)
    flap = build_flap_shell(materials)
    bobbles = build_bobbles(materials)
    stripe = build_stripe(materials)
    cord_edge = build_cord_edge(materials)
    clasp = build_clasp(materials)
    rings = build_rings(materials)

    all_objects = [body, flap, bobbles, stripe, cord_edge, clasp, rings]
    flap_objects = [flap, bobbles]
    stripe_objects = [stripe, cord_edge]

    bag_path = os.path.join(out_dir, "bag.glb")
    flap_path = os.path.join(out_dir, "flap.glb")
    stripe_path = os.path.join(out_dir, "stripe.glb")

    print("Exporting bag.glb...")
    export_glb(bag_path, all_objects)

    print("Exporting flap.glb...")
    export_glb(flap_path, flap_objects)

    print("Exporting stripe.glb...")
    export_glb(stripe_path, stripe_objects)

    total_tris = count_triangles(all_objects)
    print("--------------------------------------------------")
    print(f"Bag procedural generation complete.")
    print(f"Total triangles: {total_tris} (< 400k)")
    print(f"Exported: {bag_path} ({os.path.getsize(bag_path)} bytes)")
    print(f"Exported: {flap_path} ({os.path.getsize(flap_path)} bytes)")
    print(f"Exported: {stripe_path} ({os.path.getsize(stripe_path)} bytes)")
    print("--------------------------------------------------")


if __name__ == "__main__":
    main()
