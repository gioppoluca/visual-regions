"""Build a periodic linear-data RGBA water normal/height texture, not a painted image."""
from pathlib import Path
import numpy as np
from PIL import Image

size=512
rng=np.random.default_rng(20261130)
frequency=np.fft.fftfreq(size)*size
kx,ky=np.meshgrid(frequency,frequency)
k=np.hypot(kx,ky)
# Broad non-directional wave bands plus a weaker capillary-scale component.
spectrum=(np.exp(-((k-4.0)/2.2)**2)+0.22*np.exp(-((k-10.0)/5.0)**2))
spectrum[k==0]=0
coefficients=np.fft.fft2(rng.standard_normal((size,size)))*spectrum
height=np.fft.ifft2(coefficients).real
height/=height.std()
dx=np.fft.ifft2(coefficients*(2j*np.pi*kx)).real
dy=np.fft.ifft2(coefficients*(2j*np.pi*ky)).real
scale=0.25/np.sqrt(np.mean(dx*dx+dy*dy))
dx*=scale;dy*=scale
normal=np.stack((-dx,-dy,np.ones_like(dx)),axis=-1)
normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
output=np.empty((size,size,4),dtype=np.uint8)
output[:,:,:3]=np.round((normal*.5+.5)*255).astype(np.uint8)
output[:,:,3]=np.round(np.clip(.5+height/7.0,0,1)*255).astype(np.uint8)
path=Path(__file__).resolve().parents[1]/'assets/river/water-normal.png'
path.parent.mkdir(parents=True,exist_ok=True)
Image.fromarray(output).save(path)
print(path)
