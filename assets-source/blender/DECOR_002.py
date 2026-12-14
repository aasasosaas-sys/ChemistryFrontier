"""REQ-C008 / DECOR_002."""
import sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from DECOR_001 import *


def build():
    r = start("DECOR_002")
    clear_glass()
    box(r,"Tray",(0,0,.022),(.56,.19,.044),C,.012)
    for x in (-.248,.248):
        box(r,"Upright",(x,0,.132),(.034,.15,.25),C,.01)
    for y in (-.059,.059):
        box(r,"Rail",(0,y,.225),(.5,.036,.04),C,.008)
    for i in range(5):
        x = (i-2)*.096
        h = (.34,.385,.35,.37,.326)[i]
        profile(r,"TestTube",(x,0,0),[(.044,.011),(.056,.029),(.078,.038),
                (h-.014,.038),(h-.01,.044),(h,.044),(h,.032),(.079,.032)],G,9)
        profile(r,"Reagent",(x,0,0),[(.053,.01),(.08,.031),(.13+.043*((i*3)%5),.031)],T,9)
        if i in (0,3):
            tube(r,"Stopper",(x,0,h-.008),(x,0,h+.024),.031,C,.037,9)
    for i in range(4):
        box(r,"Divider",((i-1.5)*.096,0,.225),(.012,.09,.034),C,0)
    finish_asset(r,.56,.196)


if __name__ == "__main__":
    build()
