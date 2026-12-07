import { FrostShader } from "./frost-shader.js";
/** Six radial dendrites with tapered arms and branching ice needles. */
export class CrystalFrostShader extends FrostShader {
  static _createCrystalFunction(){return `
float dendrites(vec2 q,float aa){
  ivec2 cell=ivec2(floor(q));vec2 f=fract(q);float result=0.0;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    ivec2 id=cell+ivec2(x,y);float h=hash(id);
    vec2 center=vec2(x,y)+0.25+0.5*vec2(hash(id+ivec2(7,31)),hash(id+ivec2(51,9)));
    float scale=mix(0.65,1.15,hash(id+ivec2(13,71)));
    vec2 p=(f-center)/scale;float a=aa/scale;
    if(length(p)>0.56+a)continue;
    float angle=atan(p.y,p.x)+h*6.2831853;
    angle=mod(angle+0.5235988,1.0471976)-0.5235988;
    // Folding the plane retains exact six-fold symmetry in each crystal.
    vec2 v=length(p)*vec2(cos(angle),sin(angle));
    float trunk=segment(v,vec2(0),vec2(0.48,0));
    float thickness=mix(0.018,0.004,clamp(v.x/0.48,0.0,1.0));
    float value=1.0-smoothstep(thickness-a,thickness+a,trunk);
    for(int branch=0;branch<3;branch++){
      float t=0.13+float(branch)*0.115;
      float width=(0.12-float(branch)*0.026)*mix(0.8,1.15,hash(id+ivec2(branch,21)));
      vec2 start=vec2(t,0),tip=start+vec2(width*0.65,width);
      vec2 side=vec2(v.x,abs(v.y));float d=segment(side,start,tip);
      float taper=mix(0.010,0.003,clamp(length(side-start)/width,0.0,1.0));
      value=max(value,(1.0-smoothstep(taper-a,taper+a,d))*0.92);
      if(uDetail>0.0){
        vec2 mid=mix(start,tip,0.55);
        float barb=segment(side,mid,mid+vec2(-width*0.28,width*0.35));
        value=max(value,(1.0-smoothstep(0.003-a,0.003+a,barb))*uDetail*0.8);
      }
    }
    float core=1.0-smoothstep(0.025-a,0.045+a,length(p));
    result=max(result,max(value,core)*mix(0.82,1.0,h));
  }
  return result;
}`;}
}
