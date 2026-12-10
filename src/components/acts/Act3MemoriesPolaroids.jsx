import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Image as ImageIcon, Maximize2, Music2, Rotate3D } from "lucide-react";
import C from "../../data/keepsakeContent";
import { photoSoundtracks } from "../../data/photoSoundtracks";
import { Ornament, Star } from "../Ornaments";
import { SignStamp } from "../SignLanguageModal";
import { playTrack, playPhotoClip, usePlayer } from "../../utils/moonlightPlayer";
import { burstAt } from "../../utils/soundAndParticles";
import { Envelope, RitualHint } from "../journey/ObjectArt";
import useObjectRitual from "../journey/useObjectRitual";
import { useNightCue, readingTime } from "../journey/NightScore";
import TactileSwitch from "../TactileSwitch";

export default function Act3MemoriesPolaroids({onNavigate,onSign,discovered,active,memoryIndex:index,setMemoryIndex:setIndex,guided,visit,onViewPhoto,onBrowseEnd}) {
  const [flipped,setFlipped]=useState(false),[missing,setMissing]=useState(false);
  const dragged=useRef(false),press=useRef(null);
  const slide=useMotionValue(0),tilt=useTransform(slide,[-180,0,180],[-9,0,9]);
  const angle=useMotionValue(0),peeling=useRef(null),print=useRef(null),autoTurn=useRef(null);
  // Safari can composite a mirrored note through a 3D image inside a snap
  // scroller. Switch painted faces at the actual midpoint, including peels.
  const front=useTransform(angle,a=>a<90?"visible":"hidden"),back=useTransform(angle,a=>a>=90?"visible":"hidden");
  const [peek,setPeek]=useState(1),[readingPass,setReadingPass]=useState(0);
  const envelope=useObjectRitual({kind:"envelope",enabled:active,onComplete:node=>onNavigate(3,"unseal",node)});
  const photos=C.memories.photos,photo=photos[index],clip=photoSoundtracks[index];
  const song=clip||C.audio.tracks.find(t=>t.id===photo.track);
  const {track,followStory,photoEnded,error}=usePlayer();
  const timedBySong=!!clip&&track?.id===clip.id&&followStory&&!error;
  const previous=photos[index-1],next=photos[index+1];
  const underlay=(peek===1?next:previous)||(peek===1?previous:next);
  function move(delta,manual=true){
    const target=index+delta;
    if(!photos[target])return;
    if(manual){
      keepPrint();
      if(target===photos.length-1)onBrowseEnd();
    }
    angle.stop();angle.set(0);setFlipped(false);setMissing(false);setIndex(target);
  }
  function flip(e){if(e.detail===0||!dragged.current)setFlipped(f=>!f);}
  useEffect(()=>{setMissing(false);setFlipped(false);},[index]);
  useEffect(()=>{
    const anim=animate(angle,flipped?180:0,{duration:matchMedia("(prefers-reduced-motion: reduce)").matches?0:.64,ease:[.21,.74,.29,1]});
    return()=>anim.stop();
  },[angle,flipped]);
  function keepPrint(){
    if(!autoTurn.current)return;
    autoTurn.current.cancel();autoTurn.current=null;setReadingPass(n=>n+1);
  }
  useEffect(()=>{if(!guided)keepPrint();},[guided]);
  useEffect(()=>()=>autoTurn.current?.cancel(),[]);
  function advancePrint(onSongEnd=false){
    if(index===photos.length-1){onNavigate(3,"unseal",print.current?.parentElement.querySelector(".tucked-letter"),true);return;}
    if(onSongEnd||matchMedia("(prefers-reduced-motion: reduce)").matches){move(1,false);return;}
    const a=print.current.animate([{opacity:1,transform:"rotate(0)"},{opacity:0,transform:"translateX(-32%) rotate(-10deg)"}],
      {duration:530,easing:"cubic-bezier(.45,.05,.66,.96)",fill:"forwards"});
    autoTurn.current=a;
    a.finished.then(()=>{if(autoTurn.current!==a)return;autoTurn.current=null;a.cancel();move(1,false);},()=>{});
  }
  useNightCue(guided&&(!timedBySong||!flipped),`${visit}:${index}:${flipped}:${readingPass}`,flipped?readingTime(photo.note):C.flow.pacing.photoLook,()=>{
    if(!flipped){setFlipped(true);return;}
    advancePrint();
  },p=>print.current?.closest("[data-room]")?.style.setProperty("--drawing-out",String(index===photos.length-1&&flipped?Math.max(0,(p-.83)/.17):0)));
  // Use the player's real end event, not a wall clock that can run ahead of
  // buffering or a paused song. The journey clock still gives gestures priority.
  useNightCue(guided&&timedBySong&&photoEnded,`${visit}:${index}:song-end`,1,()=>advancePrint(true));
  useEffect(()=>{
    if(!active){press.current=null;slide.stop();slide.set(0);}
    return()=>slide.stop();
  },[active,slide]);
  function startDrag(e){
    if(!active||!e.isPrimary||e.button!==0)return;
    dragged.current=false;
    keepPrint();
    if(!e.target.closest(".photograph-button,.photo-note"))return;
    const room=e.currentTarget.closest("[data-room]");
    slide.stop();press.current={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,scale:room.getBoundingClientRect().width/room.clientWidth};
  }
  function trackDrag(e){
    const p=press.current;if(!p||p.id!==e.pointerId)return;
    const dx=(e.clientX-p.x)/p.scale,dy=(e.clientY-p.y)/p.scale;
    if(!dragged.current&&Math.abs(dx)>7&&Math.abs(dx)>Math.abs(dy)*1.2){
      dragged.current=true;e.currentTarget.setPointerCapture(e.pointerId);
    }
    if(dragged.current){
      const direction=dx<0?1:-1,hasNeighbor=!!photos[index+direction];
      slide.set(Math.sign(dx)*Math.min(hasNeighbor?196:12,Math.abs(dx)*(hasNeighbor ? .78 : .18)));
      if(hasNeighbor)setPeek(direction);
    }
  }
  function endDrag(e){
    const p=press.current;if(!p||p.id!==e.pointerId)return;
    press.current=null;
    const dx=(e.clientX-p.x)/p.scale,dy=(e.clientY-p.y)/p.scale;
    const speed=Math.abs(dx)*1000/Math.max(1,e.timeStamp-p.t);
    // Use the release coordinates too: WebKit can coalesce every move of a
    // fast flick. A flick must never be reinterpreted as a photo flip.
    if(Math.hypot(dx,dy)>8)dragged.current=true;
    const direction=dx<0?1:-1;
    if(photos[index+direction]&&Math.abs(dx)>Math.abs(dy)*1.12&&(Math.abs(dx)>38||(Math.abs(dx)>18&&speed>460))){
      slide.set(0);move(direction);burstAt(e.clientX,e.clientY,"bloom");
    }else animate(slide,0,{type:"spring",stiffness:320,damping:29});
  }
  return <section className="inner-act memories-act">
    <div className="album-mat"><div className="memory-stage">
      <button className="tucked-letter ritual-target" {...envelope} aria-label={C.theatre.envelopeAction} aria-describedby="envelope-invitation"><Envelope/></button>
      <div className="polaroid-underlay far"/><div className="polaroid-underlay near" aria-hidden="true">{underlay&&<img src={underlay.src} alt=""/>}</div>
      <motion.div key={index} ref={print} className="polaroid-drag" style={{x:slide,rotate:tilt}}
        onPointerDownCapture={startDrag} onPointerMove={trackDrag} onPointerUp={endDrag}
        onPointerCancel={()=>{press.current=null;dragged.current=true;slide.set(0);}}
        onClickCapture={e=>{if(dragged.current&&e.detail){e.preventDefault();e.stopPropagation();}}}
        initial={{opacity:.65}} animate={{opacity:1}} transition={{duration:.2}}>
        <motion.div className="polaroid-flipper" style={{rotateY:angle}}>
          <motion.div className="polaroid-face front" style={{visibility:front}} aria-hidden={flipped} inert={flipped||undefined}>
            <div className="photograph-window"><button className="photograph-button" onClick={flip} aria-label={`${C.memories.flip}: ${photo.caption}`} data-chime="bloom">
              {missing?<span className="photo-fallback"><ImageIcon/><span>{C.memories.unavailable}</span></span>:<img src={photo.src} alt={photo.alt} style={{objectPosition:photo.position}} draggable="false" onError={()=>setMissing(true)}/>}
              <span className="photo-grain"/><span className="photo-number">{String(index+1).padStart(2,"0")}</span>
            </button>
              {previous&&<button className="photo-edge left" aria-label={`${C.ui.previous}: ${previous.caption}`} onClick={()=>{if(!dragged.current)move(-1);}}><ChevronLeft size={15}/></button>}
              {next&&<button className="photo-edge right" aria-label={`${C.ui.next}: ${next.caption}`} onClick={()=>{if(!dragged.current)move(1);}}><ChevronRight size={15}/></button>}
            </div>
            <button className="photo-curl" aria-label={C.flow.peel} onPointerDown={e=>{
              if(!active||!e.isPrimary||e.button!==0)return;
              peeling.current={id:e.pointerId,x:e.clientX,y:e.clientY,p:0};
              e.currentTarget.setPointerCapture(e.pointerId);angle.stop();
            }} onPointerMove={e=>{
              const s=peeling.current;if(!s||s.id!==e.pointerId)return;
              s.p=Math.min(1,Math.max(0,(s.x-e.clientX+(e.clientY-s.y)*.45)/90));angle.set(s.p*165);
            }} onPointerUp={e=>{
              const s=peeling.current;if(s?.id!==e.pointerId)return;
              peeling.current=null;
              if(s.p>.32||Math.hypot(e.clientX-s.x,e.clientY-s.y)<7)setFlipped(true);
              else animate(angle,0,{duration:.26});
            }} onPointerCancel={()=>{peeling.current=null;animate(angle,0,{duration:.22});}}
              onClick={e=>{if(!e.detail)setFlipped(true);}}><Star size={8}/></button>
            <div className="polaroid-caption"><button onClick={flip} data-chime="bloom"><small>{C.meta.date}</small><strong>{photo.caption}</strong></button>
              <SignStamp id="moon" onOpen={onSign} discovered={discovered.includes("moon")}/></div>
          </motion.div>
          <motion.div className="polaroid-face back" style={{visibility:back}} aria-hidden={!flipped} inert={!flipped||undefined}>
            <button onClick={flip} className="photo-note" aria-label={`${C.memories.backHint}. ${photo.note}`} data-chime="bloom">
              <Ornament/><span className="eyebrow">{C.memories.noteLabel}</span><h3>{photo.caption}</h3><p>{photo.note}</p><span className="back-hint"><Rotate3D size={13}/>{C.memories.backHint}</span>
            </button>
            {song&&<button className="paired-song" onClick={()=>clip?playPhotoClip(index,{explicit:true}):playTrack(song.id)} aria-label={`${C.ui.play} ${song.title}`}><Music2 size={13}/>{C.memories.songLabel} {song.title}</button>}
          </motion.div>
        </motion.div>
      </motion.div>
    </div></div>
    <p className="gallery-hint">{C.flow.photograph}</p>
    <div className="gallery-controls">
      <button className="round-button" disabled={!previous} aria-label={`${C.ui.previous} ${C.memories.photoLabel}`} onClick={()=>move(-1)}><ArrowLeft size={18}/></button>
      <div className="gallery-count" aria-live="polite"><strong>{String(index+1).padStart(2,"0")}</strong><i/> {String(photos.length).padStart(2,"0")}</div>
      <button className="open-print" onClick={e=>{keepPrint();onViewPhoto(e.currentTarget);}}><Maximize2 size={14}/>{C.memories.fullPhoto}</button>
      <button className="round-button" disabled={!next} aria-label={`${C.ui.next} ${C.memories.photoLabel}`} onClick={()=>move(1)}><ArrowRight size={18}/></button>
    </div>
    <div className="photo-extras"><TactileSwitch checked={flipped} label={C.journeyBar.showNote} onChange={v=>{keepPrint();setFlipped(v);}}/>
      <RitualHint id="envelope-invitation">{C.theatre.envelopeHint}</RitualHint></div>
  </section>;
}
