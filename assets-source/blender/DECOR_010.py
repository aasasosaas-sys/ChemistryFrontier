"""REQ-C008 / DECOR_010."""
import sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from DECOR_001 import *


def build():
    r = start("DECOR_010")
    # Slatted shipping crate and insulated sample carrier.
    for j in range(4):
        box(r,"Plank",(-.15,0,.044+.084*j),(.337,.31,.083),D,.006)
    for x in (-.296,-.004):
        for y in (-.16,.16):
            box(r,"Batten",(x,y,.176),(.048,.032,.352),C,.005)
            for z in (.041,.307):
                tube(r,"Nail",(x,y,z),(x,y*1.14,z),.009,T,sides=6)
        box(r,"TopRail",(x,0,.343),(.048,.33,.02),C,.004)
    for y in (-.16,.16):
        box(r,"Brace",(-.15,y,.17),(.045,.026,.376),C,.005,.68)
    p = (.194,0,0)
    profile(r,"Dewar",p,[(0,.117),(.029,.141),(.313,.141),(.339,.116)],T,12)
    for z in (.03,.275):
        tube(r,"Strap",(.194,0,z),(.194,0,z+.031),.146,C,sides=12)
    profile(r,"Lid",p,[(.329,.123),(.341,.146),(.378,.146),(.393,.125)],D,12)
    for x in (.133,.255):
        box(r,"GripMount",(x,0,.414),(.023,.04,.061),C,.004)
    box(r,"Grip",(.194,0,.448),(.149,.04,.024),C,.005)
    box(r,"Latch",(.194,-.146,.318),(.058,.029,.088),C,.005)
    finish_asset(r,.72,.268)


if __name__ == "__main__":
    build()
