"""REQ-C008 / DECOR_009."""
import sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from DECOR_001 import *


def build():
    r = start("DECOR_009")
    shader = material(T).node_tree.nodes.get("Principled BSDF")
    shader.inputs["Alpha"].default_value = .69
    material(T).surface_render_method = "BLENDED"
    profile(r,"Matrix",origin,[(0,.252),(.046,.298),(.103,.226)],D,9,(1,.82))
    for i in range(8):
        a = i*2*pi/7
        h = (.41,.27,.48,.34,.25,.19,.29,.62)[i]
        d = .156 if i<7 else 0
        w = .062+h*.055
        p = (d*cos(a),d*sin(a),.071)
        prism = profile(r,"Quartz",p,[(0,w*.83),(h*.17,w),(h*.77,w),(h,w*.09)],T,6)
        prism.rotation_euler = (0,.16 if i==7 else .46,a)
        core = profile(r,"Inclusion",p,[(0,w*.63),(h*.38,w*.55),(h*.64,.005)],G,6)
        core.rotation_euler = prism.rotation_euler
        rock = profile(r,"HostRock",p,[(-.032,.094),(.033,.076),(.058,.04)],D,6)
        rock.rotation_euler.z = a
    finish_asset(r,.76,.328)


if __name__ == "__main__":
    build()
