"""REQ-C008 / DECOR_003."""
import sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from DECOR_001 import *


def build():
    r = start("DECOR_003")
    profile(r,"Foot",origin,[(0,.17),(.03,.195),(.07,.172),(.08,.13)],S,12,(1,1.24))
    profile(r,"Lamp",(0,-.074,.08),[(0,.067),(.039,.061),(.05,.048)],C,10)
    tube(r,"Mirror",(0,-.074,.13),(0,-.074,.138),.044,T)
    for a,b in [((0,.12,.05),(0,.19,.33)),((0,.19,.33),(0,.14,.5)),((0,.14,.5),(0,-.062,.54))]:
        tube(r,"Arm",a,b,.053,S,sides=8)
    box(r,"Stage",(0,-.026,.224),(.32,.33,.041),C,.009)
    box(r,"Slide",(0,-.074,.25),(.18,.075,.01),T,.003)
    for x in (-.087,.087):
        box(r,"Clip",(x,-.046,.261),(.019,.134,.012),S,.003)
    for side in (-1,1):
        tube(r,"FocusWheel",(0,.16,.36),(.088*side,.16,.36),.066,C,sides=12)
        tube(r,"FineFocus",(.088*side,.16,.36),(.11*side,.16,.36),.033,T)
    profile(r,"Barrel",(0,-.074,0),[(.404,.058),(.44,.08),(.57,.08),(.6,.055)],S,12)
    tube(r,"Turret",(0,-.074,.38),(0,-.074,.414),.087,C)
    for i in (-1,0,1):
        tube(r,"Objective",(.046*i,-.074,.389),(.082*i,-.074,.292+.024*abs(i)),.024,C,.019,8)
    tube(r,"Ocular",(0,-.074,.56),(0,-.177,.745),.046,C,.036)
    tube(r,"Eyecup",(0,-.163,.72),(0,-.184,.758),.056,S)
    tube(r,"Lens",(0,-.184,.758),(0,-.187,.764),.036,T)
    finish_asset(r,.78,.39)


if __name__ == "__main__":
    build()
