"""Twin-tower isotope lab with a nucleus-shaped sample display."""
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from math import pi

from BUILDING_001 import ball, box, export, flag, plinth, profile, ring, start, tube


def build():
    root, (base, annex, bridge, mast, crown) = start("BUILDING_006", True)
    plinth(base, 1.8, 1.8)
    for i,x in enumerate((-.44,.44)):
        top = .94 + .18*i
        profile(base,"LaboratoryTower",(x,.23,0),
                [(.17,.32),(.24,.375),(top-.12,.355),(top,.32)],"Stone",14)
        profile(base,"InstrumentRoof",(x,.23,0),
                [(top-.05,.35),(top,.39),(top+.09,.37),(top+.23,.19)],"Copper",14)
        box(base,"EntranceFrame",(x,-.125,.43),(.29,.12,.43),"Metal")
        box(base,"EntrancePanel",(x,-.192,.43),(.205,.025,.32),"PlayerColor",.012)
        tube(base,"RoofVent",(x,.34,top+.22),(x,.34,top+.45),.063,"Metal",.049,8)
    box(base,"TowerLink",(0,.23,.66),(.54,.41,.27),"Metal",.036)
    box(base,"LinkPanel",(0,.01,.66),(.34,.035,.105),"PlayerColor",.012)
    box(annex,"MassAnalyzer",(0,-.57,.35),(.76,.40,.36),"Stone",.05)
    box(annex,"AnalyzerDisplay",(0,-.786,.41),(.38,.035,.13),"PlayerColor",.014)
    for x in (-.28,.28):
        tube(annex,"AnalyzerDial",(x,-.766,.405),(x,-.815,.405),.047,"Copper",sides=8)
        tube(annex,"SignalConduit",(x,-.38,.49),(x*.85,.03,.65),.028,"Copper",sides=8)
    box(bridge,"DetectorBridge",(0,.06,1.085),(.70,.25,.13),"Metal",.035)
    ring(bridge,"DetectorCoil",(0,-.02,1.24),.22,.032,"Copper",(pi/2,0,0),16)
    tube(mast,"CalibrationMast",(-.56,.53,.93),(-.56,.53,1.91),.048,"Metal",.025,8)
    tube(mast,"CalibrationAntenna",(-.73,.53,1.81),(-.39,.53,1.81),.024,"Copper",sides=8)
    tube(crown,"NucleusPedestal",(.29,.22,1.32),(.29,.22,1.79),.090,"Metal",.054)
    ring(crown,"SampleMount",(.29,.22,1.79),.164,.023,"Copper",sides=16)
    samples = ((-.105,-.048,1.94,"Copper"),(.109,-.058,1.95,"Metal"),
               (0,-.122,2.075,"PlayerColor"),(-.071,.092,2.071,"Metal"),
               (.104,.083,2.084,"Copper"),(.015,.017,2.216,"PlayerColor"))
    for x,y,z,mat in samples:
        ball(crown,"Nucleon",(.29+x,.22+y,z),(.126,)*3,mat,10,5)
    flag(crown,(-.56,.53,1.91),"PlayerColor")
    export(root,"buildings",4500,4,2.342,1500)


if __name__ == "__main__":
    build()
