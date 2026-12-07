"""Derive aligned technical RGB palette weights from the original albedo; never edits it."""
from pathlib import Path
import subprocess
from PIL import Image
root=Path(__file__).resolve().parents[1]
source=Image.open(root/'assets/moss/moss-atlas.png').convert('RGBA')
script="""
import {buildMossData} from './scripts/visuals/moss/data.js';
const chunks=[];for await(const chunk of process.stdin)chunks.push(chunk);
const {mask}=buildMossData(Buffer.concat(chunks),Number(process.argv[1]),Number(process.argv[2]),4);
process.stdout.write(mask);
"""
result=subprocess.run(['node','--input-type=module','-e',script,str(source.width),str(source.height)],input=source.tobytes(),capture_output=True,check=True,cwd=root)
path=root/'assets/moss/moss-mask.png'
Image.frombytes('RGBA',source.size,result.stdout).save(path)
print(path)
