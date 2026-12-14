"""Battery research lab with exposed electrode cells."""
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from math import pi

from BUILDING_001 import box, export, flag, plinth, profile, ring, start, tube


def build():
    root, (base, annex, gallery, mast, crown) = start("BUILDING_004", True)
    plinth(base, 1.8, 1.8)
    box(base, "Workshop", (0,.28,.48), (1.52,1.06,.65), "Stone", .055)
    box(base, "WorkshopRoof", (0,.28,.835), (1.62,1.15,.13), "Metal", .045)
    box(base, "EntranceFrame", (0,-.253,.39), (.33,.09,.43), "Metal")
    box(base, "EntrancePanel", (0,-.307,.39), (.23,.028,.32), "PlayerColor", .012)
    for x in (-.51,.51):
        box(base, "InspectionShutter", (x,-.257,.56), (.29,.06,.16), "Metal", .014)
    for x in (-.52,0,.52):
        profile(base, "CellHousing", (x,-.58,0),
                [(.17,.14),(.22,.19),(.54,.19),(.61,.16),(.64,.12)], "Metal", 12)
        profile(base, "CellSleeve", (x,-.58,0), [(.28,.193),(.48,.193)], "PlayerColor", 12)
        tube(base, "Electrode", (x,-.58,.63), (x,-.58,.72), .065, "Copper", .048)
    tube(base, "ChargeIndicator", (.57,-.298,.67), (.57,-.335,.67), .039, "PlayerColor", sides=8)

    for a,b in zip([(-.52,-.58,.71),(-.52,-.58,.78),(.52,-.58,.78)],
                   [(-.52,-.58,.78),(.52,-.58,.78),(.52,-.58,.71)]):
        tube(annex, "CopperBus", a, b, .023, "Copper")
    tube(annex, "CenterTap", (0,-.58,.71), (0,-.58,.78), .023, "Copper")
    box(gallery, "RegulatorHousing", (.29,.35,1.055), (.72,.66,.32), "Metal", .052)
    box(gallery, "RegulatorPanel", (.29,.011,1.06), (.55,.03,.15), "PlayerColor", .013)
    for y in (.17,.33,.49):
        box(gallery, "CoolingFin", (.29,y,1.245), (.57,.048,.08), "Copper", .012)
    tube(mast, "InsulatorMast", (-.62,.46,.89), (-.62,.46,1.86), .062, "Metal", .032)
    for z in (1.49,1.62,1.75):
        tube(mast, "Insulator", (-.62,.46,z), (-.62,.46,z+.05), .09, "PlayerColor", .078)
    tube(crown, "ChargingCoilStand", (.27,.31,1.27), (.27,.31,1.68), .095, "Metal", .055)
    ring(crown, "ChargingCoil", (.27,.31,1.68), .255,.037,"Copper",(pi/2,0,0),18)
    tube(crown, "CoilCore", (.09,.31,1.68), (.45,.31,1.68), .047, "PlayerColor")
    flag(crown, (-.62,.46,1.85), "PlayerColor")
    export(root,"buildings",4500,4,2.27,1500)


if __name__ == "__main__":
    build()
