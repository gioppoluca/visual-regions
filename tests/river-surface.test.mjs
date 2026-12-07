import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('normal/height data loads once, without premultiplication, with repeat and mipmaps',async()=>{
  let calls=0,decodeOptions,baseOptions;
  globalThis.fetch=async()=>{calls++;return {ok:true,blob:async()=>({})};};
  globalThis.createImageBitmap=async(blob,options)=>{decodeOptions=options;return {width:512,height:512};};
  globalThis.PIXI={ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},
    MIPMAP_MODES:{ON:1},WRAP_MODES:{REPEAT:10497},
    BaseTexture:class{constructor(bitmap,options){baseOptions=options;}},
    Texture:class{constructor(base){this.baseTexture=base;}}};
  const {loadRiverSurfaceTexture}=await import('../scripts/visuals/river/surface-texture.js?shared');
  const first=loadRiverSurfaceTexture(),second=loadRiverSurfaceTexture();
  assert.equal(first,second);assert.equal(await first,await second);assert.equal(calls,1);
  assert.deepEqual(decodeOptions,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  assert.equal(baseOptions.alphaMode,0);assert.equal(baseOptions.resourceOptions.alphaMode,0);
  assert.equal(baseOptions.wrapMode,10497);assert.equal(baseOptions.mipmap,1);
});

test('a failed normal-map load can be retried',async()=>{
  let calls=0;globalThis.fetch=async()=>({ok:++calls>1,status:404,blob:async()=>({})});
  const {loadRiverSurfaceTexture}=await import('../scripts/visuals/river/surface-texture.js?retry');
  await assert.rejects(loadRiverSurfaceTexture(),/404/);
  assert.ok(await loadRiverSurfaceTexture());assert.equal(calls,2);
});

test('bundled surface is a power-of-two RGBA texture suitable for repeat/mipmaps',async()=>{
  const png=await readFile(new URL('../assets/river/water-normal.png',import.meta.url));
  assert.equal(png.subarray(1,4).toString(),'PNG');
  assert.equal(png.readUInt32BE(16),512);assert.equal(png.readUInt32BE(20),512);
  assert.equal(png[24],8);assert.equal(png[25],6);
});
