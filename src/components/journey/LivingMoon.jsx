import { useLayoutEffect, useRef } from "react";
import C from "../../data/keepsakeContent";

// One historical Moon throughout the night; only its framing and glow change.
export default function LivingMoon({place,stage,imageRef}) {
  const body=useRef(null);
  useLayoutEffect(()=>{
    const el=body.current,world=stage.current||el?.parentElement;
    if(!el||!world)return;
    function align(){
      const box=world.getBoundingClientRect(),w=world.clientWidth,h=world.clientHeight;
      if(!w||!h||!box.width)return;
      const mark=place===0?world.querySelector(".moon-berth"):place===4?world.querySelector(".full-moon-orb"):null;
      const r=mark?.getBoundingClientRect();
      const tile=mark?.closest("[data-room]")?.getBoundingClientRect()||box;
      const stops=[[.5,.28,.44,1],[.85,.125,.15,.54],[.84,.115,.12,.46],[.18,.1,.12,.32],[.49,.21,.25,1],[.5,.2,.2,0]];
      const [px,py,ps,alpha]=stops[place];
      const size=r?.width?r.width*w/box.width:w*ps;
      const x=r?.width?(r.left-tile.left)*w/box.width:w*px-size/2;
      const y=r?.height?(r.top-tile.top)*h/box.height:h*py-size/2;
      el.style.transform=`translate3d(${x}px,${y}px,0) scale(${size/100})`;
      el.style.opacity=String(alpha);
    }
    align();
    const observer=new ResizeObserver(align);observer.observe(world);
    return()=>observer.disconnect();
  },[place,stage]);
  return <div ref={body} className="living-moon" aria-hidden="true">
    <img ref={imageRef} src={C.birthMoon.image} alt=""/>
  </div>;
}
