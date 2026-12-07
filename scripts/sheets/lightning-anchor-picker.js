let cancelActive;
/** Draft-only multi-point selection. Enter accepts; Esc/abort/scene teardown cancel. */
export function pickLightningAnchors(router,anchors,{signal,index}={}){
 cancelActive?.();
 return new Promise(resolve=>{
  const board=canvas.app.view,oldCursor=board.style.cursor,lifetime=new AbortController(),points=anchors.map(p=>({...p}));let point=null,pointer=null,finished=false;
  const overlay=canvas.controls.addChild(new PIXI.Container());overlay.eventMode='none';
  const draw=()=>{
   for(const child of overlay.removeChildren())child.destroy();
   points.forEach((p,i)=>{const dot=overlay.addChild(new PIXI.Graphics());dot.lineStyle(2,0xffffff).beginFill(0x398dff,.9).drawCircle(p.x,p.y,7).endFill();const label=overlay.addChild(new PIXI.Text(String(i+1),{fontSize:16,fill:0xffffff,stroke:0x111111,strokeThickness:3}));label.position.set(p.x+10,p.y-10);});
  };
  const stop=e=>{e.preventDefault();e.stopImmediatePropagation();};
  const finish=value=>{if(finished)return;finished=true;lifetime.abort();overlay.destroy({children:true});board.style.cursor=oldCursor;Hooks.off('canvasTearDown',cancel);signal?.removeEventListener('abort',cancel);if(cancelActive===cancel)cancelActive=null;resolve(value);};
  const cancel=()=>finish(null);cancelActive=cancel;signal?.addEventListener('abort',cancel,{once:true});Hooks.on('canvasTearDown',cancel);
  const options={capture:true,signal:lifetime.signal};board.style.cursor='crosshair';draw();
  window.addEventListener('keydown',e=>{if(e.key==='Escape'){stop(e);cancel();}else if(e.key==='Enter'){stop(e);finish(points);}},options);
  window.addEventListener('pointerdown',e=>{
   if(e.target!==board||e.button!==0)return;stop(e);point=null;
   const selected=router.pick(canvas.canvasCoordinatesFromClient({x:e.clientX,y:e.clientY}));
   if(!selected||points.some((p,i)=>i!==index&&Math.hypot(p.x-selected.x,p.y-selected.y)<.01)){ui.notifications.warn(game.i18n.localize('VISUAL_REGIONS.Lightning.InvalidAnchor'));return;}
   point=selected;pointer=e.pointerId;
  },options);
  window.addEventListener('pointerup',e=>{if(!point||pointer!==e.pointerId)return;stop(e);if(index===undefined){points.push(point);point=null;draw();}else{points[index]=point;finish(points);}},options);
  if(signal?.aborted)cancel();
 });
}
