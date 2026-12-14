"""Circular element lab with a rooftop optical bench."""
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from math import cos, pi, sin

from BUILDING_001 import animate, ball, box, export, flag, group, plinth, profile, ring, start, tube


def build():
    root, (base, annex, gallery, antenna, crown) = start("BUILDING_002", True)
    plinth(base, 2, 1.8)
    profile(base, "Drum", (0,.03,0), [(.16,.71),(.23,.76),(.71,.72),(.79,.76),(.85,.71)], "Stone", 20)
    profile(base, "CopperCornice", (0,.03,0), [(.73,.74),(.75,.78),(.81,.78),(.83,.73)], "Copper", 20)
    box(base, "Entrance", (0,-.72,.37), (.39,.15,.42), "Copper", .043)
    box(base, "EntranceGlazing", (0,-.80,.40), (.27,.025,.30), "Crystal")
    box(base, "Threshold", (0,-.76,.19), (.52,.24,.077), "Stone")
    for index in range(1,8):
        a = index*pi/4
        frame = box(base, "WindowFrame", (.726*sin(a), .03-.726*cos(a), .48),
                    (.26,.055,.29), "Metal")
        frame.rotation_euler.z = a
        pane = box(base, "OpticalWindow", (.759*sin(a), .03-.759*cos(a), .48),
                   (.18,.022,.21), "Crystal", .017)
        pane.rotation_euler.z = a
    tube(base, "OpticalTurntable", (0,.04,.84), (0,.04,1.03), .36, "Metal", .27, 16)
    optic = group("Spectrometer", base, (0,.04,1.19))
    box(optic, "OpticalBench", (0,0,-.13), (.84,.39,.11), "Copper", .034)
    tube(optic, "LensBarrel", (-.36,.08,0), (.09,-.19,0), .13, "Metal", .16, 14)
    tube(optic, "FocusCollar", (.02,-.148,0), (.11,-.202,0), .178, "Copper", .172, 14)
    tube(optic, "ObjectiveLens", (.11,-.202,0), (.133,-.216,0), .143, "Crystal", .135, 14)
    prism = tube(optic, "DispersionPrism", (.25,.052,-.09), (.25,.052,.175), .164,"Crystal",sides=3)
    prism.rotation_euler.z = .28
    animate(optic, "rotation_euler", "Idle", [(1,(0,0,0)),(121,(0,0,2*pi))])
    box(annex, "CalibrationPod", (.69,-.42,.34), (.44,.49,.37), "Stone", .052)
    box(annex, "PodShroud", (.69,-.42,.55), (.46,.49,.13), "Copper", .044)
    box(annex, "CalibrationDisplay", (.69,-.67,.39), (.24,.031,.17), "Crystal")
    profile(gallery, "UpperWalkway", (0,.03,0), [(.85,.72),(.89,.77),(.94,.73)], "Metal", 18)
    ring(gallery, "GalleryGuardRail", (0,.03,1.05), .712,.018,"Copper",sides=24)
    for x,y in ((.71,.03),(-.71,.03),(0,.74),(0,-.68)):
        tube(gallery, "RailStanchion", (x,y,.92),(x,y,1.05),.019,"Metal",sides=6)
    tube(antenna, "DishPedestal", (-.47,.39,.88), (-.47,.39,1.51), .075,"Metal",.044)
    dish = profile(antenna, "SignalDish", (-.47,.39,1.54),
                   [(-.037,.045),(-.016,.13),(.036,.237),(.091,.29),(.104,.285),
                    (.063,.221),(.015,.121),(.0,.037)], "Metal", 18, closed=True)
    dish.rotation_euler.x = .49
    tube(antenna, "DishFeed", (-.47,.39,1.54), (-.47,.29,1.72), .022,"Copper",sides=8)
    ball(antenna, "Receiver", (-.47,.29,1.72), (.06,.06,.048),"Crystal",8,4)
    tube(crown, "ReferenceColumn", (.43,.43,.91),(.43,.43,1.56),.08,"Copper",.065)
    ring(crown, "ReferenceHalo", (.43,.43,1.64), .228,.032,"Metal",(pi/2,.1,-.3))
    ball(crown, "ReferenceCrystal", (.43,.43,1.64),(.095,.08,.159),"Crystal",8,4)
    flag(crown, (.43,-.40,.92),"Copper")
    export(root,"buildings",4500,4,1.95)


if __name__ == "__main__":
    build()
