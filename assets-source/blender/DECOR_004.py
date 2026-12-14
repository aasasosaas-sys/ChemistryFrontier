"""REQ-C008 / DECOR_004."""
import sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from DECOR_001 import *


def build():
    r = start("DECOR_004")
    for x,paint,h in [(-.133,T,.56),(.133,S,.49)]:
        p = (x,0,0)
        profile(r,"Boot",p,[(0,.105),(.02,.12),(.069,.12),(.078,.112)],C,12)
        profile(r,"Cylinder",p,[(.07,.113),(h-.101,.113),(h-.06,.104),(h-.024,.077),(h,.043)],paint,14)
        for z in (.114,h-.137):
            tube(r,"Band",(x,0,z),(x,0,z+.021),.116,C,sides=12)
        profile(r,"Valve",p,[(h,.047),(h+.03,.047),(h+.03,.02),(h+.089,.02)],C,8)
        ring(r,"Wheel",(x,0,h+.089),.049,.009,C,sides=10)
        for a in range(2):
            box(r,"Spoke",(x,0,h+.089),(.092,.009,.01),C,0).rotation_euler.z=a*pi/2
        tube(r,"Gauge",(x,0,h+.04),(x,-.057,h+.04),.036,C)
        tube(r,"Dial",(x,-.057,h+.04),(x,-.06,h+.04),.029,S)
        box(r,"Needle",(x+.005,-.063,h+.047),(.005,.004,.026),C,0,.6)
    finish_asset(r,.68,.33)


if __name__ == "__main__":
    build()
