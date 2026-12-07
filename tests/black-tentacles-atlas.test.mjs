import test from 'node:test';
import assert from 'node:assert/strict';
import {loadBlackTentacleAtlases} from '../scripts/visuals/black-tentacles/atlas.js';
test('RG8 loading shares requests, premultiplies luminance and releases partial textures on retry',async()=>{
  let requests=0,closed=0,fail=true;const textures=[],options=[];
  globalThis.fetch=async()=>({ok:!(fail&&++requests===2),blob:async()=>({})});
  globalThis.createImageBitmap=async()=>({width:2,height:1,close(){closed++;}});
  globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:new Uint8ClampedArray([120,120,120,128,0,0,0,100])})})})};
  globalThis.PIXI={FORMATS:{RG:33319},TYPES:{UNSIGNED_BYTE:5121},ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{ON:1},
    Texture:{fromBuffer:(data,width,height,o)=>{options.push(o);const t={data,width,height,destroy(){this.destroyed=true;}};textures.push(t);return t;}}};
  const first=loadBlackTentacleAtlases();assert.equal(loadBlackTentacleAtlases(),first);
  await assert.rejects(first,/Loading tentacle atlas/);assert.equal(textures.length,1);assert.equal(textures[0].destroyed,true);
  fail=false;const result=await loadBlackTentacleAtlases();assert.equal(result.length,8);assert.equal(closed,9);
  assert.deepEqual(Array.from(result[0].data),[60,128,0,100]);assert.equal(result[0].width,2);
  assert.ok(options.every(o=>o.format===33319&&o.mipmap===1&&o.scaleMode===1&&o.alphaMode===0));
  assert.equal(await loadBlackTentacleAtlases(),result);assert.equal(textures.length,9);
});
