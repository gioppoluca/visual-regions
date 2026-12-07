import { MODULE_ID } from "../../common.js";

/** Register MTSDF or replicated-channel SDF font packs during init. */
export class RuneFontRegistry {
  #fonts=new Map();
  register(id,{label,image,metadata,characters}) {
    if(this.#fonts.has(id))throw new Error(`Duplicate rune font: ${id}`);
    if(!id||!label||!image||!metadata||!characters?.length)throw new TypeError("Incomplete rune font pack");
    this.#fonts.set(id,Object.freeze({id,label,image,metadata,characters:Object.freeze([...characters])}));
  }
  get(id){return this.#fonts.get(id);}
  entries(){return [...this.#fonts.values()];}
  choices(){return Object.fromEntries(this.entries().map(f=>[f.id,f.label]));}
}
export const runeFonts=new RuneFontRegistry();
runeFonts.register("alcarin",{label:"Alcarin Tengwar",
  image:`modules/${MODULE_ID}/assets/runes/alcarin/atlas.png`,
  metadata:`modules/${MODULE_ID}/assets/runes/alcarin/atlas.json`,
  characters:Array.from({length:47},(_,i)=>0xe000+i)});
runeFonts.register("noto-runic",{label:"Noto Sans Runic",
  image:`modules/${MODULE_ID}/assets/runes/noto-runic/atlas.png`,
  metadata:`modules/${MODULE_ID}/assets/runes/noto-runic/atlas.json`,
  characters:Array.from({length:89},(_,i)=>0x16a0+i)});
runeFonts.register("arcane-sigils",{label:"Arcane Sigils",
  image:`modules/${MODULE_ID}/assets/runes/arcane-sigils/atlas.png`,
  metadata:`modules/${MODULE_ID}/assets/runes/arcane-sigils/atlas.json`,
  characters:Array.from({length:24},(_,i)=>0xe100+i)});
for(const [id,label]of [["chymic","Chymic"],["umberune","Umberune"],["hayghin-daedric","Hayghin Daedric"]]){
  runeFonts.register(id,{label,
    image:`modules/${MODULE_ID}/assets/runes/${id}/atlas.png`,
    metadata:`modules/${MODULE_ID}/assets/runes/${id}/atlas.json`,
    characters:[...Array.from({length:26},(_,i)=>0x41+i),...Array.from({length:10},(_,i)=>0x30+i)]});
}
const loaded=new Map();
async function loadDistanceTexture(path) {
  const response=await fetch(path);
  if(!response.ok)throw new Error(`Cannot load rune atlas: ${response.status}`);
  // MTSDF alpha is distance data: decoding a premultiplied bitmap destroys RGB distances.
  const bitmap=await createImageBitmap(await response.blob(),{premultiplyAlpha:"none",colorSpaceConversion:"none"});
  const base=new PIXI.BaseTexture(bitmap,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,
    scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.OFF,
    resourceOptions:{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,ownsImageBitmap:true}});
  return new PIXI.Texture(base);
}
export function loadRuneFont(id) {
  if(loaded.has(id))return loaded.get(id);
  const definition=runeFonts.get(id);
  if(!definition)return Promise.reject(new Error(`Unknown rune font: ${id}`));
  const promise=loadFontPack(definition).catch(error=>{loaded.delete(id);throw error;});
  loaded.set(id,promise);return promise;
}
let fallback;
export function loadRuneFallback(){
  if(!fallback)fallback=loadFontPack({id:"text-fallback",
    image:`modules/${MODULE_ID}/assets/runes/text-fallback/atlas.png`,
    metadata:`modules/${MODULE_ID}/assets/runes/text-fallback/atlas.json`}).catch(error=>{fallback=null;throw error;});
  return fallback;
}
function loadFontPack(definition){
  return Promise.all([fetch(definition.metadata).then(response=>{
    if(!response.ok)throw new Error(`Cannot load rune metadata: ${response.status}`);
    return response.json();
  }),loadDistanceTexture(definition.image)]).then(([data,texture])=>{
    const a=data.atlas;
    if(!["mtsdf","sdf"].includes(a?.type)||a.yOrigin!=="bottom"||!(a.distanceRange>0)||!(a.size>0)
      ||a.width!==texture.width||a.height!==texture.height)throw new Error(`Invalid distance-field rune atlas: ${definition.id}`);
    const byCode=new Map(data.glyphs.map(g=>[g.unicode,g]));
    const glyphs=(definition.characters??[...byCode.keys()]).map(code=>byCode.get(code)).filter(g=>g?.planeBounds&&g?.atlasBounds);
    if(!glyphs.length)throw new Error(`Rune font has no drawable characters: ${definition.id}`);
    return {definition,data,texture,glyphs,byCode};
  });
}
