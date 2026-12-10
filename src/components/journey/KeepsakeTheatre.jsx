import { useLayoutEffect, useRef } from "react";
import C from "../../data/keepsakeContent";
import { Envelope } from "./ObjectArt";
import LivingMoon from "./LivingMoon";
import useSceneScroll from "./useSceneScroll";
import { useMotionValue } from "framer-motion";
import { cardAct, chapterCount, pageFor, placeAt, stemCount, gardenOffset } from "./nightRoute";

const curve="cubic-bezier(.42,0,.22,1)";
const pose=(x,y,k=1,r=0)=>`translate3d(${x}px,${y}px,0) rotate(${r}deg) scale(${k})`;

/** Gestures and scripted handoffs use the exact same native snap points.
 * Only the object being carried animates independently of the scrollport. */
export default function KeepsakeTheatre({act,turn,visited,onArrive,renderRoom,moonRef,surface,enabled,glide,gardenStep,onPreview,onLand,cardUnlocked}){
  const stage=useRef(null),strip=useRef(null),effect=useRef(null),complete=useRef(onArrive);
  complete.current=onArrive;
  const picking=useMotionValue(0),page=pageFor(act,gardenStep);
  const count=chapterCount(cardUnlocked),pageCount=count+stemCount;
  function track(p,settled=false){picking.set(gardenOffset(p));surface[settled?"settle":"track"](placeAt(p));}
  const {port,keys}=useSceneScroll({page,turn,enabled,count:pageCount,onPosition:track,onLand,onPreview});
  useLayoutEffect(()=>{
    if(!turn){picking.set(gardenStep);surface.settle(act);return;}
    const world=stage.current,fx=effect.current,carrier=strip.current,scroller=port.current;
    const mq=matchMedia("(prefers-reduced-motion: reduce)");
    let alive=true,finished=false,artReady=false,frame=0;
    const animations=[],copies=[];
    const measure=()=>Math.max(1,scroller.firstElementChild.offsetHeight/pageCount);
    let height=measure(),target=Math.round(turn.page*height);
    function done(){if(alive&&!finished){finished=true;picking.set(gardenOffset(turn.page));surface.settle(turn.to);complete.current(turn);}}
    function park(){scroller.scrollTop=Math.round(turn.page*measure());done();}
    if(mq.matches||!carrier.animate){park();return;}
    const from=carrier.querySelector(`[data-room="${turn.from}"]`),to=carrier.querySelector(`[data-room="${turn.to}"]`);
    const w=world.clientWidth,h=world.clientHeight,box=world.getBoundingClientRect(),sx=w/box.width,sy=h/box.height;
    const d=turn.kind==="atlas"?860:turn.kind==="unseal"||turn.kind==="fold"?1380:1220;
    const base=document.timeline.currentTime,origin=turn.origin||{x:w*.5,y:h*.5,w:34};
    function run(node,frames,length=1,delay=0){
      if(!node)return null;
      const a=node.animate(frames,{duration:d*length,delay:d*delay,easing:curve,fill:"both"});
      if(base!==null)a.startTime=base;
      animations.push(a);return a;
    }
    function rect(node){
      const r=node.getBoundingClientRect(),room=node.closest("[data-room]").getBoundingClientRect();
      return{x:(r.x+r.width/2-room.x)*sx,y:(r.y+r.height/2-room.y)*sy,w:r.width*sx,h:r.height*sy};
    }
    function carry(node){
      const b=rect(node),holder=document.createElement("div");holder.className="carried-artifact";holder.inert=true;
      Object.assign(holder.style,{width:`${b.w}px`,height:`${b.h}px`,marginLeft:`${-b.w/2}px`,marginTop:`${-b.h/2}px`});
      const copy=node.cloneNode(true);
      for(const el of [copy,...copy.querySelectorAll("[id]")])el.removeAttribute("id");
      for(const image of copy.querySelectorAll("img"))image.alt="";
      Object.assign(copy.style,{position:"absolute",inset:"0",width:"100%",height:"100%",maxHeight:"none",minHeight:"0",margin:"0",transform:"none",pointerEvents:"none"});
      holder.append(copy);fx.append(holder);copies.push(holder);return {holder,b};
    }
    if(turn.kind==="seed"){
      const b=rect(to.querySelector(".bouquet-stage"));
      run(fx.querySelector(".light-seed"),[
        {transform:pose(origin.x,origin.y,.3),opacity:.5},
        {transform:pose(origin.x-12,origin.y-20,1,-12),opacity:1,offset:.22},
        {transform:pose(b.x-16,b.y+b.h*.37,.87,7),opacity:1,offset:.74},
        {transform:pose(b.x,b.y+b.h*.25,.12),opacity:0},
      ]);
    }else if(turn.kind==="unwrap"){
      const photo=to.querySelector(".memory-stage"),{holder,b}=carry(photo);
      run(holder,[{transform:pose(origin.x,origin.y,Math.max(.09,Math.min(.32,origin.w/b.w)),-12),opacity:.94},
        {transform:pose(b.x-11,b.y+24,.87,-3),opacity:1,offset:.72},{transform:pose(b.x,b.y),opacity:1}]);
      run(photo,[{opacity:0},{opacity:0,offset:.96},{opacity:1}]);
    }else if(turn.kind==="unseal"){
      const env=fx.querySelector(".travelling-envelope"),b=rect(to.querySelector(".stationery"));
      run(env,[{transform:pose(origin.x,origin.y,Math.min(.94,origin.w/182),4),opacity:1},
        {transform:pose(w*.5,h*.48,1.1,-2),opacity:1,offset:.47},
        {transform:pose(b.x,b.y+10,.94),opacity:0}]);
      run(env.querySelector(".envelope-flap"),[{transform:"rotateX(0deg)"},{transform:"rotateX(155deg)"}],.42,.18);
      run(env.querySelector(".envelope-sheet"),[{transform:"translateY(0)"},{transform:"translateY(-58%)"}],.37,.31);
      run(env.querySelector(".envelope-seal"),[{opacity:1},{opacity:0}],.18,.19);
      run(from.querySelector(".tucked-letter"),[{opacity:0},{opacity:0}]);
    }else if(turn.kind==="fold"){
      const lantern=to.querySelector(".carried-letter");
      if(lantern){
        const {holder,b}=carry(lantern);
        run(holder,[{transform:pose(origin.x,origin.y,.38,-11),opacity:0},
          {transform:pose(w*.61,h*.44,1.17,4),opacity:1,offset:.38},{transform:pose(b.x,b.y),opacity:1}]);
        run(lantern,[{opacity:0},{opacity:0,offset:.97},{opacity:1}]);
      }
      run(from.querySelector(".stationery"),[{transform:"scale(1)"},{transform:"scale(.84,.86) rotate(-4deg)"}],.85);
    }
    function follow(){
      frame=0;
      if(!alive||finished)return;
      const top=scroller.scrollTop;
      track(top/height);
      if(artReady&&Math.abs(top-target)<1.6)done();
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(follow);}
    const size=new ResizeObserver(()=>{height=measure();target=Math.round(turn.page*height);schedule();});
    size.observe(scroller);
    scroller.addEventListener("scroll",schedule,{passive:true});
    scroller.scrollTo({top:target,behavior:"smooth"});
    Promise.all(animations.map(a=>a.finished)).then(()=>{if(alive){artReady=true;schedule();}},()=>{});
    // Safari can cancel native smooth scrolling when its address bar resizes.
    const fallback=setTimeout(park,Math.max(d+240,1450));
    const calm=()=>{if(mq.matches)park();};
    mq.addEventListener("change",calm);
    return()=>{alive=false;clearTimeout(fallback);cancelAnimationFrame(frame);size.disconnect();scroller.removeEventListener("scroll",schedule);
      animations.forEach(a=>a.cancel());copies.forEach(n=>n.remove());mq.removeEventListener("change",calm);};
  },[turn,act,gardenStep,picking,surface,port,pageCount]);
  return <div ref={stage} className="keepsake-stage" role="region" aria-label={C.theatre.label} tabIndex={0} aria-busy={!!turn} onKeyDown={keys}>
    <LivingMoon place={turn?.to??glide?.near??act} stage={stage} imageRef={moonRef}/>
    <div ref={port} className={`scene-scrollport ${turn?"scripted":glide?"gliding":""}`}>
    <div className="scene-roll" style={{height:`${pageCount*100}%`}}><div ref={strip} className={`world-strip ${turn?"travelling":""}`}>
      {C.chapters.slice(0,count).map((c,i)=>{
        const active=i===act&&!turn&&!glide;
        const visible=i===act||(glide&&i>=glide.lo&&i<=glide.hi)||(turn&&i>=Math.min(act,turn.to)&&i<=Math.max(act,turn.to));
        const pages=i===1?stemCount+1:1;
        const room=(visible||!!(visited&(1<<i)))&&<div className={`stage-room${i===cardAct?" card-room":""}`} data-room={i}
          hidden={!visible} role="group" aria-label={c.label} tabIndex={-1} aria-hidden={!active||undefined} inert={!active||undefined}>
          {renderRoom(i,active,picking)}</div>;
        return <div className={`scene-sheet ${i===1?"garden-run":""}`} key={c.id} style={{height:`${pages*100/pageCount}%`}}>
          {i===1?<>{Array.from({length:pages},(_,j)=><i aria-hidden="true" key={j} className="garden-snap" style={{top:`${j*100/pages}%`,height:`${100/pages}%`}}/>)}
            <div className="garden-viewport" style={{height:`${100/pages}%`}}>{room}</div></>:room}
        </div>;
      })}
    </div></div></div>
    {turn&&<div ref={effect} className={`object-handoff handoff-${turn.kind}`} aria-hidden="true">
      {turn.kind==="seed"&&<span className="light-seed"><i/><b/><em/></span>}
      {turn.kind==="unseal"&&<div className="travelling-envelope"><Envelope/></div>}
    </div>}
  </div>;
}
