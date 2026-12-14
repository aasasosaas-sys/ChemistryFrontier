"""REQ-C008 / DECOR_006."""
import sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from DECOR_001 import *


def build():
    r = start("DECOR_006")
    profile(r,"Post",origin,[(0,.105),(.06,.105),(.105,.05),(.85,.039),(.885,.055),(.93,.013)],C,10)
    for sign,z in [(1,.724),(-1,.485)]:
        arm = group("Pointer",r,(0,-.06,z))
        arm.rotation_euler.z = sign*.18
        arm.rotation_euler.y = (1-sign)*pi/2
        box(arm,"Board",(.025,0,0),(.49,.068,.145),S,.012)
        box(arm,"Head",(.27,0,0),(.179,.07,.179),S,.01,pi/4)
        for side in (-1,1):
            box(arm,"Chevron",(.277,-.039,.032*side),(.106,.014,.025),T,.005,.68*side)
        box(arm,"Stripe",(.028,-.039,0),(.38,.012,.029),T,.004)
        for x in (-.155,.158):
            tube(arm,"Rivet",(x,-.04,0),(x,-.052,0),.016,C,sides=8)
    finish_asset(r,.94,.46)


if __name__ == "__main__":
    build()
