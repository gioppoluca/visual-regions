"""Original top-down looping heat/alpha atlas: 4 columns, 12 rows, three 16-frame sequences.
Requires numpy and Pillow only at build time. RGB stores grayscale heat, A soft flame coverage.
"""
from pathlib import Path
import numpy as np
from PIL import Image
S=256;FRAMES=16;VARIANTS=3
rng=np.random.default_rng(746183);atlas=Image.new('RGBA',(S*4,S*12))
y,x=np.mgrid[:S,:S].astype(float);x=(x+.5)/S-.5;y=(y+.5)/S-.5

def smooth(a,b,v):
 t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)

def noise(x,y,seed):
 ix=np.floor(x);iy=np.floor(y);fx=x-ix;fy=y-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
 def h(x,y):
  v=np.sin(x*127.1+y*311.7+seed*19.31)*43758.5453;return v-np.floor(v)
 return (h(ix,iy)*(1-fx)+h(ix+1,iy)*fx)*(1-fy)+(h(ix,iy+1)*(1-fx)+h(ix+1,iy+1)*fx)*fy
for variant in range(VARIANTS):
 offsets=rng.uniform(-.12,.12,(3,2));phases=rng.uniform(0,6.283,3)
 for frame in range(FRAMES):
  phase=frame/FRAMES*np.pi*2;ox=np.sin(phase);oy=np.cos(phase)
  # Looping, domain-warped billows viewed from above; no radial spokes.
  wx=x+(noise(x*6+ox*.7,y*6+oy*.7,variant*3)-.5)*.11
  wy=y+(noise(x*6-oy*.7,y*6+ox*.7,variant*3+1)-.5)*.11
  fuel=np.zeros_like(x)
  for i,(cx,cy) in enumerate(offsets):
   cx+=.035*np.sin(phase+phases[i]);cy+=.035*np.cos(phase+phases[i])
   fuel=np.maximum(fuel,np.exp(-((wx-cx)**2/(.18+i*.016)**2+(wy-cy)**2/(.20-i*.012)**2)))
  coarse=noise(wx*12+ox*.65,wy*12+oy*.65,variant+7)
  fine=noise(wx*28-oy*.7,wy*28+ox*.7,variant+13)
  wisps=noise(wx*57+ox,wy*57+oy,variant+19)
  turbulent=coarse*.56+fine*.31+wisps*.13
  field=fuel*.72+turbulent*.64
  alpha=smooth(.46,.79,field)*(1-smooth(.40,.49,np.hypot(x,y)))
  # White-hot moving pockets inside orange curls, rather than a solid flat disc.
  heat=np.clip((field-.36)*1.25+(fine-.5)*.3,0,1)
  rgba=np.stack([heat,heat,heat,alpha],-1);rgba[alpha==0,:3]=0
  i=variant*FRAMES+frame;atlas.paste(Image.fromarray(np.uint8(rgba*255)),((i%4)*S,(i//4)*S))
out=Path('assets/fire/fire-atlas.png');out.parent.mkdir(parents=True,exist_ok=True);atlas.save(out,optimize=True);print(out)
