"""Original 4x4 basalt atlas and collision contours baked from its alpha.
Python build tool only: numpy, Pillow. No image reads or readPixels at runtime.
"""
from pathlib import Path
import json
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
S=256;N=16;rng=np.random.default_rng(92167);atlas=Image.new('RGBA',(S*4,S*4));shapes=[]
y,x=np.mgrid[:S,:S];px=(x-S/2)/S;py=(y-S/2)/S

def simplify(points,tolerance):
 if len(points)<3:return points
 a=np.array(points[0]);b=np.array(points[-1]);ab=b-a
 p=np.array(points);t=np.clip((p-a)@ab/max(float(ab@ab),1e-8),0,1)
 ds=np.linalg.norm(p-a-t[:,None]*ab,axis=1);i=int(np.argmax(ds))
 if ds[i]<=tolerance:return [points[0],points[-1]]
 return simplify(points[:i+1],tolerance)[:-1]+simplify(points[i:],tolerance)

def contour(alpha):
 # Include the faint fringe, then dilate two source pixels before simplification.
 solid=np.asarray(Image.fromarray(np.uint8(alpha>8)*255).filter(ImageFilter.MaxFilter(5)))>0
 # Radial envelope of the alpha mask: retains deep radial notches and is star-shaped
 # about the sprite pivot, so shrinking cannot push a lobe into a neighbor.
 points=[];angles=np.linspace(0,2*np.pi,192,endpoint=False)
 for a in angles:
  # Support the full pixel squares, not just their center sample.
  dx=np.cos(a);dy=np.sin(a);rs=np.arange(0,S*.51,.25)
  xx=np.clip(np.floor(S/2+dx*rs).astype(int),0,S-1);yy=np.clip(np.floor(S/2+dy*rs).astype(int),0,S-1)
  occupied=rs[solid[yy,xx]];radius=(occupied[-1]+.5) if len(occupied) else 0
  points.append([float(S/2+dx*radius),float(S/2+dy*radius)])
 half=len(points)//2
 result=simplify(points[:half+1],.8)[:-1]+simplify(points[half:]+[points[0]],.8)[:-1]
 return [[round((v-S/2)/S,6) for v in point] for point in result]

for k in range(N):
 mask=Image.new('L',(S,S));draw=ImageDraw.Draw(mask)
 count=int(rng.integers(10,18));angles=np.linspace(0,2*np.pi,count,endpoint=False)
 angles+=rng.uniform(-.12,.12,count)
 radii=rng.uniform(.31,.46,count)
 if k%4==0:aspect=(1,.38+rng.uniform(0,.15)) # long shards
 elif k%4==1:
  aspect=(rng.uniform(.8,1),1)
  cuts=rng.choice(count,2,replace=False);radii[cuts]*=rng.uniform(.58,.75,2)
 elif k%4==2:
  aspect=(1,rng.uniform(.75,.95));cut=int(rng.integers(0,count))
  for offset,factor in enumerate([.76,.52,.8]):radii[(cut+offset)%count]*=factor
 else:
  aspect=(rng.uniform(.82,1),1);radii=rng.uniform(.35,.47,count)
 points=[(S/2+np.cos(a)*r*S*aspect[0],S/2+np.sin(a)*r*S*aspect[1]) for a,r in zip(angles,radii)]
 draw.polygon(points,fill=255);mask=mask.filter(ImageFilter.GaussianBlur(.65));alpha=np.asarray(mask)
 height=np.zeros((S,S),float)+.48
 for freq,amp in [(8,.13),(21,.09),(57,.055),(137,.025)]:
  for j in range(5):
   a=rng.uniform(0,6.283);height+=amp/5*np.sin((px*np.cos(a)+py*np.sin(a))*freq+rng.uniform(0,6.283))
 fissures=Image.new('L',(S,S));draw=ImageDraw.Draw(fissures)
 for i in range(20):
  a=rng.uniform(0,6.283);start=rng.uniform(.1,.3);length=rng.uniform(.05,.23)
  points=[(S/2+np.cos(a+j*.06)*(start+j*length/8)*S,S/2+np.sin(a+j*.06)*(start+j*length/8)*S) for j in range(9)]
  draw.line(points,fill=int(rng.integers(80,190)),width=1)
 height-=np.asarray(fissures.filter(ImageFilter.GaussianBlur(.5)))/255*.4
 height-=.25*(1-np.asarray(mask.filter(ImageFilter.GaussianBlur(2)))/255)
 height+=rng.normal(0,.025,(S,S));height=np.clip(height,0,1)
 rgba=np.stack([height,height,height,alpha/255],-1);rgba[alpha==0,:3]=0
 atlas.paste(Image.fromarray(np.uint8(rgba*255)),((k%4)*S,(k//4)*S));shapes.append(contour(alpha))
out=Path('assets/lava/crust-atlas.png');out.parent.mkdir(parents=True,exist_ok=True);atlas.save(out,optimize=True)
js=Path('scripts/visuals/lava/crust-shapes.js')
js.write_text('/** Generated from alpha > 8/255 with a two-source-pixel margin. Rebuild with tools/build-lava-crusts.py. */\nexport const CRUST_ROWS=4;\nexport const CRUST_SHAPES='+json.dumps(shapes,separators=(',',':'))+';\n')
print(out,js,'vertices:',[len(s) for s in shapes])
