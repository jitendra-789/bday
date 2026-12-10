import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BookOpen, Eye, Pause, Play, RotateCcw } from "lucide-react";
import C from "../../data/keepsakeContent";
import { Star } from "../Ornaments";
import { useNightCue } from "../journey/NightScore";
import useObjectRitual from "../journey/useObjectRitual";
import { RitualHint } from "../journey/ObjectArt";
import { SignStamp } from "../SignLanguageModal";
import LetterText, { letterText as fullText } from "../reading/LetterText";

export default function Act4TypewriterLetter({onNavigate,onSign,discovered,obscured,active,guided,visit,onRead,onLetterScore}) {
  const [length,setLength]=useState(C.letter.salutation.length),[paused,setPaused]=useState(false),[speed,setSpeed]=useState(1),[atEnd,setAtEnd]=useState(true);
  const scroll=useRef(null),follow=useRef(true),paper=useRef(null),revealed=useRef(false);
  const ink=useRef(C.letter.salutation.length),readerInput=useRef(-Infinity),[rewind,setRewind]=useState(0);
  const done=length>=fullText.length;
  useEffect(()=>{if(active&&done)onLetterScore(true);},[active,done,onLetterScore]);
  const fold=useObjectRitual({kind:"corner",enabled:active,onComplete:node=>onNavigate(4,"fold",node)});
  useNightCue(guided&&done&&!paused&&(atEnd||follow.current),`ink-${visit}-${done}`,C.flow.pacing.letterRest,
    ()=>onNavigate(4,"fold",paper.current?.querySelector(".gilded-corner"),true),
    p=>paper.current?.style.setProperty("--folding",String(Math.max(0,(p-.7)/.3))));
  useEffect(()=>{
    if(paused||obscured)return;
    let timer;
    // The pen owns its cadence. It does not wait for a React render before
    // scheduling the next letter (important on slower devices).
    function write(){
      if(ink.current>=fullText.length)return;
      const last=fullText[ink.current-1];
      const delay=last==="\n"?270:".!?".includes(last)?220:",;—".includes(last)?110:19+Math.random()*25;
      timer=setTimeout(()=>{
        if(ink.current>=fullText.length)return;
        ink.current++;setLength(ink.current);write();
      },delay/speed);
    }
    write();return()=>clearTimeout(timer);
  },[paused,speed,obscured,rewind]);
  useLayoutEffect(()=>{
    const page=scroll.current;if(!page)return;
    if(revealed.current){page.scrollTop=0;revealed.current=false;follow.current=false;}
    else if(follow.current)page.scrollTop=page.scrollHeight;
    setAtEnd(page.scrollHeight-page.scrollTop-page.clientHeight<32);
  },[length,done]);
  function replay(){onLetterScore(false);ink.current=C.letter.salutation.length;setLength(ink.current);setRewind(n=>n+1);setPaused(false);follow.current=true;scroll.current.scrollTop=0;paper.current.style.setProperty("--folding","0");}
  function reading(){readerInput.current=performance.now();}
  function warmPaper(e){
    const r=paper.current.getBoundingClientRect();
    paper.current.style.setProperty("--warm-x",`${(e.clientX-r.left)/r.width*100}%`);
    paper.current.style.setProperty("--warm-y",`${(e.clientY-r.top)/r.height*100}%`);
  }
  return <section className="inner-act letter-act">
    <div ref={paper} className={`stationery ${paused?"pen-resting":""}`} onPointerMove={warmPaper}>
      <button className="gilded-corner ritual-target" {...fold} aria-label={C.theatre.foldAction} aria-describedby="corner-invitation"><i/><Star size={9}/></button>
      <div className="paper-top"><button className="letter-candle" disabled={done} aria-pressed={paused} aria-label={paused?C.flow.candleResume:C.flow.candlePause}
        onClick={()=>setPaused(p=>!p)}><svg viewBox="0 0 32 43" width="25" height="34" aria-hidden="true">
          <ellipse cx="16" cy="38" rx="10" ry="2.6" fill="#a9916b"/><path d="M12 19q4-2 8 0v17q-4 3-8 0Z" fill="#d1bc96"/>
          <path d="M12 22l8-3m-8 9 8-4m-8 10 8-4" stroke="#a88b65" strokeWidth="1"/>
          <path d="M16 19v-4" stroke="#6f5947"/><path className="writing-flame" d="M16 17C6 11 16 7 16 1c2 7 9 12 0 16Z" fill="#f5c477"/>
        </svg></button><span>{C.letter.paperHeading}</span></div>
      <div className="letter-date">{C.meta.date}</div>
      <div className="letter-scroll" ref={scroll} role="region" aria-label={C.letter.title} tabIndex="0" onPointerDown={reading} onPointerMove={e=>{if(e.buttons)reading();}} onWheel={reading} onKeyDown={reading}
        onScroll={e=>{const n=e.currentTarget,near=n.scrollHeight-n.scrollTop-n.clientHeight<32;
          // A queued programmatic scroll is not the reader looking back.
          if(performance.now()-readerInput.current<1600)follow.current=near;
          setAtEnd(near);
        }}>
        <div className="letter-writing" aria-hidden="true"><LetterText length={length} typing={!done}/></div>
        <div className="sr-only"><LetterText/></div>
      </div>
      <div className="letter-seal-row"><div className="wax-seal"><SignStamp id="always" onOpen={onSign} discovered={discovered.includes("always")}/></div>
        <span/><button className="open-folio" onClick={e=>onRead(e.currentTarget)}><BookOpen size={16}/>{C.letter.readFull}</button></div>
      <div className="reader-controls">
        <button disabled={done} onClick={()=>setPaused(p=>!p)}>{paused?<Play size={14}/>:<Pause size={14}/>}<span>{paused?C.ui.resume:C.ui.pause}</span></button>
        <button aria-label={`${C.letter.speed}: ${speed}×`} onClick={()=>setSpeed(v=>v===1?2:1)}><b>{C.letter.speeds[speed-1]}</b></button>
        <button disabled={done} onClick={()=>{revealed.current=true;ink.current=fullText.length;setLength(ink.current);setPaused(false);}}><Eye size={15}/><span>{C.letter.reveal}</span></button>
        <button onClick={replay} aria-label={C.ui.replay}><RotateCcw size={15}/></button>
      </div>
    </div>
    <RitualHint id="corner-invitation">{C.theatre.foldHint}</RitualHint>
  </section>;
}
