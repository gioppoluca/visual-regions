import { buildTentacleDomain,seedTentacleAgents } from "./domain.js";
import { PASS_VERTEX,COPY_FRAGMENT,AGENT_FRAGMENT,DIFFUSE_FRAGMENT,DEPOSIT_VERTEX,DEPOSIT_FRAGMENT } from "./simulation-shaders.js";
function bufferTexture(data,width,height){const texture=PIXI.Texture.fromBuffer(data,width,height);Object.assign(texture.baseTexture,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,scaleMode:PIXI.SCALE_MODES.NEAREST,mipmap:PIXI.MIPMAP_MODES.OFF});return texture;}
function quad(){return new PIXI.Geometry().addAttribute('aVertexPosition',new Float32Array([-1,-1,1,-1,1,1,-1,1]),2).addIndex(new Uint16Array([0,1,2,0,2,3]));}
function mesh(geometry,vertex,fragment,uniforms){const material=new PIXI.MeshMaterial(PIXI.Texture.WHITE,{program:PIXI.Program.from(vertex,fragment),uniforms});return new PIXI.Mesh(geometry,material);}
export class TentacleSimulation {
 constructor(tree,gridSize,d){
  this.renderer=canvas.app.renderer;const gl=this.renderer.gl;
  if(!gl?.getExtension('EXT_color_buffer_float'))throw new Error(game.i18n.localize('VISUAL_REGIONS.Tentacles.FloatRequired'));
  this.domain=buildTentacleDomain(tree,gridSize,d.quality);this.seed=seedTentacleAgents(this.domain,tree,d);this.stepCount=0;
  const domain=this.domain;this.domainTexture=bufferTexture(domain.data,domain.width,domain.height);this.initialTexture=bufferTexture(this.seed.data,this.seed.side,this.seed.side);
  const rt=(width,height,type,scaleMode)=>PIXI.RenderTexture.create({width,height,type,format:PIXI.FORMATS.RGBA,scaleMode,resolution:1,mipmap:PIXI.MIPMAP_MODES.OFF});
  this.agents=[rt(this.seed.side,this.seed.side,PIXI.TYPES.FLOAT,PIXI.SCALE_MODES.NEAREST),rt(this.seed.side,this.seed.side,PIXI.TYPES.FLOAT,PIXI.SCALE_MODES.NEAREST)];
  this.trails=[rt(domain.width,domain.height,PIXI.TYPES.HALF_FLOAT,PIXI.SCALE_MODES.LINEAR),rt(domain.width,domain.height,PIXI.TYPES.HALF_FLOAT,PIXI.SCALE_MODES.LINEAR)];
  this.copy=mesh(quad(),PASS_VERTEX,COPY_FRAGMENT,{uInitial:this.initialTexture});this.copy.blendMode=PIXI.BLEND_MODES.NONE;
  this.agentPass=mesh(quad(),PASS_VERTEX,AGENT_FRAGMENT,{uAgents:this.agents[0],uTrail:this.trails[0],uDomain:this.domainTexture,uCount:this.seed.count,uGroups:d.groups,uAgentSide:this.seed.side,uWorldSize:[domain.bounds.width,domain.bounds.height],uStep:0,uCell:domain.cell,uSensor:0,uTurn:0,uAttraction:0,uSpin:0,uVariation:d.variation,uTime:0,uSeed:d.seed});this.agentPass.blendMode=PIXI.BLEND_MODES.NONE;
  this.diffusePass=mesh(quad(),PASS_VERTEX,DIFFUSE_FRAGMENT,{uTrail:this.trails[0],uDomain:this.domainTexture,uSize:[domain.width,domain.height],uPersistence:d.persistence,uDiffusion:d.diffusion});this.diffusePass.blendMode=PIXI.BLEND_MODES.NONE;
  const positions=new Float32Array(this.seed.count*8),ids=new Float32Array(this.seed.count*4),indices=new Uint16Array(this.seed.count*6);
  for(let i=0;i<this.seed.count;i++){positions.set([-1,-1,1,-1,1,1,-1,1],i*8);ids.fill(i,i*4,i*4+4);indices.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);}
  this.depositPass=mesh(new PIXI.Geometry().addAttribute('aVertexPosition',positions,2).addAttribute('aAgent',ids,1).addIndex(indices),DEPOSIT_VERTEX,DEPOSIT_FRAGMENT,{uAgents:this.agents[0],uDomain:this.domainTexture,uAgentSide:this.seed.side,uGroups:d.groups,uWorldSize:[domain.bounds.width,domain.bounds.height],uRadius:d.thickness*gridSize*.5,uCell:domain.cell});this.depositPass.blendMode=PIXI.BLEND_MODES.ADD;
  this.configure(d);
  for(const texture of this.agents)this.renderer.render(this.copy,{renderTexture:texture,clear:true});
  // Copying a zero data texture clears both feedback buffers without changing the map framebuffer.
  const empty=bufferTexture(new Float32Array(domain.width*domain.height*4),domain.width,domain.height);this.copy.shader.uniforms.uInitial=empty;
  for(const texture of this.trails)this.renderer.render(this.copy,{renderTexture:texture,clear:true});this.copy.shader.uniforms.uInitial=this.initialTexture;empty.destroy(true);
 }
 configure(d){
  this.data=d;const g=this.domain.gridSize;
  Object.assign(this.agentPass.shader.uniforms,{uStep:d.speed*g/30,uSensor:d.sensorDistance*g,uTurn:d.turn*Math.PI/180,uAttraction:d.attraction,uVariation:d.variation,uSpin:d.spin*Math.PI/180/30});
  Object.assign(this.diffusePass.shader.uniforms,{uPersistence:d.persistence,uDiffusion:d.diffusion});this.depositPass.shader.uniforms.uRadius=d.thickness*g*.5;
 }
 step(){
  if(!this.seed.count)return;
  Object.assign(this.agentPass.shader.uniforms,{uAgents:this.agents[0],uTrail:this.trails[0],uTime:this.stepCount/30});this.renderer.render(this.agentPass,{renderTexture:this.agents[1],clear:true});this.agents.reverse();
  this.diffusePass.shader.uniforms.uTrail=this.trails[0];this.renderer.render(this.diffusePass,{renderTexture:this.trails[1],clear:true});
  this.depositPass.shader.uniforms.uAgents=this.agents[0];this.renderer.render(this.depositPass,{renderTexture:this.trails[1],clear:false});this.trails.reverse();this.stepCount++;
 }
 get texture(){return this.trails[0];}
 destroy(){for(const pass of [this.copy,this.agentPass,this.diffusePass,this.depositPass]){if(!pass)continue;const geometry=pass.geometry,shader=pass.shader;pass.destroy();geometry.destroy();shader.destroy();}for(const texture of [...this.agents,...this.trails,this.domainTexture,this.initialTexture])texture.destroy(true);this.agents=[];this.trails=[];}
}
