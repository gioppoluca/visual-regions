import { measureRunePath,sampleRunePath,overlaps } from "./perimeter.js";

/** Decorative A-Z substitutions; native characters remain usable directly. */
const alphabets={
  alcarin:Array.from({length:26},(_,i)=>0xe000+i),
  "noto-runic":Array.from({length:26},(_,i)=>0x16a0+i),
  "arcane-sigils":Array.from({length:26},(_,i)=>0xe100+i)
};

export function resolveRuneText(font,text){
  const native=font.byCode??new Map(font.data.glyphs.map(g=>[g.unicode,g]));
  const fallback=font.fallback?.byCode??new Map(),alphabet=alphabets[font.definition?.id];
  const entries=[],unsupported=new Set();
  for(const char of text.normalize("NFC")){
    if(/\s/u.test(char)){entries.push(null);continue;}
    const upper=char.toUpperCase(),letter=upper.length===1?upper.charCodeAt(0)-65:-1;
    const code=alphabet&&letter>=0&&letter<26?alphabet[letter]:char.codePointAt(0);
    let glyph=native.get(code),source=0;
    if(!glyph?.planeBounds){glyph=fallback.get(code);source=1;}
    if(!glyph?.planeBounds||!glyph.atlasBounds){unsupported.add(char);continue;}
    entries.push({glyph,source});
  }
  return {entries,unsupported:[...unsupported]};
}

/** Complete inscriptions only; rejected corner slots do not consume letters. */
export function layoutRuneText(tree,paths,font,size,spacing,{text,repeat=false,sharp=false,limit=2048,travel=0}={}){
  const {entries,unsupported}=resolveRuneText(font,text),positions=[],uvs=[],progress=[],indices=[],fallbacks=[];
  const occupied=new Map();let count=0,unfitted=0;
  const finish=()=>({positions:new Float32Array(positions),uvs:new Float32Array(uvs),progress:new Float32Array(progress),
    indices:new Uint16Array(indices),fallbacks:new Float32Array(fallbacks),count,unsupported,unfitted});
  if(unsupported.length||!entries.some(Boolean))return finish();
  // A separator between repeated copies keeps the last and first words distinct.
  const sequence=repeat&&entries.at(-1)!==null?[...entries,null]:entries;
  const drawable=entries.filter(Boolean).map(e=>e.glyph);
  const width=Math.max(...drawable.map(g=>Math.max(g.advance,2*Math.abs(g.planeBounds.left-g.advance/2),2*Math.abs(g.planeBounds.right-g.advance/2))))*size;
  const height=Math.max(...drawable.map(g=>(g.planeBounds.top-g.planeBounds.bottom)*size));
  const metrics=font.data.metrics,centerY=metrics?(metrics.ascender+metrics.descender)/2:0;
  const pitch=width+spacing,cell=Math.max(width,height,1);
  for(const points of paths){
    const path=points.segments?points:measureRunePath(points),slots=Math.floor(path.length/pitch);
    const initial=count;let cursor=0,lastComplete=count,completed=false;
    if(!slots){unfitted++;continue;}
    const step=path.length/slots;
    for(let i=0;i<slots&&count<limit;i++){
      const entry=sequence[cursor];
      if(entry){
        const {glyph,source}=entry,b=glyph.planeBounds,at=glyph.atlasBounds;
        const a=source?font.fallback.data.atlas:font.data.atlas;
        const distance=(((i+0.5)*step+travel)%path.length+path.length)%path.length,p=sampleRunePath(path,distance);
        const leftX=(b.left-glyph.advance/2)*size,rightX=(b.right-glyph.advance/2)*size;
        const topY=(centerY-b.top)*size,bottomY=(centerY-b.bottom)*size;
        const halfWidth=Math.max(Math.abs(leftX),Math.abs(rightX));
        if(sharp){
          const left=sampleRunePath(path,distance-halfWidth),right=sampleRunePath(path,distance+halfWidth);
          if(Math.cos(left.angle-right.angle)<0.85)continue;
        }
        const cs=Math.cos(p.angle),sn=Math.sin(p.angle);
        const quad=[[leftX,topY],[rightX,topY],[rightX,bottomY],[leftX,bottomY]]
          .map(([x,y])=>({x:p.x+x*cs-y*sn,y:p.y+x*sn+y*cs}));
        if(!tree.testPoint(p)||quad.some(q=>!tree.testPoint(q)))continue;
        const bounds={quad,index:count,left:Math.min(...quad.map(p=>p.x)),right:Math.max(...quad.map(p=>p.x)),
          top:Math.min(...quad.map(p=>p.y)),bottom:Math.max(...quad.map(p=>p.y))};
        const keys=[];
        for(let x=Math.floor(bounds.left/cell);x<=Math.floor(bounds.right/cell);x++)
          for(let y=Math.floor(bounds.top/cell);y<=Math.floor(bounds.bottom/cell);y++)keys.push(`${x},${y}`);
        if(keys.some(key=>occupied.get(key)?.some(other=>overlaps(bounds,other))))continue;
        for(const key of keys){if(!occupied.has(key))occupied.set(key,[]);occupied.get(key).push(bounds);}
        const base=count*4;for(const q of quad)positions.push(q.x,q.y);
        const l=at.left/a.width,r=at.right/a.width,t=1-at.top/a.height,bot=1-at.bottom/a.height;
        uvs.push(l,t,r,t,r,bot,l,bot);progress.push(...Array(4).fill(distance/path.length));fallbacks.push(...Array(4).fill(source));
        indices.push(base,base+1,base+2,base,base+2,base+3);count++;
      }
      cursor++;
      // Trailing whitespace is only a separator, not part of the inscription.
      if(cursor>=entries.length&&!sequence.slice(cursor).some(Boolean)){lastComplete=count;completed=true;}
      if(cursor===sequence.length){cursor=0;if(!repeat)break;}
    }
    if(!completed)unfitted++;
    count=lastComplete;
    positions.length=count*8;uvs.length=count*8;progress.length=count*4;fallbacks.length=count*4;indices.length=count*6;
    for(const [key,items]of occupied)occupied.set(key,items.filter(b=>b.index<count));
    if(count===initial&&count>=limit)break;
  }
  return finish();
}
