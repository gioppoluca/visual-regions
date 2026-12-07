import { insetRunePaths } from "../runes/perimeter.js";
import { resolveRuneText } from "../runes/text.js";

/** Local writing axes; offset the filled Region before placing any glyph. */
export function inscriptionArea(tree,padding,rotation=0){
  const b=tree.bounds,origin={x:b.x+b.width/2,y:b.y+b.height/2},angle=rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const paths=insetRunePaths(tree,padding,{includeHoles:true,corners:"sharp"}).map(path=>path.map(p=>{
    const x=p.x-origin.x,y=p.y-origin.y;return {x:x*c+y*s,y:-x*s+y*c};
  }));
  const points=paths.flat(),xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const left=points.length?Math.min(...xs):0,right=points.length?Math.max(...xs):0;
  const top=points.length?Math.min(...ys):0,bottom=points.length?Math.max(...ys):0;
  const area=Math.abs(paths.reduce((sum,path)=>sum+path.reduce((n,p,i)=>{
    const q=path[(i+1)%path.length];return n+(p.x*q.y-q.x*p.y)/2;
  },0),0));
  return {paths,ys:[...new Set(ys)].sort((a,b)=>a-b),left,right,top,bottom,area,
    world:p=>({x:origin.x+p.x*c-p.y*s,y:origin.y+p.x*s+p.y*c})};
}

function intervalsAt(paths,y){
  const cuts=[];
  for(const path of paths)for(let i=0;i<path.length;i++){
    const a=path[i],b=path[(i+1)%path.length];
    if((a.y>y)!==(b.y>y))cuts.push(a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y));
  }
  cuts.sort((a,b)=>a-b);const result=[];
  for(let i=0;i+1<cuts.length;i+=2)if(cuts[i+1]-cuts[i]>0.0001)result.push([cuts[i],cuts[i+1]]);
  return result;
}
function intersectIntervals(a,b){
  const result=[];let i=0,j=0;
  while(i<a.length&&j<b.length){
    const left=Math.max(a[i][0],b[j][0]),right=Math.min(a[i][1],b[j][1]);
    if(right-left>0.0001)result.push([left,right]);
    if(a[i][1]<b[j][1])i++;else j++;
  }
  return result;
}

