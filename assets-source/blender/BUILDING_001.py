"""Build the starter lab. Shared Blender primitives and export setup for REQ-C001."""
import json
import struct
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector


PALETTE = {
    "Stone": ("d6cfc0", 0, .9),
    "StoneDark": ("7d756b", 0, .95),
    "Metal": ("b8c0c8", .8, .35),
    "Copper": ("c47a4a", .9, .4),
    "Glass": ("a9dcea", 0, .05),
    "Crystal": ("7fd3c8", 0, .15),
    "Accent": ("f0b35a", .3, .5),
    "PlayerColor": ("e8e8e8", .2, .5),
}


def material(name):
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    color, metal, rough = PALETTE[name]
    rgb = [int(color[i:i+2], 16) / 255 for i in (0, 2, 4)]
    linear = [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in rgb]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*linear, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    if name == "Glass":
        shader.inputs["Alpha"].default_value = .45
        mat.surface_render_method = "BLENDED"
    mat.diffuse_color = (*linear, 1)
    return mat


def group(name, parent=None, at=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = at
    return obj


def start(name, building=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.render.fps = 30
    root = group(name)
    if building:
        return root, [group(f"LV{i}", root) for i in range(1, 6)]
    return root


def finish(obj, name, parent, mat):
    obj.name = name
    obj.parent = parent
    obj.data.materials.append(material(mat))
    return obj


def box(parent, name, at, size, mat, bevel=.025, angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    obj = bpy.context.object
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.rotation_euler.y = angle
    if bevel:
        mod = obj.modifiers.new("RoundedEdges", "BEVEL")
        mod.width = bevel
        mod.segments = 2 if bevel >= .04 else 1
        mod.harden_normals = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
        normals = obj.modifiers.new("FaceNormals", "WEIGHTED_NORMAL")
        bpy.ops.object.modifier_apply(modifier=normals.name)
    return finish(obj, name, parent, mat)


def mesh(parent, name, at, vertices, faces, mat, smooth=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = at
    for poly in data.polygons:
        poly.use_smooth = smooth
    return finish(obj, name, parent, mat)


def profile(parent, name, at, rings, mat, sides=16, stretch=(1, 1), closed=False):
    """Lathe profile as (height, radius) pairs, ordered from bottom to top."""
    vertices = [(r * cos(i * 2*pi/sides) * stretch[0],
                 r * sin(i * 2*pi/sides) * stretch[1], h)
                for h, r in rings for i in range(sides)]
    faces = []
    for j in range(len(rings) if closed else len(rings)-1):
        k = (j+1) % len(rings)
        for i in range(sides):
            n = (i+1) % sides
            faces.append((j*sides+i, j*sides+n, k*sides+n, k*sides+i))
    if not closed:
        faces += [tuple(reversed(range(sides))),
                  tuple(range(len(vertices)-sides, len(vertices)))]
    return mesh(parent, name, at, vertices, faces, mat)


def tube(parent, name, a, b, radius, mat, tip=None, sides=10):
    d = Vector(b) - Vector(a)
    obj = profile(parent, name, (Vector(a)+Vector(b))/2,
                  [(-d.length/2, radius), (d.length/2, radius if tip is None else tip)], mat, sides)
    obj.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return obj


def ball(parent, name, at, size, mat, sides=12, rings=6):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=sides, ring_count=rings, location=at)
    obj = bpy.context.object
    obj.scale = size
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return finish(obj, name, parent, mat)


def ring(parent, name, at, radius, thickness, mat, rotation=(0, 0, 0), sides=20):
    cross = [(thickness*sin(i*2*pi/6), radius + thickness*cos(i*2*pi/6)) for i in range(6)]
    obj = profile(parent, name, at, cross, mat, sides, closed=True)
    obj.rotation_euler = rotation
    return obj


def plinth(parent, width, depth):
    box(parent, "LimestoneFoundation", (0, 0, .067), (width, depth, .134), "Stone", .046)
    box(parent, "InsetDeck", (0, 0, .139), (width-.12, depth-.12, .062), "Stone", .022)


def flag(parent, at, mat):
    x, y, z = at
    tube(parent, "Flagpole", (x,y,z), (x,y,z+.4), .018, mat, sides=6)
    vertices = [(0,0,.39), (.12,-.019,.41), (.25,.019,.36),
                (.25,.019,.22), (.12,-.019,.27), (0,0,.25)]
    sheet = mesh(parent, "ExpeditionPennant", at, vertices, [(0,5,4,1), (1,4,3,2)], mat)
    solid = sheet.modifiers.new("ClothThickness", "SOLIDIFY")
    solid.thickness = .008
    bpy.context.view_layer.objects.active = sheet
    bpy.ops.object.modifier_apply(modifier=solid.name)


def animate(obj, prop, name, keys):
    original = getattr(obj, prop).copy()
    for frame, value in keys:
        setattr(obj, prop, value)
        obj.keyframe_insert(data_path=prop, frame=frame)
    action = obj.animation_data.action
    track = obj.animation_data.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name, keys[0][0], action)
    strip.extrapolation = "NOTHING"
    obj.animation_data.action = None
    track.mute = True
    setattr(obj, prop, original)
    return track


def export(root, category, triangle_limit, material_limit, height, level_one_limit=None):
    repo = Path(__file__).resolve().parents[2]
    path = repo / "public/assets/models" / category / f"{root.name}.glb"
    preview = repo / "assets-source/previews" / f"{root.name}.png"
    for output in (path, preview):
        output.parent.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    animated = [obj for obj in scene.objects if obj.animation_data]
    rest = [(obj, obj.location.copy(), obj.rotation_euler.copy(), obj.scale.copy())
            for obj in animated]
    tracks = [track for obj in animated for track in obj.animation_data.nla_tracks]
    for track in tracks:
        track.mute = False
    # Sample the static scene beyond the strips, while still exporting their keys.
    rest_frame = int(max((strip.frame_end for track in tracks for strip in track.strips), default=0)) + 1
    scene.frame_set(rest_frame)
    bpy.ops.export_scene.gltf(filepath=str(path), export_yup=True,
                              export_draco_mesh_compression_enable=False,
                              export_current_frame=True,
                              export_anim_slide_to_zero=True,
                              export_animation_mode="NLA_TRACKS")
    for track in tracks:
        track.mute = True
    scene.frame_set(1)
    for obj, location, rotation, scale in rest:
        obj.location, obj.rotation_euler, obj.scale = location, rotation, scale
    data = path.read_bytes()
    magic, version, size, json_size, chunk = struct.unpack_from("<4sIIII", data)
    assert (magic, version, size, chunk) == (b"glTF", 2, len(data), 0x4E4F534A)
    gltf = json.loads(data[20:20+json_size])
    assert "KHR_draco_mesh_compression" not in gltf.get("extensionsUsed", [])
    counts = [sum(gltf["accessors"][p["indices"]]["count"]//3 for p in m["primitives"])
              for m in gltf["meshes"]]

    def triangles(index):
        node = gltf["nodes"][index]
        return (counts[node["mesh"]] if "mesh" in node else 0) + sum(
            triangles(child) for child in node.get("children", []))

    total = sum(triangles(i) for i in gltf["scenes"][0]["nodes"])
    materials = len(gltf["materials"])
    assert total <= triangle_limit and materials <= material_limit, (total, materials)
    levels = {node["name"]: triangles(i) for i, node in enumerate(gltf["nodes"])
              if node.get("name") in {f"LV{n}" for n in range(1,6)}}
    if category == "buildings":
        assert len(levels) == 5 and all(levels.values())
    if level_one_limit:
        assert levels["LV1"] <= level_one_limit, levels
    print(f"ASSET {root.name}: {total} triangles, {materials} materials; "
          f"levels={levels}; clips={[a['name'] for a in gltf.get('animations', [])]}", flush=True)
    render(preview, height, category)


def render(path, height, category):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.32,.42,.57,1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .35
    scene.view_settings.view_transform = "AgX"
    if category == "vehicles":
        # Show how the replaceable stripe reads with a player color.
        shader = material("PlayerColor").node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = (.114,.451,.356,1)
    target = Vector((0, 0, height * .43 if category != "props" else 0))
    dims = height if category == "buildings" else (1 if category == "vehicles" else .58)
    bpy.ops.object.camera_add(location=target + Vector((4,-7,4.7))*dims)
    scene.camera = bpy.context.object
    scene.camera.rotation_euler = (target-scene.camera.location).to_track_quat("-Z","Y").to_euler()
    scene.camera.data.type = "ORTHO"
    scene.camera.data.ortho_scale = dims * (1.52 if category == "buildings" else 1.55)
    scene.camera.data.clip_end = 200
    ground = -.265 if category == "props" else -.004
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,ground))
    floor = bpy.data.materials.new("StudioFloor")
    floor.use_nodes = True
    floor.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.082,.128,.155,1)
    bpy.context.object.data.materials.append(floor)
    for label, pos, power, size, color in (
        ("Key", (-3,-4,6), 290, 4, (1,.83,.68)),
        ("Fill", (4,-2,3), 160, 3, (.60,.80,1)),
        ("Rim", (1,4,5), 350, 3, (.85,.94,1)),
    ):
        bpy.ops.object.light_add(type="AREA", location=Vector(pos)*dims)
        lamp = bpy.context.object
        lamp.name = label
        lamp.data.energy = power*dims*dims
        lamp.data.shape = "DISK"
        lamp.data.size = size*dims
        lamp.data.color = color
        lamp.rotation_euler = (target-lamp.location).to_track_quat("-Z","Y").to_euler()
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def build():
    root, (base, annex, dome, antenna, crown) = start("BUILDING_001", True)
    plinth(base, 1.8, 1.8)
    box(base, "Office", (-.38,.10,.48), (.78,1.04,.65), "Stone", .055)
    box(base, "EntranceFrame", (-.38,-.43,.37), (.34,.09,.43), "Metal")
    box(base, "EntranceGlazing", (-.38,-.482,.39), (.22,.025,.31), "Glass", .013)
    box(base, "FrontStair", (-.38,-.57,.19), (.45,.20,.08), "Stone")
    for x in (-.585,-.175):
        box(base, "OfficeSidelight", (x,-.426,.59), (.11,.035,.15), "Glass", .012)
    # Folded copper roof and raised standing seams.
    for side in (-1,1):
        angle = side * .46
        x = -.38 + side*.21
        box(base, "CopperRoof", (x,.1,.94), (.485,1.17,.075), "Copper", .025, angle)
        for y in (-.42,-.16,.10,.36,.62):
            box(base, "StandingSeam", (x,y,.982), (.46,.015,.016), "Copper", 0, angle)
    tube(base, "VentShaft", (-.56,.4,1), (-.56,.4,1.51), .069, "Metal")
    tube(base, "VentHood", (-.56,.4,1.50), (-.56,.4,1.60), .12, "Copper", .085)
    # Barrel-vault greenhouse. Positive game Z is negative Blender Y.
    x, spring, radius = .43, .71, .326
    box(base, "GreenhouseSill", (x,0,.245), (.69,1.27,.15), "Stone")
    vertices = []
    for y in (-.61,.61):
        vertices += [(x+radius,.0+y,.31)] + [
            (x+radius*cos(i*pi/8), y, spring+radius*sin(i*pi/8)) for i in range(9)
        ] + [(x-radius,y,.31)]
    outline = len(vertices)//2
    faces = [tuple(range(outline)), tuple(reversed(range(outline, 2*outline)))]
    faces += [(i, i+outline, (i+1)%outline+outline, (i+1)%outline) for i in range(outline)]
    mesh(base, "BarrelVaultGlazing", (0,0,0), vertices, faces, "Glass")
    for y in (-.61,0,.61):
        arch = [(x+radius*cos(i*pi/8),y,spring+radius*sin(i*pi/8)) for i in range(9)]
        for a,b in zip(arch,arch[1:]):
            tube(base, "VaultRib", a,b,.018,"Metal",sides=5)
        for side in (-1,1):
            tube(base, "Mullion", (x+side*radius,y,.31),(x+side*radius,y,spring),.021,"Metal",sides=6)
    box(base, "CultivationBench", (x,0,.42), (.49,1.11,.11), "Copper")
    for z in (.32,.71,1.035):
        tube(base, "LongitudinalRail", (x+radius if z==.71 else x,-.62,z),
             (x+radius if z==.71 else x,.62,z), .018, "Metal", sides=6)
    box(annex, "SampleLocker", (-.34,.66,.41), (.62,.31,.52), "Stone", .05)
    box(annex, "LockerCap", (-.34,.66,.68), (.68,.34,.08), "Copper")
    box(annex, "LockerWindow", (-.34,.485,.46), (.34,.035,.19), "Glass")
    tube(dome, "ObservatoryCollar", (-.33,-.13,1.0), (-.33,-.13,1.36), .23, "Metal", .19)
    ball(dome, "ObservationDome", (-.33,-.13,1.40), (.205,.205,.19), "Glass")
    ring(dome, "DomeFlange", (-.33,-.13,1.40), .19,.023,"Copper")
    tube(antenna, "AntennaMast", (.67,.53,.63), (.67,.53,1.89), .038, "Metal", .021)
    tube(antenna, "SignalCrossbar", (.52,.53,1.77), (.82,.53,1.77), .022, "Copper")
    for x in (.52,.82):
        ball(antenna, "SignalReceiver", (x,.53,1.79), (.046,.046,.07), "Glass", 8, 4)
    tube(crown, "ResonatorPedestal", (.42,0,1.03), (.42,0,1.84), .09, "Metal", .052)
    ring(crown, "Resonator", (.42,0,2.08), .282,.038,"Copper",(pi/2,0,.22))
    ball(crown, "ResonatorCore", (.42,0,2.08), (.112,.112,.15),"Glass")
    flag(crown, (-.59,-.07,1.18), "Copper")
    # Animate a neutral wrapper so the five level branches stay independent.
    animate(root, "scale", "Build", [(1,(1,1,.04)), (19,(1,1,1))])
    export(root, "buildings", 4000, 4, 2.4, 1500)


if __name__ == "__main__":
    build()
