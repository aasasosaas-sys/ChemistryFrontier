"""Card tile with two overlapping expedition cards in relief."""
from math import cos, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from TILE_001 import relief, save, tile


def card(parent, name, x, y, angle, top):
    w,h,c = .27,.36,.054
    corners = [(-w+c,-h),(w-c,-h),(w,-h+c),(w,h-c),
               (w-c,h),(-w+c,h),(-w,h-c),(-w,-h+c)]
    relief(parent,name,[(x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle))
                        for u,v in corners],top)


def build():
    root, emblem = tile("TILE_003")
    card(emblem,"BackCard",-.185,.11,.31,.313)
    card(emblem,"FrontCard",.17,-.08,-.18,.328)
    relief(emblem,"CardInsignia",[(.17,-.243),(.29,-.08),(.17,.083),(.05,-.08)],.344)
    save(root)


if __name__ == "__main__":
    build()
