"""REQ-C008 / DECOR_008."""
import sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from DECOR_001 import *


def build():
    r = start("DECOR_008")
    for i,offset in enumerate((-.38,.38)):
        tree = group(("Tree_A","Tree_B")[i],r,(offset,0,0))
        profile(tree,"Trunk",origin,[(0,.098),(.09,.066),(.58,.041)],D,8)
        for j in range(3):
            a = j*2*pi/3+i
            x,y = .18*cos(a),.18*sin(a)
            tube(tree,"Branch",(0,0,.27),(x,y,.59),.038,D,.02,7)
            tube(tree,"Root",(0,0,.064),(x*.8,y*.8,.021),.047,D,.018,6)
        clusters = [(-.14,0,.66,.22),(.14,.03,.72,.215),(0,-.115,.76,.2),(0,0,.935,.24)]
        if i:
            clusters = [(0,0,.59,.298),(.045,0,.81,.24),(-.02,0,1.035,.174)]
        for j,(x,y,z,w) in enumerate(clusters):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=w,location=(x,y,z))
            crown = studio.finish(bpy.context.object,"Crown",tree,"Moss" if j%2 else T)
            crown.rotation_euler.z = j*.71
            crown.scale.z = 1.28 if i else 1.05
    finish_asset(r,1.5,.61)


if __name__ == "__main__":
    build()
