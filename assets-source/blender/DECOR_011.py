"""REQ-C008 / DECOR_011."""
import sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from DECOR_001 import *


def build():
    r = start("DECOR_011")
    profile(r,"Tower",origin,[(0,.166),(.061,.166),(.099,.127),(.94,.056)],S,12)
    for z,w in [(.092,.136),(.842,.079)]:
        tube(r,"Band",(0,0,z),(0,0,z+.042),w,C)
    box(r,"Generator",(0,.03,.96),(.186,.35,.177),S,.035)
    for y in (.046,.092,.138):
        box(r,"Vent",(0,y,.96),(.195,.019,.086),C,.004)
    tube(r,"Axle",(0,0,.96),(0,-.223,.96),.06,C)
    rotor = group("Blades",r,(0,-.209,.96))
    for i in range(3):
        arm = group("Sail",rotor)
        arm.rotation_euler.y = i*2*pi/3
        tube(arm,"Spar",origin,(0,0,.182),.026,C,sides=8)
        foil = profile(arm,"Airfoil",origin,[(.123,.032),(.212,.069),(.538,.034),(.57,.019)],S,8,(1,.3))
        foil.rotation_euler.z = .24
        tip = profile(arm,"Tip",origin,[(.506,.039),(.548,.034)],T,8,(1,.34))
        tip.rotation_euler.z = .24
    ball(rotor,"Hub",origin,(.096,.105,.096),C)
    ball(rotor,"Cap",(0,-.086,0),(.046,.035,.046),T)
    spin(rotor,1,2)
    finish_asset(r,1.54,.76)


if __name__ == "__main__":
    build()
