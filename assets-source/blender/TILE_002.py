"""Facility tile with a miniature research pavilion in relief."""
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from TILE_001 import relief, save, tile


def build():
    root, emblem = tile("TILE_002")
    # Negative Blender Y faces the game's +Z side. Cut out the entrance
    # in the outline so it shows bare stone at the same scale as the roofline.
    relief(emblem,"Pavilion",[
        (-.42,-.36),(-.12,-.36),(-.12,-.12),(.12,-.12),(.12,-.36),(.42,-.36),
        (.42,.13),(.52,.13),(0,.49),(-.52,.13),(-.42,.13),
    ])
    relief(emblem,"RoofVent",[(.28,.297),(.40,.215),(.40,.43),(.28,.43)])
    save(root)


if __name__ == "__main__":
    build()
