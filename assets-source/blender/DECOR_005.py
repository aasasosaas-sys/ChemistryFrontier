"""REQ-C008 / DECOR_005."""
import sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from DECOR_001 import *


def lettering(parent, symbol, x, z):
    # Five-column enamel glyphs on the front face of each tile.
    font = {
        "H":[17,17,17,31,17,17,17], "e":[0,0,14,17,31,16,14],
        "L":[16,16,16,16,16,16,31], "i":[4,0,4,4,4,4,4],
        "B":[30,17,17,30,17,17,30], "C":[15,16,16,16,16,16,15],
        "N":[17,25,25,21,19,19,17], "O":[14,17,17,17,17,17,14],
        "F":[31,16,16,30,16,16,16],
    }
    pixels = {(6*k+j,3-i) for k,ch in enumerate(symbol)
              for i,row in enumerate(font[ch]) for j in range(5) if row & (16 >> j)}
    vertices, faces = [], []
    dx = .0057 if len(symbol)==2 else .009
    for u,v in sorted(pixels):
        n = len(vertices)
        vertices.extend(((u+a-3*len(symbol)+.5)*dx,-.0908,(v+b-.5)*.009)
                        for a,b in ((0,0),(1,0),(1,1),(0,1)))
        faces.append((n,n+1,n+2,n+3))
    mesh(parent,symbol,(x,0,z),vertices,faces,S)


def build():
    r = start("DECOR_005")
    for x in (-.31,.31):
        profile(r,"Column",(x,0,0),[(0,.081),(.052,.081),(.087,.036),(.62,.036)],C,8)
    box(r,"Case",(0,0,.466),(.94,.09,.39),C,.021)
    box(r,"Enamel",(0,-.052,.466),(.89,.025,.335),S,.011)
    # First two periods, compressing the empty transition block.
    for row,cols in enumerate(((0,9),(0,1,4,5,6,7,8,9))):
        symbols = (("H","He"),("Li","Be","B","C","N","O","F","Ne"))[row]
        for col,symbol in zip(cols,symbols):
            x,z = (col-4.5)*.085,.535-row*.133
            box(r,"Element",(x,-.075,z),(.078,.03,.118),T if col>=4 else C,.005)
            lettering(r,symbol,x,z)
    ring(r,"Bond",(0,-.078,.534),.05,.007,C,(pi/2,0,0),12)
    for x in (-.05,0,.05):
        ball(r,"Atom",(x,-.084,.534),(.018,)*3,T,8,4)
    finish_asset(r,.94,.34)


if __name__ == "__main__":
    build()
