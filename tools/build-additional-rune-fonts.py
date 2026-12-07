"""Build the three rune atlases from user-supplied original fonts.

Requires msdf-atlas-gen (https://github.com/Chlumsky/msdf-atlas-gen).
The original OTF/TTF files and the generator are build inputs, not runtime files.
Run with --help for required paths. Run from any working directory.
"""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--generator", required=True, help="Path to msdf-atlas-gen executable")
parser.add_argument("--chymic", required=True, help="Path to Chymic.otf or .ttf")
parser.add_argument("--umberune", required=True, help="Path to Umberune.otf or .ttf")
parser.add_argument("--hayghin", required=True, help="Path to HayghinDaedric.ttf")
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
characters = list(range(0x41, 0x5b)) + list(range(0x30, 0x3a))

with tempfile.TemporaryDirectory() as temporary:
    charset = Path(temporary) / "charset.txt"
    charset.write_text("[0x0041, 0x005a], [0x0030, 0x0039]\n")
    for name, source in [("chymic", args.chymic), ("umberune", args.umberune), ("hayghin-daedric", args.hayghin)]:
        target = root / "assets/runes" / name
        target.mkdir(parents=True, exist_ok=True)
        subprocess.run([
            args.generator, "-font", str(Path(source).resolve()), "-charset", str(charset),
            "-type", "mtsdf", "-format", "png", "-size", "96", "-pxrange", "32",
            "-pots", "-yorigin", "bottom", "-nokerning", "-coloringstrategy", "inktrap", "-threads", "2",
            "-imageout", str(target / "atlas.png"), "-json", str(target / "atlas.json")
        ], check=True)
        data = json.loads((target / "atlas.json").read_text())
        drawable = {g["unicode"] for g in data["glyphs"] if g.get("planeBounds") and g.get("atlasBounds")}
        if drawable != set(characters):
            raise RuntimeError(f"Incomplete rune atlas: {name}")
        print(f"{name}: {len(drawable)} glyphs, {data['atlas']['width']} x {data['atlas']['height']}")
