import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Headphones, Volume2, VolumeX } from "lucide-react";
import C from "../../data/keepsakeContent";
import { BrandMark, Star } from "../Ornaments";
import Starfield from "../Starfield";
import { burstAt, getMuted, subscribeMute, toggleMute } from "../../utils/soundAndParticles";
import { startMusicIfNew } from "../../utils/moonlightPlayer";
import { cameraUnavailable } from "../../utils/birthdayFilm";
import { useNightCue } from "./NightScore";

const points=[[61,206],[178,263],[305,180]];
const W=400,H=316;
const segmentDistance=(x,y,[ax,ay],[bx,by])=>{
  const dx=bx-ax,dy=by-ay;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(x-ax-dx*t,y-ay-dy*t);
};

export default function StarlightPrelude({leaving,onEnter,moonRef,blocked,saved,onResume,filmView,onRecord}) {
  const [lights,setLights]=useState([]);
  const gathered=useRef([]),map=useRef(null),stroke=useRef(null),entering=useRef(false);
  const liveThread=useRef(null),title=useRef(null);
  const muted=useSyncExternalStore(subscribeMute,getMuted);
  const complete=lights.length===points.length;
  const offerCamera=!cameraUnavailable();
  useEffect(()=>{title.current?.focus({preventScroll:true});},[]);
  useNightCue(!leaving&&!blocked&&lights.length>0&&!complete,`lights-${lights.join("-")}`,C.flow.pacing.firstLight,()=>{
    const i=points.findIndex((_,n)=>!gathered.current.includes(n));
    if(i<0)return;
    const r=map.current.getBoundingClientRect();
    collect(i,r.left+points[i][0]/W*r.width,r.top+points[i][1]/H*r.height,false);
    if(gathered.current.length===points.length)enter();
  });
  function collect(i,x,y,touched=true) {
    if(entering.current||gathered.current.includes(i))return;
    gathered.current=[...gathered.current,i];
    setLights(gathered.current);
    burstAt(x,y,gathered.current.length===3?"open":"star",touched);
  }
  function enter() {
    if(entering.current)return;
    entering.current=true;
    onEnter();
  }
  function trace(e) {
    const r=map.current.getBoundingClientRect();
    const here=[e.clientX,e.clientY],last=stroke.current?.last||here;
    points.forEach(([x,y],i)=>{
      const sx=r.left+x/W*r.width,sy=r.top+y/H*r.height;
      if(segmentDistance(sx,sy,last,here)<=27)collect(i,e.clientX,e.clientY);
    });
    const tip=liveThread.current,lastStar=points[gathered.current.at(-1)];
    if(tip&&lastStar&&gathered.current.length<3){
      tip.setAttribute("x1",lastStar[0]);tip.setAttribute("y1",lastStar[1]);
      tip.setAttribute("x2",(e.clientX-r.left)/r.width*W);tip.setAttribute("y2",(e.clientY-r.top)/r.height*H);
      tip.setAttribute("opacity",".6");
    }else tip?.setAttribute("opacity","0");
    stroke.current={id:e.pointerId,last:here};
  }
  function endStroke(){stroke.current=null;liveThread.current?.setAttribute("opacity","0");}
  function release(e) {
    if(stroke.current?.id!==e.pointerId)return;
    trace(e);endStroke();
    if(map.current.hasPointerCapture(e.pointerId))map.current.releasePointerCapture(e.pointerId);
    if(gathered.current.length)startMusicIfNew();
    // Audio is unlocked by the final release itself, including on iOS.
    if(gathered.current.length===3)enter();
  }
  const route=lights.map(i=>points[i]);
  if(complete)route.push([209,123]);
  return <section className={`starlight-prelude ${leaving?"unfolding":""}`} aria-labelledby="prelude-title" inert={leaving||blocked||undefined}>
    <Starfield paused={blocked||leaving}/>
    <header className="prelude-mast">
      <div className="brand-lockup"><BrandMark/><span>{C.edition.brand}</span><b/><small>{C.edition.imprint}</small></div>
      <div className="prelude-tools"><span className="edition-badge"><Star size={10}/>{C.edition.badge}</span>
        <button className="volume-toggle" aria-label={muted?C.ui.unmute:C.ui.mute} aria-pressed={muted} onClick={toggleMute}>{muted?<VolumeX size={17}/>:<Volume2 size={17}/>}</button></div>
    </header>
    <div className="prelude-composition">
      <div className="prelude-copy">
        <div className="intro-kicker eyebrow"><span/>{C.prologue.eyebrow}</div>
        <h1 id="prelude-title" ref={title} tabIndex={-1}>{C.prologue.title}<em>{C.prologue.italicTitle}</em></h1>
        <p>{C.prologue.invitation}</p>
        <section className="prelude-note" aria-labelledby="prelude-note-title">
          <h2 id="prelude-note-title">{C.prologue.noteTitle}</h2>
          <p className="prelude-headphones"><Headphones size={15} aria-hidden="true"/>{C.prologue.headphones}</p>
          <p>{C.prologue.note}</p>
          <p>{C.prologue.photoHint}</p>
          <div className="prelude-choices">
            <button className="gold-button"
              disabled={offerCamera&&(!["idle","ready"].includes(filmView.status)||!!filmView.cloudAction)}
              onClick={offerCamera?onRecord:enter}>
              {saved?C.savedPlace.restart:C.prologue.skip}<ArrowRight size={13} aria-hidden="true"/>
            </button>
          </div>
        </section>
      </div>
      <div className="prelude-figure">
        <div className="prelude-dateline eyebrow"><span/><time dateTime={C.birthMoon.utc}>{C.birthMoon.date}</time><span/></div>
        <div className="quest-map" ref={map}
          onPointerDown={e=>{if(!e.isPrimary||e.button!==0)return;stroke.current=null;e.currentTarget.setPointerCapture(e.pointerId);trace(e);}}
          onPointerMove={e=>{if(stroke.current?.id===e.pointerId)trace(e);}}
          onPointerUp={release} onPointerCancel={endStroke} onLostPointerCapture={endStroke}>
          <span className="quest-lunar-halo"/>
          <svg className="quest-etching" viewBox={`0 0 ${W} ${H}`} fill="none" aria-hidden="true">
            <g stroke="currentColor" transform="rotate(-19 208 116)">
              <ellipse cx="208" cy="116" rx="110" ry="94" strokeWidth=".55" opacity=".52" strokeDasharray="1 5"/>
              <ellipse cx="208" cy="116" rx="92" ry="91" strokeWidth=".5" opacity=".29"/>
              <ellipse cx="208" cy="116" rx="134" ry="48" strokeWidth=".55" opacity=".45" transform="rotate(-8 208 116)"/>
              <path d="M98 112c4-40 28-66 51-77m149 128c-9 16-28 32-54 40" strokeWidth=".9" opacity=".8"/>
              <circle cx="100" cy="97" r="2" fill="currentColor" strokeWidth="0"/>
            </g>
            <g fill="currentColor">
              <path d="m283 24 1.5 7.5L292 33l-7.5 1.5L283 42l-1.5-7.5L274 33l7.5-1.5Z"/>
              <path d="m115 106 1 5 5 1-5 1-1 5-1-5-5-1 5-1Z"/>
              <circle cx="329" cy="84" r="1.3"/><circle cx="91" cy="66" r="1.1"/><circle cx="248" cy="227" r="1.3"/>
            </g>
            <path d="M61 206Q115 247 178 263Q254 235 305 180" stroke="currentColor" strokeWidth=".85" strokeDasharray="1.5 5" opacity=".6"/>
            {route.slice(1).map(([x,y],i)=><motion.path key={`${route[i]}-${x},${y}`} className="lit-quest-thread"
              d={`M${route[i][0]} ${route[i][1]}L${x} ${y}`} stroke="currentColor" strokeWidth="1.3"
              initial={{pathLength:0}} animate={{pathLength:1}} transition={{duration:.34,ease:"easeOut"}}/>)}
            <line ref={liveThread} opacity="0" stroke="#e4cba0" strokeWidth=".9"/>
          </svg>
          <img ref={moonRef} src={C.birthMoon.image} className="prelude-moon" alt={C.birthMoon.alt} draggable="false"/>
          {points.map(([x,y],i)=><button key={i} className={`quest-star ${lights.includes(i)?"gathered":""}`} data-silent=""
            aria-pressed={lights.includes(i)} aria-label={`${C.prologue.gather} ${i+1}`}
            style={{left:`${x/W*100}%`,top:`${y/H*100}%`,"--beat":`${-i*.8}s`}}
            onClick={e=>{
              const r=e.currentTarget.getBoundingClientRect();
               collect(i,e.detail?e.clientX:r.x+r.width/2,e.detail?e.clientY:r.y+r.height/2);
              startMusicIfNew();
              if(gathered.current.length===3)enter();
            }}>
            <span className="quest-star-ring"/><Star size={21}/>
          </button>)}
        </div>
        <p className="quest-instruction">{complete?C.prologue.ready:C.prologue.instruction}</p>
      </div>
      <div className="prelude-receipt">
        <div className="quest-tally" aria-live="polite" aria-atomic="true">
          <span className="tally-marks" aria-hidden="true">{points.map((_,i)=><i key={i} className={i<lights.length?"lit":""}/>)}</span>
          <span>{lights.length} / {points.length} {C.prologue.gathered}</span>
        </div>
        {saved&&<div className="return-bookmark"><small>{C.savedPlace.local}</small><button className="subtle-button" onClick={onResume}>
          {saved.act===3?C.savedPlace.letter:saved.card?C.savedPlace.card:C.savedPlace.continue}</button></div>}
        <p className="route-invitation">{C.journeyBar.hint}</p>
      </div>
    </div>
  </section>;
}
