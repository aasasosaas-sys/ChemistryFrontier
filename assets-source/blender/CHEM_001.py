"""REQ-C008 / CHEM_001."""
import sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from DECOR_001 import *


def build():
    r = start("CHEM_001")
    # Carbon-12 schematic. Nucleon sizes and electron paths are illustrative.
    studio.PALETTE[T] = ("a9dcea",0,.15)
    glow(T,(.32,.68,1),.48)
    glow(A,(1,.32,.055),.11)
    for sign in (-1,1):
        for i in range(5):
            a = 2*pi*i/5 + sign*pi/10
            p = (.325*cos(a),.325*sin(a),sign*.164)
            proton = (i%2 == 0) == (sign>0)
            ball(r,"Proton" if proton else "Neutron",p,(.209,)*3,A if proton else M,14,8)
        ball(r,"Proton" if sign<0 else "Neutron",(0,0,.364*sign),(.209,)*3,A if sign<0 else M,14,8)

    for name,count,radius,tilt,azimuth in [
            ("K",2,.85,-1.46,.72),("L",4,1.398,1.26,.17)]:
        shell = group(name+"Shell",r)
        shell.rotation_euler = (tilt,0,azimuth)
        ring(shell,"Orbit",origin,radius,.022,C,sides=64)
        carrier = group(name+"Electrons",shell)
        for i in range(count):
            a = 2*pi*i/count + (.36 if count==4 else .18)
            p = (radius*cos(a),radius*sin(a),0)
            ball(carrier,"Electron",p,(.101,)*3,T,14,8)
            ring(carrier,"Socket",p,.104,.012,C,(pi/2,0,a),12)
        spin(carrier,2,2 if count==2 else 1)
    finish_asset(r,1,0,True)


if __name__ == "__main__":
    build()