/** Spans that remain filled for the entire height, including small enclosed holes. */
export function inscriptionSpans(area,top,bottom){
  if(top<area.top-0.0001||bottom>area.bottom+0.0001||bottom<=top)return [];
  const epsilon=Math.min(0.00001,(bottom-top)/8),levels=[top+epsilon,bottom-epsilon];
  for(const y of area.ys)if(y>top&&y<bottom)levels.push(y-epsilon,y+epsilon);
  let spans=[[area.left,area.right]];
  for(const y of levels){spans=intersectIntervals(spans,intervalsAt(area.paths,y));if(!spans.length)break;}
  return spans;
}
function fitsBox(area,b){return inscriptionSpans(area,b.top,b.bottom).some(([l,r])=>b.left>=l+0.001&&b.right<=r-0.001);}
function randomStream(seed){
  let state=seed>>>0;
  return ()=>{state=(state+0x6d2b79f5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
function encode(items,font,area,unsupported=[],unfitted=false){
  const positions=[],uvs=[],fallbacks=[],indices=[];
  for(const [i,item]of items.entries()){
    for(const p of item.quad){const world=area.world(p);positions.push(world.x,world.y);}
    const a=item.source?font.fallback.data.atlas:font.data.atlas,b=item.glyph.atlasBounds;
    const l=b.left/a.width,r=b.right/a.width,t=1-b.top/a.height,bot=1-b.bottom/a.height;
    uvs.push(l,t,r,t,r,bot,l,bot);fallbacks.push(...Array(4).fill(item.source));
    indices.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);
  }
  return {positions:new Float32Array(positions),uvs:new Float32Array(uvs),fallbacks:new Float32Array(fallbacks),
    indices:new Uint16Array(indices),count:items.length,unsupported,unfitted};
}

export function scatterInscriptions(tree,font,d,gridSize){
  const scale=gridSize/100,size=d.runeSize*scale,gap=d.spacing*scale,area=inscriptionArea(tree,d.padding*scale,d.rotation);
  const requested=d.density>0?Math.min(2048,Math.round(area.area*d.density/(gridSize*gridSize))):0;
  const random=randomStream(d.seed),offsetX=random(),offsetY=random(),items=[],occupied=new Map(),cell=Math.max(size+gap,8);
  for(let i=0;i<requested*24&&items.length<requested;i++){
    const x=area.left+((offsetX+(i+1)*0.7548776662466927)%1)*(area.right-area.left);
    const y=area.top+((offsetY+(i+1)*0.5698402909980532)%1)*(area.bottom-area.top);
    const glyph=font.glyphs[Math.floor(random()*font.glyphs.length)],b=glyph.planeBounds;
    const angle=d.randomRotation?random()*Math.PI*2:0,c=Math.cos(angle),s=Math.sin(angle);
    const w=(b.right-b.left)*size/2,h=(b.top-b.bottom)*size/2;
    const quad=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>({x:x+a*c-b*s,y:y+a*s+b*c}));
    const bounds={left:Math.min(...quad.map(p=>p.x)),right:Math.max(...quad.map(p=>p.x)),top:Math.min(...quad.map(p=>p.y)),bottom:Math.max(...quad.map(p=>p.y))};
    if(!fitsBox(area,bounds))continue;
    const expanded={left:bounds.left-gap/2,right:bounds.right+gap/2,top:bounds.top-gap/2,bottom:bounds.bottom+gap/2},keys=[];
    for(let gx=Math.floor(expanded.left/cell);gx<=Math.floor(expanded.right/cell);gx++)
      for(let gy=Math.floor(expanded.top/cell);gy<=Math.floor(expanded.bottom/cell);gy++)keys.push(`${gx},${gy}`);
    if(keys.some(key=>occupied.get(key)?.some(b=>expanded.left<b.right&&expanded.right>b.left&&expanded.top<b.bottom&&expanded.bottom>b.top)))continue;
    for(const key of keys){if(!occupied.has(key))occupied.set(key,[]);occupied.get(key).push(expanded);}
    items.push({glyph,source:0,quad});
  }
  return encode(items,font,area,[],requested>0&&!items.length);
}

/** Word wrapping over safe interior bands. Explicit newlines start another row. */
export function textInscriptions(tree,font,d,gridSize){
  const scale=gridSize/100,size=d.runeSize*scale,gap=d.spacing*scale,area=inscriptionArea(tree,d.padding*scale,d.rotation);
  const unsupported=new Set(),glyphs=[];
  const space=font.byCode?.get(32)?.advance??font.fallback?.byCode.get(32)?.advance??0.4;
  const paragraphs=d.text.split(/\r\n|\r|\n/).map(line=>line.split(/(\s+)/u).filter(Boolean).map(token=>{
    if(/^\s+$/u.test(token))return {space:[...token].length*(space*size+gap)};
    const r=resolveRuneText(font,token);for(const char of r.unsupported)unsupported.add(char);
    let advance=0,left=Infinity,right=-Infinity;
    for(const e of r.entries){
      glyphs.push(e.glyph);left=Math.min(left,advance+e.glyph.planeBounds.left*size);right=Math.max(right,advance+e.glyph.planeBounds.right*size);
      advance+=e.glyph.advance*size+gap;
    }
    return {entries:r.entries,advance,left,right};
  }));
  if(unsupported.size||!glyphs.length)return encode([],font,area,[...unsupported],!unsupported.size);
  const top=Math.max(...glyphs.map(g=>g.planeBounds.top))*size,bottom=Math.min(...glyphs.map(g=>g.planeBounds.bottom))*size;
  const height=top-bottom,rowHeight=height+d.lineSpacing*scale;
  const rows=Math.max(0,Math.min(2048,1+Math.floor((area.bottom-area.top-height-0.02)/rowHeight))),items=[];
  let row=0,spanIndex=0,spans=[],cursor=-Infinity;
  const nextRow=()=>{row++;spanIndex=0;spans=[];cursor=-Infinity;};
  for(let paragraph=0;paragraph<paragraphs.length;paragraph++){
    if(paragraph)nextRow();
    for(const token of paragraphs[paragraph]){
      if(token.space){if(Number.isFinite(cursor))cursor+=token.space;continue;}
      let placed=false;
      while(row<rows&&!placed){
        const baseline=area.top+0.01+row*rowHeight+top;
        if(!spans.length)spans=inscriptionSpans(area,baseline-top,baseline-bottom);
        while(spanIndex<spans.length){
          const [left,right]=spans[spanIndex],x=Math.max(cursor,left+0.01-token.left);
          if(x+token.right<=right-0.01){
            let advance=0;
            for(const e of token.entries){
              const b=e.glyph.planeBounds,l=x+advance+b.left*size,r=x+advance+b.right*size,t=baseline-b.top*size,bot=baseline-b.bottom*size;
              items.push({...e,quad:[{x:l,y:t},{x:r,y:t},{x:r,y:bot},{x:l,y:bot}]});advance+=e.glyph.advance*size+gap;
            }
            cursor=x+token.advance;placed=true;break;
          }
          spanIndex++;cursor=-Infinity;
        }
        if(!placed)nextRow();
      }
      if(!placed||items.length>2048)return encode([],font,area,[],true);
    }
  }
  return encode(items,font,area);
}
