"""REQ-C008 / DECOR_007."""
import sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from DECOR_001 import *


def build():
    r = start("DECOR_007")
    glow(A,(1,.72,.34),1.8)
    profile(r,"Pedestal",origin,[(0,.112),(.041,.112),(.065,.087),(.16,.072),(.2,.048)],S,12)
    profile(r,"Shaft",origin,[(.16,.062),(.207,.063),(.237,.036),(.91,.026),(.98,.064)],C,12)
    for h in (.253,.86):
        tube(r,"Collar",(0,0,h),(0,0,h+.026),.047,S)
    profile(r,"Cup",origin,[(.935,.045),(.985,.106),(1,.106)],C,12)
    ball(r,"Globe",(0,0,1.1),(.143,)*3,A,16,10)
    for angle in (0,pi/2):
        ring(r,"Guard",(0,0,1.1),.147,.007,C,(pi/2,0,angle),18)
    profile(r,"Finial",origin,[(1.211,.099),(1.24,.087),(1.262,.033),(1.307,.012)],C,12)
    finish_asset(r,1.31,.65)


if __name__ == "__main__":
    build()
