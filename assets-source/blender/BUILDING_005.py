"""Hexagonal greenhouse for crystal research."""
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from math import cos, pi, sin

from BUILDING_001 import box, export, flag, mesh, plinth, profile, start, tube


def crystal(parent, x, y, z, height, radius, mat):
    return profile(parent, "PrismaticSample", (x,y,z),
                   [(0,radius*.67),(.16*height,radius),(.69*height,radius),(height,.008)],
                   mat, 6)


def build():
    root, (base, annex, gallery, mast, crown) = start("BUILDING_005", True)
    plinth(base, 1.8, 1.8)
    profile(base, "HexagonalLaboratory", (0,0,0),
            [(.17,.68),(.22,.74),(.60,.74),(.68,.71)], "Stone", 6)
    box(base, "EntranceFrame", (0,-.65,.40), (.34,.15,.45), "Metal")
    box(base, "EntranceGlass", (0,-.734,.42), (.23,.025,.29), "Glass", .011)
    box(base, "EntranceStep", (0,-.72,.198), (.48,.22,.08), "Stone")
    angles = [i*pi/3 for i in range(6)]
    sill = [(.70*cos(a),.70*sin(a),.68) for a in angles]
    eaves = [(.70*cos(a),.70*sin(a),1.12) for a in angles]
    ridge = [(.38*cos(a),.38*sin(a),1.41) for a in angles]
    panels = [(i,(i+1)%6,6+(i+1)%6,6+i) for i in range(6)]
    panels += [(6+i,6+(i+1)%6,12+(i+1)%6,12+i) for i in range(6)]
    panels.append(tuple(range(12,18)))
    mesh(base, "GreenhouseGlazing", (0,0,0), sill+eaves+ridge, panels, "Glass")
    for i in range(6):
        tube(base, "HexagonalPier", sill[i], eaves[i], .036, "Metal", sides=6)
        tube(base, "RoofRafter", eaves[i], ridge[i], .029, "Metal", sides=5)
        tube(base, "EavesRail", eaves[i], eaves[(i+1)%6], .023, "Metal", sides=5)
        tube(base, "RoofRim", ridge[i], ridge[(i+1)%6], .025, "Metal", sides=5)
    for x,y,h,r in ((-.25,.04,.56,.16),(.17,.16,.67,.20),(.26,-.28,.39,.12)):
        crystal(base,x,y,.68,h,r,"PlayerColor")
    profile(annex, "SpecimenAirlock", (.63,-.53,0),
            [(.17,.18),(.21,.21),(.49,.21),(.55,.16)], "Stone", 6)
    crystal(annex,.63,-.53,.55,.28,.105,"Glass")
    profile(gallery, "UpperSpecimenDeck", (0,0,0),
            [(1.40,.32),(1.44,.42),(1.51,.37)], "Metal", 6)
    for x in (-.22,.22):
        crystal(gallery,x,0,1.50,.29,.096,"Glass")
    tube(mast, "SensorMast", (-.62,.45,.19), (-.62,.45,1.86), .045, "Metal", .022, 6)
    tube(mast, "SensorArm", (-.62,.45,1.78),(-.38,.45,1.78),.024,"Metal",sides=6)
    crystal(mast,-.38,.45,1.76,.18,.065,"Glass")
    profile(crown,"CrystalMount",(0,0,0),[(1.51,.12),(1.62,.17),(1.68,.13)],"Metal",6)
    crystal(crown,0,0,1.67,.70,.176,"Glass")
    crystal(crown,.15,-.05,1.66,.41,.108,"PlayerColor")
    flag(crown,(-.62,.45,1.87),"PlayerColor")
    export(root,"buildings",4500,4,2.37,1500)


if __name__ == "__main__":
    build()
