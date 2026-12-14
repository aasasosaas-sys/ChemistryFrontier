"""Element tile and the shared limestone tile geometry."""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

import bpy

from BUILDING_001 import group, mesh, profile, render, start


def tile(name):
    root = start(name)
    base = group("TileBase", root)
    for label, mat, rings in (
        ("Foundation", "StoneDark", [(0,1.018),(.035,1.078),(.099,1.10),(.153,1.10)]),
        ("LimestoneDeck", "Stone", [(.153,1.10),(.241,1.10),(.276,1.073),(.3,1.027)]),
    ):
        shape = profile(base,label,(0,0,0),rings,mat,6)
        shape.rotation_euler.z = pi/2
    return root, group("Emblem", root)


def relief(parent, name, outline, top=.321):
    n = len(outline)
    vertices = [(x,y,z) for z in (.295,top) for x,y in outline]
    faces = [tuple(reversed(range(n))), tuple(range(n,2*n))]
    faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return mesh(parent,name,(0,0,0),vertices,faces,"Accent")


def orbit(parent, angle, top):
    n = 16
    # Four rings form the outer wall, top, inner wall and underside.
    vertices = []
    for rx,ry,z in ((.58,.235,.296),(.58,.235,top),(.526,.181,top),(.526,.181,.296)):
        for i in range(n):
            t = 2*pi*i/n
            x,y = rx*cos(t),ry*sin(t)
            vertices.append((x*cos(angle)-y*sin(angle),x*sin(angle)+y*cos(angle),z))
    faces = [(j*n+i,j*n+(i+1)%n,((j+1)%4)*n+(i+1)%n,((j+1)%4)*n+i)
             for j in range(4) for i in range(n)]
    mesh(parent,"ElectronOrbit",(0,0,0),vertices,faces,"Accent")


def save(root):
    repo = Path(__file__).resolve().parents[2]
    model = repo / "public/assets/models/environment" / f"{root.name}.glb"
    preview = repo / "assets-source/previews" / f"{root.name}.png"
    model.parent.mkdir(parents=True,exist_ok=True)
    preview.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(model),export_yup=True,
                              export_draco_mesh_compression_enable=False)
    # Use the same studio as the facilities, with a frame sized for the tile.
    render(preview,1.75,"buildings")


def build():
    root, emblem = tile("TILE_001")
    orbit(emblem,-pi/3,.316)
    orbit(emblem,pi/3,.323)
    profile(emblem,"Nucleus",(0,0,0),[(.295,.101),(.316,.101),(.329,.084)],"Accent",8)
    save(root)


if __name__ == "__main__":
    build()
