import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Image as Picture } from "lucide-react";
import C from "../../data/keepsakeContent";
import Modal from "../Modal";
import TactileSwitch from "../TactileSwitch";
import { Ornament } from "../Ornaments";
import { readLocal, writeLocal } from "../../utils/soundAndParticles";
import LetterText from "./LetterText";
import {passageAt} from "../../utils/journeyBookmark";

// Bookmark a passage, rather than a percentage of an entire long letter.
// Reopening in another font size or orientation keeps the same words near the top.
export function FullLetter({bookmark,onClose,onBookmark,onComplete}){
  const scroll=useRef(null),timer=useRef(0);
  const [large,setLarge]=useState(()=>readLocal("nocturne:large-letter",false)===true);
  function remember(){clearTimeout(timer.current);if(scroll.current){bookmark.current=passageAt(scroll.current);onBookmark?.();}}
  useEffect(()=>{
    const flush=()=>{if(document.hidden)remember();};
    window.addEventListener("pagehide",remember);document.addEventListener("visibilitychange",flush);
    return()=>{clearTimeout(timer.current);window.removeEventListener("pagehide",remember);document.removeEventListener("visibilitychange",flush);};
  },[bookmark,onBookmark]);
  function resize(value){remember();setLarge(value);writeLocal("nocturne:large-letter",value);}
  useLayoutEffect(()=>{
    const el=scroll.current,mark=bookmark.current,p=mark&&el.querySelector(`[data-passage="${mark.index}"]`);
    if(!p){el.scrollTop=0;return;}
    const restore=()=>{el.scrollTop=p.offsetTop+p.offsetHeight*mark.fraction;};
    restore();
    // A web font can finish laying out just after the page is attached.
    // Correct that initial position only while the reader hasn't moved.
    let savedTop=el.scrollTop,live=true;
    const settle=()=>{if(live&&Math.abs(el.scrollTop-savedTop)<2){restore();savedTop=el.scrollTop;}};
    const frame=requestAnimationFrame(settle);
    document.fonts?.ready.then(settle);
    return()=>{live=false;cancelAnimationFrame(frame);};
  },[large,bookmark]);
  return <Modal page title={C.chapters[3].label} eyebrow={C.letter.readingView} className="letter-reader"
    onClose={()=>{remember();onClose();}} toolbar={<TactileSwitch checked={large} label={C.letter.textSize} onChange={resize}/>}>
    <div ref={scroll} className={`folio-scroll ${large?"larger-ink":""}`} role="region" aria-label={C.letter.title} tabIndex={0} data-initial-focus
      onScroll={e=>{
        const el=e.currentTarget;
        if(el.scrollHeight-el.clientHeight-el.scrollTop<=8)onComplete();
        clearTimeout(timer.current);timer.current=setTimeout(remember,180);
      }}>
      <article className="folio-paper">
        <p className="folio-dateline">{C.meta.date}</p><p className="folio-heading">{C.letter.paperHeading}</p>
        <div className="folio-ink"><LetterText/></div><Ornament/>
      </article>
    </div>
  </Modal>;
}

export function FullPhoto({index,onIndex,onClose,onBrowseEnd}){
  const photos=C.memories.photos,photo=photos[index],total=photos.length;
  const [failed,setFailed]=useState(null);
  function move(by){
    const target=index+by;
    if(target<0||target>=total)return;
    if(target===total-1)onBrowseEnd();
    onIndex(target);
  }
  return <Modal page title={C.memories.fullPhoto} eyebrow={`${C.memories.photoLabel} · ${index+1} / ${total}`} className="photo-reader" onClose={onClose}
    onKeyDown={e=>{if(!e.altKey&&!e.metaKey&&!e.ctrlKey&&(e.key==="ArrowRight"||e.key==="ArrowLeft")){e.preventDefault();move(e.key==="ArrowRight"?1:-1);}}}>
    <figure className="lightbox-print">
      <div className="lightbox-mat">{failed===photo.src?<span className="photo-fallback"><Picture/>{C.memories.unavailable}</span>:
        <img key={photo.src} src={photo.src} alt={photo.alt} onError={()=>setFailed(photo.src)} draggable={false}/>}</div>
      <figcaption><button className="round-button" disabled={index===0} aria-label={`${C.ui.previous} ${C.memories.photoLabel}`} onClick={()=>move(-1)}><ArrowLeft size={18}/></button>
        <span aria-live="polite">{photo.caption}</span>
        <button className="round-button" disabled={index===total-1} aria-label={`${C.ui.next} ${C.memories.photoLabel}`} onClick={()=>move(1)}><ArrowRight size={18}/></button>
      </figcaption>
    </figure>
  </Modal>;
}
