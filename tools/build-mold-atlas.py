"""Original packed 4x2 material atlas: R body height, G hyphae, B grains, A coverage.
No external artwork. Fixed seed; each 512px square has transparent gutters.
Requires numpy and Pillow. Run from the module root.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S=512
rng=np.random.default_rng(81471)
y,x=np.mgrid[:S,:S].astype(float);x=(x-S/2)/(S*.35);y=(y-S/2)/(S*.35)
r=np.hypot(x,y);theta=np.arctan2(y,x)
atlas=Image.new('RGBA',(S*4,S*2))
for k in range(8):
 phase=rng.uniform(0,6.283,8)
 edge=1+.09*np.sin(theta*5+phase[0])+.055*np.sin(theta*9+phase[1])+.025*np.sin(theta*17+phase[2])
 rho=r/edge
 # Layered low-amplitude texture, continuous around the colony.
 texture=np.zeros_like(r)
 for freq,amp in [(6,.15),(13,.09),(31,.06),(79,.03)]:
  for j in range(4):
   a=rng.uniform(0,6.283);texture+=amp/4*np.sin((x*np.cos(a)+y*np.sin(a))*freq+rng.uniform(0,6.283))
 body=np.clip((1-rho)/.16,0,1)*np.clip(.65+texture+.08*np.cos(rho*31+texture*10),0,1)
 alpha=np.clip((1.05-rho)/.12,0,1)*np.clip(.82+texture,0,1)
 # Branching peripheral hyphae: irregular curves with short lateral branches.
 fibers=Image.new('L',(S,S));draw=ImageDraw.Draw(fibers)
 for i in range(190):
  a=rng.uniform(0,6.283);length=rng.uniform(.09,.29);start=rng.uniform(.71,.91)
  wobble=rng.uniform(-.08,.08);steps=17
  rr=np.linspace(start,start+length,steps)
  aa=a+np.sin(np.linspace(0,rng.uniform(1,4),steps))*wobble
  e=1+.09*np.sin(aa*5+phase[0])+.055*np.sin(aa*9+phase[1])+.025*np.sin(aa*17+phase[2])
  pts=[(int(S/2+np.cos(t)*v*z*S*.35),int(S/2+np.sin(t)*v*z*S*.35)) for t,v,z in zip(aa,rr,e)]
  draw.line(pts,fill=int(rng.integers(80,230)),width=int(rng.integers(1,3)))
  j=9;bx,by=pts[j];end=(int(bx+np.cos(a+.6)*S*length*.18),int(by+np.sin(a+.6)*S*length*.18))
  draw.line([pts[j],end],fill=110,width=1)
 fibers=fibers.filter(ImageFilter.GaussianBlur(.35));f=np.asarray(fibers)/255.
 grains=Image.new('L',(S,S));draw=ImageDraw.Draw(grains)
 for i in range(1800):
  px,py=rng.integers(12,S-12,2)
  if rho[py,px]>.95:continue
  radius=rng.choice([.5,1,1.5,2],p=[.3,.4,.25,.05]);v=int(rng.integers(80,255))
  draw.ellipse((px-radius,py-radius,px+radius,py+radius),fill=v)
 g=np.asarray(grains.filter(ImageFilter.GaussianBlur(.3)))/255.
 alpha=np.maximum(alpha,f*.85)
 # All channels represent straight data; never premultiply this map.
 rgba=np.stack([body,f,g,alpha],-1);rgba[[0,-1],:]=0;rgba[:,[0,-1]]=0
 atlas.paste(Image.fromarray(np.uint8(np.clip(rgba,0,1)*255),'RGBA'),((k%4)*S,(k//4)*S))
out=Path('assets/mold/mold-material.png');out.parent.mkdir(parents=True,exist_ok=True);atlas.save(out,optimize=True)
print(out)
