import { isDeveloperMode } from "../settings.js";
export function drawFlowDebug(g,field,{enabled,reverse=false,gridSize}) {
  g.clear();
  if(!enabled||!isDeveloperMode()||!game.user?.isGM)return;
  const {nodes,roots}=field;
  g.lineStyle(2,0x00e5ff,0.95);
  nodes.forEach((n,i)=>{if(!n.removed)for(const next of n.edges)if(next>i){g.moveTo(n.x,n.y);g.lineTo(nodes[next].x,nodes[next].y);}});
  const spacing=Math.max(1,Math.round(gridSize*0.55/field.cell));
  const {width,height,mask,vx,vy,point}=field,sign=reverse?-1:1;
  g.lineStyle(2,0xfff064,0.95);
  for(let y=spacing;y<height;y+=spacing)for(let x=spacing;x<width;x+=spacing){
    const i=y*width+x;if(!mask[i]||Math.hypot(vx[i],vy[i])<0.1)continue;
    const p=point(i),dx=vx[i]*sign,dy=vy[i]*sign,length=gridSize*0.2;
    const ex=p.x+dx*length,ey=p.y+dy*length;
    g.moveTo(p.x,p.y);g.lineTo(ex,ey);
    g.moveTo(ex-dx*5-dy*3,ey-dy*5+dx*3);g.lineTo(ex,ey);g.lineTo(ex-dx*5+dy*3,ey-dy*5-dx*3);
  }
  g.lineStyle(0);for(const i of roots){g.beginFill(0x46ff79);g.drawCircle(nodes[i].x,nodes[i].y,5);g.endFill();}
}
