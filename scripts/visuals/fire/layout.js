import { fireDistance } from "./boundary.js";
export const MAX_FLAMES=384;
export function fireRandom(seed){let state=seed>>>0;return ()=>{state=(state+0x6d2b79f5)|0;let t=Math.imul(state^(state>>>15),1|state);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};}
/** Jittered cells and bounded reservoir selection avoid clumps and left-edge bias. */
export function scatterFire(tree,gridSize,d,field){
  if(!d.flamesEnabled||!d.flameDensity)return [];
  const b=tree.bounds,random=fireRandom(d.seed),estimate=b.width*b.height/gridSize**2*d.flameDensity;
  const spacing=gridSize/Math.sqrt(d.flameDensity)*Math.max(1,Math.sqrt(estimate/4096));
  const patches=[];let seen=0;
  for(let y=b.y;y<b.y+b.height;y+=spacing)for(let x=b.x;x<b.x+b.width;x+=spacing){
    const p={x:x+spacing*(.12+random()*.76),y:y+spacing*(.12+random()*.76)};if(!tree.testPoint(p))continue;
    const distance=Math.max(0,fireDistance(field,p)/gridSize),t=Math.min(1,distance/Math.max(d.feather,.05));
    p.size=(d.minSize+random()*(d.maxSize-d.minSize))*gridSize*(.55+.45*t);
    Object.assign(p,{angle:random()*Math.PI*2,variant:Math.floor(random()*3),phase:random()*16,rate:.8+random()*.4,rank:random()});
    seen++;if(patches.length<MAX_FLAMES)patches.push(p);else{const i=Math.floor(random()*seen);if(i<MAX_FLAMES)patches[i]=p;}
  }
  return patches;
}
