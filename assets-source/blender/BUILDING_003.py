"""Blast furnace, twin exhaust stacks and a loading conveyor."""
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from math import cos, pi, sin

from BUILDING_001 import animate, ball, box, export, flag, group, plinth, profile, ring, start, tube


def build():
    root, (base, exhaust, tanks, gantry, crown) = start("BUILDING_003", True)
    plinth(base, 2.2, 2)
    profile(base, "BlastFurnace", (-.40,.06,0),
            [(.17,.42),(.24,.47),(.63,.48),(.97,.395),(1.24,.33),
             (1.40,.245),(1.49,.20),(1.56,.22)], "Metal", 16)
    for z,r in ((.33,.485),(.67,.472),(1.12,.366),(1.48,.225)):
        profile(base, "RivetedCollar", (-.40,.06,0), [(z-.043,r-.016),(z-.031,r),(z+.031,r),(z+.043,r-.016)], "Copper", 16)
    box(base, "FurnaceServiceHatch", (-.41,-.44,.45), (.35,.11,.28),"StoneDark",.041)
    box(base, "HeatShield", (-.41,-.50,.45), (.24,.028,.15),"Copper")
    for x,y,h in ((.35,.62,1.89),(.73,.52,1.59)):
        profile(base, "FlueStack", (x,y,0), [(.17,.126),(.31,.14),(.52,.115),
                (h-.13,.081),(h-.10,.105),(h,.105),(h,.075),(h-.17,.072)], "Metal", 12)
        tube(base, "FlueBand", (x,y,h-.15),(x,y,h-.09),.109,"Copper",sides=12)
    tube(base, "FurnaceOutlet", (-.23,.31,1),(.35,.62,1),.079,"Copper")
    tube(base, "ExhaustManifold", (.34,.62,.85),(.73,.52,.85),.058,"Copper")
    # Inclined loading belt with visibly separated cleats.
    box(base, "ConveyorBelt", (.28,-.59,.39), (1.28,.29,.095), "StoneDark",.029,.28)
    for side in (-1,1):
        box(base, "ConveyorGuard", (.28,-.59+side*.157,.42),(1.30,.045,.095),"Metal",.019,.28)
    for i in range(8):
        x = -.27+i*.153
        box(base, "BeltCleat", (x,-.59,.443-(x-.28)*.288),(.019,.26,.028),"Copper",0,.28)
    for x,h in ((.65,.30),(-.18,.49)):
        box(base, "ConveyorLeg", (x,-.59,(.17+h)/2),(.1,.24,h-.17),"Metal",.016)
    profile(base, "StorageTank", (.60,-.13,0),
            [(.17,.19),(.22,.235),(.60,.235),(.70,.19),(.75,.105)], "Stone", 14)
    tube(base, "TankCap", (.60,-.13,.74),(.60,-.13,.82),.108,"Copper")
    box(exhaust, "FanHousing", (.42,.15,.50), (.42,.29,.53),"Stone",.05)
    tube(exhaust, "FanShroud", (.42,-.015,.51),(.42,-.062,.51),.185,"StoneDark",sides=14)
    fan = group("VentilationFan", exhaust, (.42,-.069,.51))
    for i in range(5):
        a = i*2*pi/5
        blade = box(fan, "FanBlade", (.08*cos(a),0,.08*sin(a)), (.133,.029,.056),"Metal",.012)
        blade.rotation_euler.y = -a
    tube(fan, "FanHub", (0,0,0),(0,-.036,0),.057,"Copper")
    animate(fan, "rotation_euler", "Idle", [(1,(0,0,0)),(61,(0,4*pi,0))])
    # Keep the anchors static so idle motion is relative to the stack.
    steam = group("SteamDrift", exhaust, (.35,.62,1.955))
    for i in range(2):
        ball(steam, "SteamPuff", (-.04*i,.018*i,.115*i),
             (.07+.018*i,.064+.015*i,.055),"Stone",8,4)
    animate(steam, "location", "Idle", [(1,(.35,.62,1.955)),
            (31,(.306,.62,1.995)),(61,(.35,.62,1.955))])
    profile(tanks, "PreheatTank", (-.72,.58,0), [(.17,.23),(.25,.255),(.78,.255),(.93,.18),(1.0,.07)], "Stone", 14)
    tube(tanks, "PreheatReturn", (-.72,.58,.94),(-.72,.58,1.14),.056,"Copper")
    tube(tanks, "PreheatBridge", (-.72,.58,1.14),(-.45,.17,1.14),.056,"Copper")
    box(gantry, "ServicePlatform", (-.38,-.24,.98), (.92,.45,.07),"Copper",.027)
    for x in (-.81,.05):
        tube(gantry, "WalkwayPost", (x,-.44,1),(x,-.44,1.20),.02,"Metal",sides=6)
    tube(gantry, "WalkwayRail", (-.81,-.44,1.20),(.05,-.44,1.20),.024,"Metal",sides=6)
    for x in (-.82,-.66):
        tube(gantry, "LadderStile", (x,-.49,.17),(x,-.49,1.01),.019,"Metal",sides=6)
    for i in range(5):
        z = .29+i*.135
        tube(gantry, "LadderTread", (-.82,-.49,z),(-.66,-.49,z),.015,"Metal",sides=6)
    tube(crown, "RecoveryTurbineMount", (-.40,.06,1.55),(-.40,.06,1.87),.11,"Metal",.07)
    ring(crown, "RecoveryTurbine", (-.40,.06,1.92),.239,.041,"Copper",(pi/2,0,.21))
    tube(crown, "TurbineAxis", (-.43,-.07,1.92),(-.37,.19,1.92),.076,"Metal")
    for x,z in ((-.56,2.08),(-.25,2.08),(-.24,1.77),(-.55,1.77)):
        tube(crown, "TurbineVane", (-.40,.06,1.92),(x,.06,z),.031,"Metal",sides=6)
    flag(crown, (-.81,-.44,1.18),"Copper")
    export(root,"buildings",5000,4,2.25)


if __name__ == "__main__":
    build()
