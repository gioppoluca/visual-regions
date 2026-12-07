/** Both rune styles use the same atlas decoding and optional incised material. */
export function runeMaterialUniforms(font,d,grid=1,time=0,mode=0){
  const a=font.data.atlas,b=font.fallback?.data.atlas,angle=(d.lightAngle??225)*Math.PI/180;
  return {uAtlas:font.texture,uAtlasSize:[a.width,a.height],uDistanceRange:a.distanceRange,
    uFallbackAtlas:font.fallback?.texture??PIXI.Texture.WHITE,uFallbackAtlasSize:b?[b.width,b.height]:[1,1],
    uFallbackDistanceRange:b?.distanceRange??1,uAtlasEm:a.size,uFallbackEm:b?.size??1,
    uRuneColor:[1,3,5].map(i=>Number.parseInt(d.color.slice(i,i+2),16)/255),uGlow:d.glow,uGlowWidth:d.glowWidth,
    uTime:time,uMode:mode,uEtched:d.etched?1:0,uEtchDepth:d.etchDepth??1,
    uBevelWidth:(d.bevelWidth??1.2)*grid,uRuneSize:d.runeSize*grid,uLight:[Math.cos(angle),Math.sin(angle)]};
}
