"""REQ-C008 / DECOR_012."""
import sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from DECOR_001 import *


def build():
    r = start("DECOR_012")
    studio.PALETTE[A] = ("6b8fd6",.3,.5)
    profile(r,"Foundation",origin,[(0,.183),(.052,.183),(.079,.15)],M,10)
    tube(r,"Pylon",(0,0,.072),(0,0,.372),.07,C,.051)
    tube(r,"TiltJoint",(-.213,0,.366),(.213,0,.366),.059,C)
    panel = group("Array",r,(0,0,.366))
    panel.rotation_euler.x = .58
    for x in (-.157,.157):
        box(panel,"Support",(x,0,.047),(.043,.456,.062),C,.009)
    box(panel,"Frame",(0,0,.088),(.84,.565,.041),M,.01)
    for i in range(6):
        x = (i-2.5)*.131
        for j in range(4):
            box(panel,"Cell",(x,(j-1.5)*.13,.116),(.123,.121,.016),A,.005)
        box(panel,"Busbar",(x,0,.125),(.004,.51,.002),M,0)
    box(panel,"JunctionBox",(0,.138,.043),(.177,.111,.063),C,.008)
    finish_asset(r,.88,.327)


if __name__ == "__main__":
    build()
