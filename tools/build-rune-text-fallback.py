"""Build the shared punctuation/numeral MTSDF atlas from Noto Serif Regular.

Usage: python tools/build-rune-text-fallback.py --generator /path/msdf-atlas-gen
       --font /path/NotoSerif-Regular.ttf
"""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--generator',required=True)
parser.add_argument('--font',required=True)
args=parser.parse_args()
codes=list(range(0x20,0x41))+list(range(0x5b,0x61))+list(range(0x7b,0x7f))+[
    0xa1,0xab,0xb7,0xbb,0xbf,0x2010,0x2011,0x2012,0x2013,0x2014,0x2015,
    0x2018,0x2019,0x201a,0x201b,0x201c,0x201d,0x201e,0x201f,0x2022,0x2026,0x2032,0x2033,0x2039,0x203a,0x2044]
target=Path(__file__).resolve().parents[1]/'assets/runes/text-fallback'
target.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as temporary:
    charset=Path(temporary)/'charset.txt'
    charset.write_text(', '.join(f'0x{code:x}' for code in codes)+'\n')
    subprocess.run([args.generator,'-font',args.font,'-charset',str(charset),'-type','mtsdf','-format','png',
        '-size','96','-pxrange','32','-pots','-yorigin','bottom','-nokerning','-coloringstrategy','inktrap','-threads','2',
        '-imageout',str(target/'atlas.png'),'-json',str(target/'atlas.json')],check=True)
data=json.loads((target/'atlas.json').read_text())
if {g['unicode']for g in data['glyphs']}!=set(codes):
    raise RuntimeError('Incomplete punctuation/numeral atlas')
print(f"Fallback: {len(codes)} characters, {data['atlas']['width']} x {data['atlas']['height']}")
