"""A small expedition hover probe, facing negative Blender Y."""
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from BUILDING_001 import animate, ball, box, export, group, profile, ring, start, tube


def build():
    root = start("VEHICLE_001")
    hover = group("HoverChassis", root)
    profile(hover, "EggShell", (0,-.035,0), [(.095,.077),(.13,.148),(.20,.214),
            (.28,.224),(.34,.211),(.41,.158),(.454,.073)], "Stone", 20, (1,1.94))
    profile(hover, "ExpeditionStripe", (0,-.035,0),
            [(.20,.216),(.232,.225),(.28,.228),(.302,.221)], "PlayerColor", 20, (1,1.94))
    ball(hover, "CanopySeal", (0,-.101,.389), (.181,.244,.129), "Metal",12,6)
    ball(hover, "BubbleCanopy", (0,-.112,.420),(.161,.224,.157),"Glass",16,7)
    box(hover, "InstrumentPanel", (0,-.225,.429), (.204,.10,.057),"PlayerColor",.024)
    for side in (-1,1):
        x = .288*side
        tube(hover, "NacelleArm", (.165*side,0,.22),(x,0,.145),.057,"Metal")
        ring(hover, "HoverRing", (x,0,.047),.084,.028,"Metal",sides=16)
        profile(hover, "LiftEmitter", (x,0,0), [(0,.047),(.028,.063),(.082,.068),(.105,.047)],
                "PlayerColor",12)
        ball(hover, "NavigationLamp", (x,-.092,.111),(.043,.047,.027),"Glass",8,4)
    tube(hover, "SamplerBoom", (.08,.253,.20),(.135,.37,.263),.033,"Metal",sides=8)
    tube(hover, "SamplerElbow", (.135,.37,.263),(.135,.466,.186),.027,"Metal",sides=8)
    for x in (.087,.173):
        tube(hover, "SampleClaw", (.135,.466,.186),(x,.507,.15),.019,"PlayerColor",sides=6)
    tube(hover, "CommsAerial", (-.118,.11,.41),(-.155,.15,.58),.012,"Metal",sides=6)
    ball(hover, "AerialBeacon", (-.155,.15,.58),(.023,.023,.020),"PlayerColor",8,4)
    jet = group("ThrusterPulse", hover, (0,.285,.145))
    tube(jet, "ThrusterNozzle", (0,-.035,0),(0,.061,0),.082,"Metal",.063)
    tube(jet, "ThrusterGlow", (0,.045,0),(0,.075,0),.053,"Glass",.027)
    animate(hover, "location", "Idle", [(1,(0,0,0)),(25,(0,0,.038)),(49,(0,0,0))])
    animate(jet, "scale", "Move", [(1,(1,1,1)),(8,(.94,1.55,.94)),(16,(1,1.18,1)),(24,(1,1,1))])
    export(root,"vehicles",2500,4,.6)


if __name__ == "__main__":
    build()
