"""Rounded dice with raised electron pips in game face order."""
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from mathutils import Vector

from BUILDING_001 import box, export, group, profile, start

DIAGONAL = [(-1,1),(1,-1)]
CORNERS = DIAGONAL + [(1,1),(-1,-1)]
FACES = [
    ((0,0,1), [(0,0)]),                        # game +Y = 1
    ((0,-1,0), DIAGONAL),                      # game +Z = 2
    ((1,0,0), DIAGONAL+[(0,0)]),               # game +X = 3
    ((-1,0,0), CORNERS),                       # game -X = 4
    ((0,1,0), CORNERS+[(0,0)]),                # game -Z = 5
    ((0,0,-1), CORNERS+[(-1,0),(1,0)]),        # game -Y = 6
]


def build():
    root = start("PROP_001")
    box(root,"PorcelainBody",(0,0,0),(.5,.5,.5),"Stone",.063)
    for count, (axis, positions) in enumerate(FACES, 1):
        normal = Vector(axis)
        rotation = normal.to_track_quat("Z","Y")
        face = group(f"Face{count}",root,normal*.248)
        face.rotation_euler = rotation.to_euler()
        for u,v in positions:
            radius = .071 if count == 1 else .035
            pip = profile(face, "Nucleus" if count == 1 else "Electron",
                          (.108*u,.108*v,0),
                          [(0,radius),(.011,radius*.88),(.019,radius*.52),(.022,radius*.13)],
                          "Accent", 7)
            for polygon in pip.data.polygons[:21]:
                polygon.use_smooth = True
            colors = pip.data.color_attributes.new(name="PipTint", type="FLOAT_COLOR", domain="CORNER")
            for corner in colors.data:
                corner.color = (.871,.451,.102,1) if count == 1 else (.032,.064,.095,1)
            pip.data.color_attributes.active_color = colors
    accent = pip.data.materials[0]
    nodes = accent.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    tint = nodes.new("ShaderNodeVertexColor")
    tint.layer_name = "PipTint"
    accent.node_tree.links.new(tint.outputs["Color"], shader.inputs["Base Color"])
    export(root,"props",1200,2,.5)


if __name__ == "__main__":
    build()
