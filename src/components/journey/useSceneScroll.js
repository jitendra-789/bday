import { useLayoutEffect, useRef } from "react";
import { placeAt } from "./nightRoute";

// clientHeight rounds each individual page. Measure the roll once at its
// full height so fractional safe-area/toolbar layouts still snap correctly.
const pageHeight=(el,count)=>el.firstElementChild?.offsetHeight/count||el.clientHeight;

// Let Safari own dragging, wheel momentum and snapping. React only hears
// about newly visible rooms and a landing, never every pixel of a pan.
export default function useSceneScroll({page,turn,enabled,count,onPosition,onPreview,onLand}){
  const port=useRef(null),events=useRef(null),inputUntil=useRef(0);events.current={onPosition,onPreview,onLand};
  useLayoutEffect(()=>{
    const el=port.current;
    if(turn)return;
    const height=()=>pageHeight(el,count);
    const align=()=>{if(height())el.scrollTop=page*height();};
    align();
    if(!enabled)return;
    let moving=false,touching=false,origin=null,quiet=0,frame=0,last="",oldHeight=height();
    inputUntil.current=0;
    const offset=()=>Math.max(0,Math.min(count-1,el.scrollTop/Math.max(1,oldHeight)));
    function later(){clearTimeout(quiet);quiet=setTimeout(land,180);}
    function land(){
      clearTimeout(quiet);
      if(frame){cancelAnimationFrame(frame);frame=0;paint();clearTimeout(quiet);}
      if(!moving||touching)return;
      const p=offset(),index=Math.round(p);
      if(Math.abs(p-index)*oldHeight>1.5){
        // Engines without scrollend can briefly pause between momentum
        // and snap. This runs only after input has actually gone quiet.
        el.scrollTo({top:index*oldHeight,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
        later();return;
      }
      moving=false;last="";inputUntil.current=0;events.current.onPosition(index,true);events.current.onLand(index);
    }
    function paint(){
      frame=0;
      const p=offset();
      if(!moving&&Math.abs(p-page)*oldHeight<1.5)return;
      // Focus restoration and a browser re-snapping after a layout change
      // aren't a request to leave a flower, letter or card.
      if(!moving&&performance.now()>inputUntil.current){align();return;}
      moving=true;events.current.onPosition(p,false);
      // The seven garden stops share one room; only chapter changes need
      // a new preview of the whole theatre.
      const preview=Math.abs(Math.round(p)-p)*oldHeight<1.5?Math.round(p):p;
      const lo=placeAt(Math.floor(preview)),hi=placeAt(Math.ceil(preview)),near=placeAt(Math.round(preview)),key=`${lo}:${hi}:${near}`;
      if(last!==key){last=key;events.current.onPreview({lo,hi,near});}
      later();
    }
    function scroll(){if(!frame)frame=requestAnimationFrame(paint);}
    const intent=()=>{inputUntil.current=performance.now()+900;};
    const wheel=e=>{if(!e.ctrlKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX))intent();};
    const down=e=>{touching=true;origin=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null;clearTimeout(quiet);};
    const move=e=>{if(origin&&e.touches.length===1){
      const dx=e.touches[0].clientX-origin[0],dy=e.touches[0].clientY-origin[1];
      if(Math.abs(dy)>3&&Math.abs(dy)>Math.abs(dx))intent();
    }};
    const up=e=>{touching=e.touches.length>0;origin=null;if(!touching&&moving)later();};
    const size=new ResizeObserver(()=>{
      const nextHeight=height();if(nextHeight===oldHeight)return;
      oldHeight=nextHeight;
      if(!moving)align();else later();
    });
    size.observe(el);
    el.addEventListener("scroll",scroll,{passive:true});el.addEventListener("scrollend",land);
    el.addEventListener("wheel",wheel,{passive:true});el.addEventListener("touchmove",move,{passive:true});
    el.addEventListener("touchstart",down,{passive:true});el.addEventListener("touchend",up,{passive:true});el.addEventListener("touchcancel",up,{passive:true});
    return()=>{clearTimeout(quiet);cancelAnimationFrame(frame);size.disconnect();el.removeEventListener("scroll",scroll);el.removeEventListener("scrollend",land);
      el.removeEventListener("wheel",wheel);el.removeEventListener("touchmove",move);
      el.removeEventListener("touchstart",down);el.removeEventListener("touchend",up);el.removeEventListener("touchcancel",up);};
  },[page,count,enabled,turn]);
  function keys(e){
    if(!enabled||turn||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||
      e.target.closest("button:not(.pick-stem),input,label,[role=button],.letter-scroll,.photo-note"))return;
    const d=({ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1})[e.key];
    if(!d)return;
    const room=e.target.closest(".stage-room");
    if(room&&(d>0?room.scrollTop+room.clientHeight<room.scrollHeight-2:room.scrollTop>2))return;
    const el=port.current,h=pageHeight(el,count),n=Math.max(0,Math.min(count-1,Math.round(el.scrollTop/h)+d));
    e.preventDefault();e.currentTarget.focus({preventScroll:true});
    inputUntil.current=performance.now()+900;
    el.scrollTo({top:n*h,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
  }
  return {port,keys};
}
