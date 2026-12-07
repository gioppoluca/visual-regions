const fract=x=>x-Math.floor(x),mix=(a,b,t)=>a+(b-a)*t;
function hash(x,y){let a=fract(x*.1031),b=fract(y*.1031),c=a;const d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);a+=d;b+=d;c+=d;return fract((a+b)*c);}
function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=fract(x),fy=fract(y),tx=fx*fx*(3-2*fx),ty=fy*fy*(3-2*fy);return mix(mix(hash(ix,iy),hash(ix+1,iy),tx),mix(hash(ix,iy+1),hash(ix+1,iy+1),tx),ty);}
/** Source FBM, sampled at path vertices so the rendered polyline cannot disconnect at bends. */
export function fbm(x,y,octaves){let value=0,amplitude=.5;const c=Math.cos(.45),s=Math.sin(.45);for(let i=0;i<octaves;i++){value+=amplitude*noise(x,y);const xx=x*c-y*s,yy=x*s+y*c;x=xx*2;y=yy*2;amplitude*=.5;}return value;}
export function samplePath(route,router){
 if(route.length>64)return null;
 const lengths=route.slice(1).map((p,i)=>Math.hypot(p.x-route[i].x,p.y-route[i].y)),total=lengths.reduce((a,b)=>a+b,0),parts=lengths.map(()=>1);
 for(let left=64-route.length;left>0;left--){let longest=0;for(let i=1;i<parts.length;i++)if(lengths[i]/parts[i]>lengths[longest]/parts[longest])longest=i;parts[longest]++;}
 const points=[];
 for(let i=0;i<parts.length;i++)for(let j=0;j<parts[i];j++){const t=j/parts[i];points.push({x:mix(route[i].x,route[i+1].x,t),y:mix(route[i].y,route[i+1].y,t)});}
 points.push({...route.at(-1)});
 return points.map((p,i)=>{const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],length=Math.hypot(b.x-a.x,b.y-a.y)||1;return {...p,nx:-(b.y-a.y)/length,ny:(b.x-a.x)/length,clearance:router.nearest(p).distance};});
}
export function deformPath(event,router,d){
 const g=router.gridSize,time=Math.floor(event.time*24)/24,out=[],base=event.base;
 for(let i=0;i<base.length;i++){
  const p=base[i];let q={x:p.x,y:p.y};
  if(i>0&&i<base.length-1){
   const n=2*fbm(p.x/(g*d.noiseScale)+event.seed+.8*time,p.y/(g*d.noiseScale)+event.seed+.8*time,d.octaves)-1;
   let shift=n*Math.min(d.deformation*g,p.clearance*.8);
   for(let attempt=0;attempt<7;attempt++){
    const candidate={x:p.x+p.nx*shift,y:p.y+p.ny*shift};
    if(router.segmentInside(out.at(-1),candidate)&&router.segmentInside(candidate,base[i+1])){q=candidate;break;}shift*=.5;
   }
  }
  out.push(q);
 }
 return out;
}
