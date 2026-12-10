import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Flame, Gift, Sparkles, RotateCcw, Flower2 } from "lucide-react";
import C from "../../data/keepsakeContent";
import { Star } from "../Ornaments";
import { useNightCue, readingTime } from "../journey/NightScore";
import { SignStamp } from "../SignLanguageModal";
import BirthdayLanternSky from "../finale/BirthdayLanternSky";
import TiramisuCake from "../finale/TiramisuCake";
import { burstAt, chime, readLocal, writeLocal } from "../../utils/soundAndParticles";

const starPositions=[[13,20],[29,30],[37,12],[51,31],[78,12],[85,39],[68,58],[49,71],[32,61],[20,47]];
function Lantern({golden}) {
  return <svg width="34" height="47" viewBox="0 0 38 52" fill="none" aria-hidden="true">
    <path d="M8 7q12-8 23 0l4 21-9 16H13L4 28Z" fill={golden?"#ebc56c":"#ffaf62"} stroke="#f3cf9b" strokeWidth="1"/>
    <path d="m9 8 5 34m15-35-4 36M19 4l1 39" stroke="#a47743" strokeWidth="1" opacity=".6"/>
    <path d="M16 44q-3-8 4-15 6 10 3 15Z" fill="#fff0bd"/><ellipse cx="19.5" cy="44" rx="7" ry="2" fill="#9c6e42"/>
  </svg>;
}
const getLit=()=>{const ids=readLocal("nocturne:stars",[]);return Array.isArray(ids)?[...new Set(ids.filter(n=>Number.isInteger(n)&&n>=0&&n<C.finale.compliments.length))]:[];};
export default function Act5FullMoonFinale({onSign,discovered,letterTicket,active,guided,obscured,visit,surface,finaleRef,onCelebration,celebration,onCard}) {
  const [litStars,setLitStars]=useState(getLit),[compliment,setCompliment]=useState(null),[lanterns,setLanterns]=useState([]);
  const [goldenUsed,setGoldenUsed]=useState(false),[secretNote,setSecretNote]=useState(false);
  const count=useRef(0),timers=useRef(new Set()),pointer=useRef(null),sky=useRef(null),tracing=useRef(null);
  const running=useRef(false);
  const lit=celebration==="ready",show=celebration==="showing",finished=celebration==="finished";
  const [sentTicket,setSentTicket]=useState(0);
  const total=C.finale.compliments.length,unlocked=discovered.length===C.signs.items.length;
  useEffect(()=>{const bag=timers.current;return()=>bag.forEach(clearTimeout);},[]);
  function later(fn,ms){const timer=setTimeout(()=>{timers.current.delete(timer);fn();},ms);timers.current.add(timer);}
  function lightStar(index){
    setCompliment(index);
    setLitStars(old=>{if(old.includes(index))return old;const next=[...old,index];writeLocal("nocturne:stars",next);return next;});
  }
  function release(event,golden=false,letter=false){
    const rect=sky.current.getBoundingClientRect();
    const x=golden||!event.detail?50:(event.clientX-rect.left)/rect.width*100;
    const y=golden||!event.detail?87:(event.clientY-rect.top)/rect.height*100;
    spawn(x,y,golden,letter);
  }
  function spawn(x,y,golden=false,letter=false){
    const id=count.current++;
    const wish=letter?C.theatre.letterWish:golden?C.finale.goldenWish:C.finale.wishes[id%C.finale.wishes.length];
    setLanterns(ls=>[...ls.slice(-7),{id,x:Math.max(16,Math.min(84,x)),y:Math.max(30,y),wish,golden}]);
    if(golden)setGoldenUsed(true);
    later(()=>setLanterns(ls=>ls.filter(l=>l.id!==id)),8200);
  }
  function celebrate(){
    if(running.current)return;
    running.current=true;setLanterns([]);setSecretNote(false);chime("wish");
    onCelebration("showing");
  }
  function blow(){if(lit)celebrate();}
  function finish(){running.current=false;onCelebration("finished");}
  useImperativeHandle(finaleRef,()=>({celebrate}),[onCelebration]);
  function relight(){timers.current.forEach(clearTimeout);timers.current.clear();setLanterns([]);running.current=false;
    onCelebration("ready");}
  const hasLetter=letterTicket>sentTicket;
  const nextStar=C.finale.compliments.findIndex((_,i)=>!litStars.includes(i));
  useNightCue(guided&&lit,`${visit}-${sentTicket}-${litStars.join("-")}-${lit}`,hasLetter?C.flow.pacing.lanternBreath:
    nextStar<0?C.flow.pacing.beforeWish:compliment===null?C.flow.pacing.starBreath:Math.max(C.flow.pacing.starBreath,readingTime(C.finale.compliments[compliment])),()=>{
    if(hasLetter){spawn(78,47,false,true);setSentTicket(letterTicket);}
    else if(nextStar>=0)lightStar(nextStar);
    else blow();
  });
  function drawStars(e){
    const trace=tracing.current;if(!trace||trace.id!==e.pointerId)return;
    const r=sky.current.getBoundingClientRect(),x=e.clientX,y=e.clientY;
    const [px,py]=trace.previous,dx=x-px,dy=y-py;
    const hits=[];
    starPositions.slice(0,total).forEach(([sx,sy],i)=>{
      if(trace.seen.has(i))return;
      const cx=r.left+r.width*sx/100,cy=r.top+r.height*sy/100;
      const t=Math.max(0,Math.min(1,((cx-px)*dx+(cy-py)*dy)/(dx*dx+dy*dy||1)));
      if(Math.hypot(px+t*dx-cx,py+t*dy-cy)<19)hits.push([t,i,cx,cy]);
    });
    hits.sort((a,b)=>a[0]-b[0]).forEach(([,i,cx,cy])=>{trace.seen.add(i);lightStar(i);burstAt(cx,cy,"star");});
    trace.previous=[x,y];
  }
  return <section className={`inner-act finale-act${show?" lantern-showing":""}`}>
    <div className="finale-stage" inert={show||undefined} aria-hidden={show||undefined}>
      <div className="wish-sky" ref={sky} onPointerDown={e=>{
        if(!active||!e.isPrimary||e.button!==0||!e.target.closest(".constellation-star,.lantern-tap-area"))return;
        tracing.current={id:e.pointerId,seen:new Set(),previous:[e.clientX,e.clientY]};
        const touched=e.target.closest("[data-sky-star]");
        if(touched){const i=Number(touched.dataset.skyStar);tracing.current.seen.add(i);lightStar(i);burstAt(e.clientX,e.clientY,"star");}
        e.currentTarget.setPointerCapture(e.pointerId);drawStars(e);
      }} onPointerMove={drawStars} onPointerUp={e=>{
        if(tracing.current?.id!==e.pointerId)return;
        drawStars(e);
        if(!tracing.current.seen.size){const r=e.currentTarget.getBoundingClientRect();spawn((e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100);burstAt(e.clientX,e.clientY,"wish");}
        tracing.current=null;
      }} onPointerCancel={()=>{tracing.current=null;}} onLostPointerCapture={()=>{tracing.current=null;}}>
        <button className="lantern-tap-area" onClick={e=>{if(!e.detail)release(e);}} aria-label={C.finale.skyLabel} data-silent=""/>
        <div className="full-moon-orb" aria-hidden="true"/>
        <svg className="constellation-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {litStars.slice(1).map((id,i)=>{const a=starPositions[litStars[i]%10],b=starPositions[id%10];return <motion.line key={`${litStars[i]}-${id}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} vectorEffect="non-scaling-stroke" stroke="#dfbf80" strokeWidth="1.2" initial={{pathLength:0}} animate={{pathLength:1}}/>;})}
        </svg>
        {C.finale.compliments.map((text,i)=><button key={text} data-sky-star={i} className={`constellation-star ${litStars.includes(i)?"lit":""}`} style={{left:`${starPositions[i%10][0]}%`,top:`${starPositions[i%10][1]}%`}} data-silent="" aria-pressed={litStars.includes(i)} aria-label={`${C.finale.starLabel} ${i+1}`} onClick={e=>{if(!e.detail){lightStar(i);const r=e.currentTarget.getBoundingClientRect();burstAt(r.x+r.width/2,r.y+r.height/2,"star");}}}><Star size={i%3===0?15:11}/></button>)}
        <SignStamp id="birthday" onOpen={onSign} discovered={discovered.includes("birthday")} className="sky-sign"/>
        {letterTicket>sentTicket&&<button className="carried-letter" aria-label={C.theatre.releaseLetter} data-chime="wish" onClick={e=>{release(e,false,true);setSentTicket(letterTicket);}}>
          <Lantern/><span>{C.theatre.foldedLabel}</span>
        </button>}
        {lanterns.map(l=><motion.div key={l.id} className={`sky-lantern ${l.golden?"golden":""}`} style={{left:`${l.x}%`,top:`${l.y}%`}}
          initial={{opacity:0,y:0,x:"-50%",scale:.7}} animate={{opacity:[0,1,1,1,0],y:[0,-15,-75,-180,-300],x:["-50%","-41%","-56%","-38%","-49%"],scale:[.7,1,.88,.72,.45]}} transition={{duration:8,ease:"easeInOut"}}>
          <Lantern golden={l.golden}/><span>{l.wish}</span>
        </motion.div>)}
      </div>
      <div className="constellation-note" aria-live="polite">{compliment!==null?<><Star size={11}/>{C.finale.compliments[compliment]}</>:C.flow.stars}</div>
      <span className="star-count">{litStars.length} / {total} {C.finale.starCount}</span>
      <div className="cake-stage">
         {unlocked&&!show&&<button className="starlight-bloom" data-chime="bloom" aria-label={C.garden.flowers.secret.name} onClick={()=>setSecretNote(n=>!n)} aria-expanded={secretNote}>
          <svg viewBox="0 0 64 108" fill="none" aria-hidden="true">
            <path d="M30 36q14 39-3 66m8-27q-21-7-24-25 19 7 24 25m-1 9q18-23 24-28 0 17-24 28" fill="#4b6153" stroke="#a3966d" strokeWidth="1.1"/>
            <g transform="rotate(-12 30 28)"><path d="m9 12 13 6L30 4l9 14 13-10c6 27-6 43-23 42C12 46 6 33 9 12Z" fill="#4a253f" stroke="#d9bb83" strokeWidth="1.5"/>
              <path d="M9 12q22 17 23 36m20-40c-5 25-24 20-27 38" stroke="#b9947c"/>
              <path d="m20 23 1 4.5 4.5 1-4.5 1-1 4.5-1-4.5-4.5-1 4.5-1Z" fill="#f4dca3"/><circle cx="38" cy="32" r="1.8" fill="#ebd7a4"/></g>
          </svg>
        </button>}
        {secretNote&&<button className="finale-petal-note" onClick={()=>setSecretNote(false)}><span>{C.garden.flowers.secret.name}</span>{C.garden.flowers.secret.note}</button>}
           <button className="cake-button" disabled={!lit} onClick={blow} aria-label={C.finale.blow} aria-describedby={lit?"cake-hint":undefined} data-silent=""
           onPointerDown={e=>{pointer.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId);}}
           onPointerUp={e=>{if(pointer.current&&Math.hypot(e.clientX-pointer.current[0],e.clientY-pointer.current[1])>14&&lit)blow();pointer.current=null;}}>
           <TiramisuCake lit={lit}/>
        </button>
         {finished?<div className="after-wish"><button className="subtle-button" onClick={relight}><RotateCcw size={13}/>{C.finale.relight}</button><button className="subtle-button" onClick={onCard}><Gift size={13}/>{C.finale.openCard}</button></div>:
           <p id="cake-hint" className="cake-hint" aria-hidden={!lit||undefined}>{lit&&<><Flame size={12}/>{C.finale.cakeHint}</>}</p>}
      </div>
      {unlocked&&!show&&<button className="golden-lantern-button" onClick={e=>release(e,true)} data-chime="wish"><Flower2 size={14}/>{goldenUsed?C.finale.goldenWish:C.finale.goldenLantern}<Sparkles size={12}/></button>}
    </div>
    {show&&<BirthdayLanternSky active={active&&!obscured} Lantern={Lantern} onFinish={finish} surface={surface}/>}
  </section>;
}
