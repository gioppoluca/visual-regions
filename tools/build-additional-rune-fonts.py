"""Build the three rune atlases from user-supplied original fonts.

Requires fontTools and msdf-atlas-gen (https://github.com/Chlumsky/msdf-atlas-gen).
The original OTF/TTF files and the generator are build inputs, not runtime files.
Run with --help for required paths. Run from any working directory.
"""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--generator", required=True, help="Path to msdf-atlas-gen executable")
parser.add_argument("--chymic", required=True, help="Path to Chymic.otf or .ttf")
parser.add_argument("--umberune", required=True, help="Path to Umberune.otf or .ttf")
parser.add_argument("--hayghin", required=True, help="Path to HayghinDaedric.ttf")
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
requested = list(range(0x20, 0x7f)) + [0xa1,0xab,0xb7,0xbb,0xbf,0x2010,0x2011,0x2012,0x2013,0x2014,
    0x2015,0x2018,0x2019,0x201a,0x201b,0x201c,0x201d,0x201e,0x201f,0x2022,0x2026,0x2032,0x2033,0x2039,0x203a,0x2044,0x2212]

with tempfile.TemporaryDirectory() as temporary:
    charset = Path(temporary) / "charset.txt"
    for name, source in [("chymic", args.chymic), ("umberune", args.umberune), ("hayghin-daedric", args.hayghin)]:
        font = TTFont(source)
        cmap, glyphset = font.getBestCmap(), font.getGlyphSet()
        aliases, unique = {}, {}
        # Identical upper/lower outlines share texels, while genuine case variants survive.
        for code in requested:
            if code not in cmap:
                continue
            pen = DecomposingRecordingPen(glyphset)
            glyphset[cmap[code]].draw(pen)
            signature = repr((pen.value, font['hmtx'][cmap[code]]))
            if signature in unique:
                aliases[code] = unique[signature]
            else:
                unique[signature] = code
        characters = sorted(unique.values())
        charset.write_text(", ".join(f"0x{code:x}" for code in characters)+"\n")
        target = root / "assets/runes" / name
        target.mkdir(parents=True, exist_ok=True)
        subprocess.run([
            args.generator, "-font", str(Path(source).resolve()), "-charset", str(charset),
            "-type", "mtsdf", "-format", "png", "-size", "96", "-pxrange", "32",
            "-pots", "-yorigin", "bottom", "-nokerning", "-coloringstrategy", "inktrap", "-threads", "2",
            "-imageout", str(target / "atlas.png"), "-json", str(target / "atlas.json")
        ], check=True)
        data = json.loads((target / "atlas.json").read_text())
        by_code = {g['unicode']: g for g in data['glyphs']}
        for code, original in aliases.items():
            data['glyphs'].append({**by_code[original], 'unicode': code})
        data['glyphs'].sort(key=lambda g: g['unicode'])
        (target / 'atlas.json').write_text(json.dumps(data,indent=2)+"\n")
        present = {g['unicode'] for g in data['glyphs']}
        if present != set(code for code in requested if code in cmap):
            raise RuntimeError(f"Incomplete rune atlas: {name}")
        print(f"{name}: {len(present)} characters, {data['atlas']['width']} x {data['atlas']['height']}")
