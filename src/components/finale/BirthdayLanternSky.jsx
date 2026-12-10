import { useId, useLayoutEffect, useRef, useState } from "react";
import C from "../../data/keepsakeContent";
import { Ornament } from "../Ornaments";
import { chime } from "../../utils/soundAndParticles";
import BirthdayFireworks from "./BirthdayFireworks";

const copy=C.celebration,{hold,dedicationStagger,drift,releaseGap}=copy;
const clamp=n=>Math.min(1,Math.max(0,n));

function makeFlights(){
  const dedication=copy.lines.map((text,i)=>({lang:"en",language:copy.dedication,text,english:text,
    start:hold+i*dedicationStagger,x:i%2?77:23,lift:0,dedication:true}));
  const firstRelease=dedication.length?dedication.at(-1).start+drift:hold;
  // Shuffle distinct, inset spots so the lanterns spread out without clipping.
  const spots=[0,39].flatMap(lift=>[19,50,81].map(x=>({x,lift})));
  for(let i=spots.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [spots[i],spots[j]]=[spots[j],spots[i]];
  }
  const messages=copy.phrases.map((phrase,i)=>{
    const {x,lift}=spots[i%spots.length];
    return {...phrase,x:x+Math.random()*2-1,lift,start:firstRelease+i*releaseGap};
  });
  return [...dedication,...messages];
}

export default function BirthdayLanternSky({active,Lantern,onFinish,surface}){
  const [flights]=useState(makeFlights);
  const [fireworks,setFireworks]=useState(true);
  const [selected,setSelected]=useState(null),[paused,setPaused]=useState(false),[focused,setFocused]=useState(false);
  const [announcement,setAnnouncement]=useState(null);
  const translationId=useId();
  const elapsed=useRef(0),lights=useRef([]),lastAnnounced=useRef(-1),finish=useRef(onFinish),shell=useRef(null),resume=useRef(null);
  finish.current=onFinish;
  const held=paused||focused||selected!==null;

  // All lanterns share active time. Pausing never spends the remainder
  // of a flight or advances the card handoff in the background.
  useLayoutEffect(()=>{
    if(fireworks)return;
    const finishAt=flights.length?flights.at(-1).start+drift+.4:0;
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    let frame=0,last=null;
    function paint(){
      const t=elapsed.current,quiet=motion.matches;
      flights.forEach(({start,lift,dedication},i)=>{
        const el=lights.current[i],age=t-start;
        el.hidden=age<0||age>=drift;
        if(el.hidden)return;
        const p=clamp(age/drift),sway=quiet?0:(i%2?1:-1)*Math.sin(p*Math.PI*1.3)*(dedication?9:4);
        el.style.opacity=String(clamp(Math.min(age/.35,(drift-age)/.65)));
        el.style.setProperty("--sway",`${sway}px`);
        el.style.setProperty("--rise",`${lift+(quiet?(dedication?19:10):7+(dedication?34:18)*p)}cqh`);
        if(age>=.38&&i>lastAnnounced.current){lastAnnounced.current=i;setAnnouncement(flights[i]);}
      });
    }
    function tick(now){
      const step=last===null?0:Math.min(100,Math.max(0,now-last));
      last=now;elapsed.current+=step/1000;
      paint();
      if(elapsed.current>=finishAt){finish.current();return;}
      frame=requestAnimationFrame(tick);
    }
    paint();
    if(active&&!held)frame=requestAnimationFrame(tick);
    motion.addEventListener("change",paint);
    return()=>{cancelAnimationFrame(frame);motion.removeEventListener("change",paint);};
  },[flights,fireworks,active,held]);

  useLayoutEffect(()=>{if(selected!==null)resume.current?.focus({preventScroll:true});},[selected]);
  function letGo(){shell.current?.focus({preventScroll:true});setSelected(null);setFocused(false);setPaused(false);}
  const note=selected===null?null:flights[selected];
  return <section ref={shell} className="birthday-lantern-sky" role="region" aria-label={copy.label} tabIndex={-1}
    data-phase={fireworks?"fireworks":"lanterns"} data-paused={held}
    onKeyDown={e=>{if(e.key==="Escape"&&note){e.preventDefault();e.stopPropagation();letGo();}}}>
    <header className="lantern-greeting">
      <h2>{copy.greeting}</h2>
      <Ornament/>
      <p>{copy.tagline}</p>
    </header>
    {fireworks?<BirthdayFireworks surface={surface} active={active} onFinish={()=>setFireworks(false)}/>:<>
    <div className="lantern-flight">
      <div className="lantern-lights" inert={!!note||undefined}>
        {flights.map((item,i)=><button key={`${item.lang}-${i}`} ref={el=>{lights.current[i]=el;}} hidden type="button"
          className={`dedication-lantern${item.dedication?" dedication-light":""}`} style={{left:`${item.x}%`}}
          data-language={item.lang} data-silent=""
          onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))setFocused(true);}}
          onBlur={()=>setFocused(false)} onClick={()=>{chime("wish");setSelected(i);}}>
          <Lantern golden={i%2===1||item.dedication}/>
          <bdi className="lantern-phrase" lang={item.lang}>{item.text}</bdi>
        </button>)}
      </div>
      {note&&<aside className="lantern-translation" aria-label={copy.english}>
        <p className="eyebrow">{note.language} <span aria-hidden="true">·</span> {copy.english}</p>
        {note.lang!=="en"&&<p className="lantern-original"><bdi lang={note.lang}>{note.text}</bdi></p>}
        <p id={translationId} className="lantern-english" lang="en">{note.english}</p>
        <button ref={resume} type="button" className="subtle-button" aria-describedby={translationId} data-silent="" onClick={letGo}>{copy.sendOn}</button>
      </aside>}
    </div>
    <footer className="lantern-footer">
      <p>{copy.hint}</p>
      <button type="button" className="text-button" data-silent="" disabled={!!note} onClick={()=>setPaused(value=>!value)}>{paused?copy.resume:copy.pause}</button>
    </footer>
    <span className="sr-only" role="status">{announcement&&<bdi lang={announcement.lang}>{announcement.text}</bdi>}</span>
    </>}
  </section>;
}
