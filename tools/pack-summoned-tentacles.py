"""Pack HD rendered body+ground-shadow frames; remove negligible alpha noise."""
import json,sys,hashlib
from pathlib import Path
from PIL import Image
import numpy as np
source=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
metrics=json.loads((source/'metrics.json').read_text());variants=[]
for variant in range(8):
    atlas=Image.new('RGBA',(3840,3840));areas=[];hashes=set();root_alpha=255;edge_alpha=0;shadows=[]
    for frame in range(96):
        im=Image.open(source/f'{variant:02d}/{frame:03d}.png').convert('RGBA');assert im.size==(384,384)
        pixels=np.array(im);pixels[pixels[:,:,3]<=3]=0;alpha=pixels[:,:,3]
        areas.append(int((alpha>64).sum()));hashes.add(hashlib.sha256(pixels.tobytes()).hexdigest())
        shadows.append(int(((alpha>10)&(alpha<240)&(pixels[:,:,:3].max(2)<16)).sum()))
        root_alpha=min(root_alpha,int(alpha[192,192]));edge_alpha=max(edge_alpha,int(max(alpha[0].max(),alpha[-1].max(),alpha[:,0].max(),alpha[:,-1].max())))
        atlas.paste(Image.fromarray(pixels),((frame%10)*384,(frame//10)*384))
    assert min(areas)>100 and root_alpha>240 and edge_alpha==0
    assert min(shadows)>10
    variants.append({'variant':variant,'distinctFrames':len(hashes),'minVisiblePixels':min(areas),'maxVisiblePixels':max(areas),
      'rootAlphaMin':root_alpha,'edgeAlphaMax':edge_alpha,'minBakedShadowPixels':min(shadows)})
    atlas.save(out/f'motion-hd-{variant+1}.png',compress_level=9)
metadata={**metrics,'framesPerVariant':96,'cellSize':384,'columns':10,'rows':10,'atlasCount':8,'rootPixel':[192,192],
  'bakedGroundShadow':True,'gpuChannels':'premultiplied luminance + alpha (RG8)','variantChecks':variants}
(out/'animation.json').write_text(json.dumps(metadata,indent=2)+'\n')
print(json.dumps(metadata,indent=2))
