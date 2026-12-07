"""Build 26 original decorative glyphs as an RGBA signed-distance atlas.

Requires Pillow, numpy and scipy. RGB repeat the signed distance; alpha contains
the same true distance for the existing rune glow shader. No external font is used.
Run from the module root: python tools/build-arcane-sigils.py
"""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt

CELL, SCALE, COLS, ROWS, EM, RANGE = 128, 4, 6, 5, 96, 32
target = Path(__file__).resolve().parents[1] / "assets/runes/arcane-sigils"
target.mkdir(parents=True, exist_ok=True)
atlas = np.zeros((ROWS * CELL, COLS * CELL, 4), dtype=np.uint8)
glyphs = []

for index in range(26):
    image = Image.new("L", (CELL * SCALE, CELL * SCALE))
    draw = ImageDraw.Draw(image)

    def line(points, width=3):
        points = [(round(x * SCALE), round(y * SCALE)) for x, y in points]
        draw.line(points, fill=255, width=round(width * SCALE), joint="curve")
        r = width * SCALE / 2
        for x, y in points:
            draw.ellipse((x-r, y-r, x+r, y+r), fill=255)

    def circle(x, y, radius, width=3):
        draw.ellipse(tuple(round(v * SCALE) for v in (x-radius, y-radius, x+radius, y+radius)),
                     outline=255, width=round(width * SCALE))

    def dot(x, y, radius=2.5):
        draw.ellipse(tuple(round(v * SCALE) for v in (x-radius, y-radius, x+radius, y+radius)), fill=255)

    def arc(x, y, radius, start, end):
        line([(x+math.cos(t)*radius, y+math.sin(t)*radius)
              for t in np.linspace(start*math.pi/180, end*math.pi/180, 45)])

    def diamond(x=64, y=64, w=19, h=28):
        line([(x,y-h),(x+w,y),(x,y+h),(x-w,y),(x,y-h)])

    if index == 0:
        diamond(); line([(64,27),(64,101)]); line([(30,64),(98,64)])
    elif index == 1:
        arc(62,64,28,45,315); line([(76,28),(76,100)]); dot(52,64)
    elif index == 2:
        line([(64,29),(91,88),(37,88),(64,29)]); line([(34,70),(94,70)]); dot(64,101)
    elif index == 3:
        line([(64,27),(64,101)]); line([(40,41),(40,62),(64,76),(88,62),(88,41)])
    elif index == 4:
        circle(64,64,24); line([(64,27),(64,101)]); line([(46,44),(82,84)])
    elif index == 5:
        diamond(w=27,h=21); circle(64,64,8); line([(64,27),(64,39)]); line([(64,89),(64,101)])
    elif index == 6:
        for a in range(0,360,60):
            t=math.radians(a); line([(64,64),(64+32*math.cos(t),64+32*math.sin(t))])
        circle(64,64,13)
    elif index == 7:
        line([(42,30),(64,45),(86,30),(76,65),(64,100),(52,65),(42,30)]); line([(40,75),(88,75)])
    elif index == 8:
        line([(48,30),(48,99),(82,81),(60,66),(83,46),(48,30)]); dot(81,99)
    elif index == 9:
        circle(64,64,21); line([(39,40),(89,90)]); line([(89,40),(39,90)]); dot(64,28)
    elif index == 10:
        line([(40,91),(64,31),(88,91)]); line([(35,58),(93,58)]); diamond(64,78,8,11)
    elif index == 11:
        arc(64,57,24,0,290); line([(88,57),(88,95),(53,95)]); dot(64,57)
    elif index == 12:
        diamond(64,47,18,19); diamond(64,81,18,19); line([(31,64),(97,64)])
    elif index == 13:
        line([(45,30),(45,98),(85,75),(60,61),(85,43)]); line([(62,32),(62,47)])
    elif index == 14:
        circle(64,64,27); line([(46,85),(64,39),(82,85)]); line([(41,70),(87,70)])
    elif index == 15:
        line([(35,45),(54,64),(35,83)]); line([(93,45),(74,64),(93,83)]); diamond(64,64,8,32)
    elif index == 16:
        line([(40,98),(64,73),(88,98),(64,28),(40,98)]); line([(45,56),(83,56)])
    elif index == 17:
        arc(64,64,28,15,165); arc(64,64,28,195,345); line([(64,28),(64,100)]); circle(64,64,7)
    elif index == 18:
        line([(43,33),(85,95),(43,95),(85,33),(43,33)]); dot(64,64)
    elif index == 19:
        line([(38,41),(64,59),(90,41)]); line([(38,87),(64,69),(90,87)]); line([(64,27),(64,101)])
    elif index == 20:
        circle(64,64,20); line([(64,27),(64,44)]); line([(64,84),(64,101)]); line([(27,64),(44,64)]); line([(84,64),(101,64)])
    elif index == 21:
        line([(40,32),(40,96),(84,73),(60,56),(84,32)]); dot(89,96)
    elif index == 22:
        diamond(w=27,h=32); line([(45,80),(83,48)]); dot(45,48); dot(83,80)
    elif index == 23:
        line([(38,89),(64,31),(90,89)]); arc(64,70,15,0,360); line([(64,85),(64,101)]); dot(64,22)
    elif index == 24:
        diamond(64,64,23,30); line([(42,40),(86,88)]); circle(64,64,9); dot(38,96)
    else:
        arc(64,64,27,30,330); line([(41,49),(87,79)]); line([(64,28),(64,100)]); dot(91,36)

    mask = np.array(image) > 127
    distance = (distance_transform_edt(mask) - distance_transform_edt(~mask)) / SCALE
    encoded = Image.fromarray((np.clip(0.5 + distance / RANGE, 0, 1)*255).astype(np.uint8))
    encoded = np.array(encoded.resize((CELL,CELL),Image.Resampling.LANCZOS))
    x, y = index % COLS * CELL, index // COLS * CELL
    atlas[y:y+CELL,x:x+CELL] = encoded[:,:,None]
    glyphs.append({"unicode":0xe100+index,"advance":0.9,
                   "planeBounds":{"left":-CELL/EM/2,"bottom":-CELL/EM/2,"right":CELL/EM/2,"top":CELL/EM/2},
                   "atlasBounds":{"left":x,"bottom":ROWS*CELL-y-CELL,"right":x+CELL,"top":ROWS*CELL-y}})

Image.fromarray(atlas).save(target / "atlas.png")
(target / "atlas.json").write_text(json.dumps({
    "atlas":{"type":"sdf","distanceRange":RANGE,"size":EM,"width":COLS*CELL,"height":ROWS*CELL,"yOrigin":"bottom"},
    "metrics":{"emSize":1,"lineHeight":1.2,"ascender":1,"descender":-0.2},"glyphs":glyphs
},indent=2)+"\n")
