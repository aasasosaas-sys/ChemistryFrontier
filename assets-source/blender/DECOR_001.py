"""Field bench and shared detailing / preview helpers for REQ-C008."""
import sys
from pathlib import Path
from math import pi, sin, cos
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import BUILDING_001 as studio
from BUILDING_001 import (start, box, profile, mesh, tube, ball, ring, group,
                          animate, material, bpy, Vector)

S, D, M, C, G, T, A = "Stone", "StoneDark", "Metal", "Copper", "Glass", "Crystal", "Accent"
studio.PALETTE["Moss"] = ("8fb98b", 0, 1)
origin = (0, 0, 0)


def finish_asset(root, span, center, atom=False):
    # Reframe only after export. Keep the original studio floor and lighting.
    render = studio.render

    def preview(path, height, category):
        if atom:
            root.scale = (.174,) * 3
            render(path, 0, "props")
        else:
            root.scale = (1 / span,) * 3
            render(path, center / span / .43, "buildings")

    studio.render = preview
    try:
        studio.export(root, "chemistry" if atom else "props",
                      6000 if atom else 1500, 4 if atom else 3, span)
    finally:
        studio.render = render


def glow(name, color, power):
    shader = material(name).node_tree.nodes.get("Principled BSDF")
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = power


def spin(obj, axis, turns=1):
    keys = [(1+i*15, tuple(i*pi*turns/16 if j == axis else 0 for j in range(3)))
            for i in range(33)]
    track = animate(obj, "rotation_euler", "Idle", keys)
    for layer in track.strips[0].action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for curve in bag.fcurves:
                    for key in curve.keyframe_points:
                        key.interpolation = "LINEAR"


def clear_glass():
    shader = material(G).node_tree.nodes.get("Principled BSDF")
    shader.inputs["Alpha"].default_value = .22


def build():
    r = start("DECOR_001")
    clear_glass()
    box(r,"Worktop",(0,0,.335),(.6,.34,.05),S,.012)
    box(r,"Apron",(0,0,.29),(.54,.29,.05),C,.008)
    box(r,"Shelf",(0,0,.084),(.54,.28,.028),S,.007)
    for x in (-.244,.244):
        for y in (-.115,.115):
            profile(r,"Foot",(x,y,0),[(0,.03),(.035,.03),(.05,.019),(.28,.022)],C,8)
    for x in (-.13,.13):
        box(r,"Pull",(x,-.15,.29),(.08,.018,.013),S,.004)
    for x,y,h,w,neck in [(-.155,.02,.154,.068,.068),(.03,.046,.24,.087,.031),(.18,-.055,.125,.049,.049)]:
        p = (x,y,.36)
        profile(r,"Vessel",p,[(0,w*.9),(.012,w),(h*.68,neck),(h-.012,neck),
                (h,neck+.006),(h,neck-.005),(h*.68,neck-.005),(.012,w-.006)],G,12)
        profile(r,"Solution",p,[(.014,w-.009),(h*.39,(w+neck)*.5-.009)],C if x>0 else S,12)
        for i in range(3):
            if neck == w:
                box(r,"Graduation",(x,y-w,.41+.027*i),(.032 if i%2==0 else .019,.004,.006),C,0)
    tube(r,"Stirrer",(-.17,.02,.38),(-.098,.02,.59),.006,C,sides=6)
    finish_asset(r,.6,.268)


if __name__ == "__main__":
    build()
