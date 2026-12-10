import { useCallback, useEffect, useRef } from "react";
import { burstAt } from "../../utils/soundAndParticles";

// One gesture owns one physical object. Progress is applied to its artwork,
// not to a scroll position. A short tap or keyboard activation performs the
// same movement automatically; an unfinished drag simply settles back.
export default function useObjectRitual({kind,enabled,onComplete}) {
  const latest=useRef({enabled,onComplete});latest.current={enabled,onComplete};
  const s=useRef({id:null,frame:0,node:null,room:null,p:0,done:false,assisting:false});
  const paint=useCallback(p=>{
    const a=s.current;a.p=Math.max(0,Math.min(1,p));
    a.room?.style.setProperty("--grip",a.p.toFixed(4));
  },[]);
  const reset=useCallback(()=>{
    const a=s.current;
    cancelAnimationFrame(a.frame);a.frame=0;a.id=null;a.done=false;a.assisting=false;
    if(a.room)a.room.removeAttribute("data-grasped");
    paint(0);
  },[paint]);
  useEffect(()=>{
    if(enabled)reset();
    else if(!s.current.done)reset();
    const cancel=()=>{if(!s.current.done)reset();};
    const visibility=()=>{if(document.hidden)cancel();};
    window.addEventListener("blur",cancel);document.addEventListener("visibilitychange",visibility);
    return()=>{cancelAnimationFrame(s.current.frame);window.removeEventListener("blur",cancel);document.removeEventListener("visibilitychange",visibility);};
  },[enabled,reset]);
  function prepare(node) {
    const a=s.current;a.node=node;a.room=node.closest("[data-room]");
    if(a.room)a.room.dataset.grasped=kind;
  }
  function finish(x,y) {
    const a=s.current;
    if(a.done||!latest.current.enabled)return;
    cancelAnimationFrame(a.frame);a.done=true;a.assisting=false;a.id=null;paint(1);
    const r=a.node.getBoundingClientRect();
    burstAt(x??r.x+r.width/2,y??r.y+r.height/2,kind==="moon"?"open":kind==="corner"?"wish":"bloom");
    latest.current.onComplete(a.node);
  }
  function assist(node) {
    const a=s.current;
    if(a.done||a.assisting||!latest.current.enabled)return;
    prepare(node);a.assisting=true;cancelAnimationFrame(a.frame);
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){finish();return;}
    const start=performance.now(),from=a.p,duration=kind==="moon"?680:460;
    function step(now){
      const t=Math.min(1,(now-start)/duration);
      paint(from+(1-from)*t*t*(3-2*t));
      if(t<1)a.frame=requestAnimationFrame(step);else finish();
    }
    a.frame=requestAnimationFrame(step);
  }
  return {
    "data-silent":"",
    "data-ritual":kind,
    onContextMenu:e=>e.preventDefault(),
    onPointerDown:e=>{
      const a=s.current;
      if(!latest.current.enabled||!e.isPrimary||e.button!==0||a.done||a.assisting)return;
      e.stopPropagation();prepare(e.currentTarget);a.id=e.pointerId;
      a.x=e.clientX;a.y=e.clientY;a.distance=0;a.start=performance.now();
      a.scale=a.room.getBoundingClientRect().width/a.room.clientWidth||1;
      e.currentTarget.setPointerCapture(e.pointerId);
      paint(0);
      if(kind==="moon"){
        function fill(time){
          paint((time-a.start)/950);
          if(a.p>=1)finish(a.x,a.y);else a.frame=requestAnimationFrame(fill);
        }
        a.frame=requestAnimationFrame(fill);
      }
    },
    onPointerMove:e=>{
      const a=s.current;if(a.id!==e.pointerId)return;
      const dx=(e.clientX-a.x)/a.scale,dy=(e.clientY-a.y)/a.scale;
      a.distance=Math.max(a.distance,Math.hypot(dx,dy));
      if(kind==="moon"){
        if(a.distance>40)reset();
      }else paint((kind==="corner"?Math.max(-dx,-dy):dy)/72);
    },
    onPointerUp:e=>{
      const a=s.current;if(a.id!==e.pointerId)return;
      e.stopPropagation();a.id=null;cancelAnimationFrame(a.frame);
      if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
      if(a.p>=.72)finish(e.clientX,e.clientY);
      else if(a.distance<7&&performance.now()-a.start<320)assist(e.currentTarget);
      else reset();
    },
    onPointerCancel:e=>{if(s.current.id===e.pointerId)reset();},
    onLostPointerCapture:e=>{if(s.current.id===e.pointerId)reset();},
    onClick:e=>{e.stopPropagation();if(e.detail===0)assist(e.currentTarget);},
    onKeyDown:e=>{
      // Native buttons already convert Enter/Space to a click.
      if(e.currentTarget.tagName.toLowerCase()!=="button"&&(e.key==="Enter"||e.key===" ")){
        e.preventDefault();if(!e.repeat)assist(e.currentTarget);
      }
    },
  };
}
