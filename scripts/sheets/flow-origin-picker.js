import { isFlowOriginInside } from "../core/flow-origin.js";
let cancelActive;
/** Captures one map click before PIXI/other canvas tools; never writes a document. */
export function pickFlowOrigin(tree,signal,invalidKey="VISUAL_REGIONS.River.InvalidOrigin") {
  cancelActive?.();
  return new Promise(resolve=>{
    const board=canvas.app.view,oldCursor=board.style.cursor,lifetime=new AbortController();let point=null,pointer=null;
    const stop=event=>{event.preventDefault();event.stopImmediatePropagation();};
    const finish=value=>{
      lifetime.abort();board.style.cursor=oldCursor;Hooks.off("canvasTearDown",tearDown);
      signal?.removeEventListener("abort",cancel);if(cancelActive===cancel)cancelActive=null;resolve(value);
    };
    const cancel=()=>finish(null),tearDown=()=>cancel();cancelActive=cancel;
    signal?.addEventListener("abort",cancel,{once:true});Hooks.on("canvasTearDown",tearDown);
    const options={capture:true,signal:lifetime.signal};board.style.cursor="crosshair";
    window.addEventListener("keydown",event=>{if(event.key==="Escape"){stop(event);cancel();}},options);
    window.addEventListener("pointerdown",event=>{
      if(event.target!==board||event.button!==0)return;stop(event);
      const selected=canvas.canvasCoordinatesFromClient({x:event.clientX,y:event.clientY});
      if(!isFlowOriginInside(tree,selected)){ui.notifications.warn(game.i18n.localize(invalidKey));return;}
      point=selected;pointer=event.pointerId;
    },options);
    window.addEventListener("pointerup",event=>{if(point&&event.pointerId===pointer){stop(event);finish(point);}},options);
    if(signal?.aborted)cancel();
  });
}
