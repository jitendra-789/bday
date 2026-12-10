import { useState } from "react";
import { motion } from "framer-motion";
import { Check, ChevronRight, Hand, Sparkles } from "lucide-react";
import C from "../data/keepsakeContent";
import Modal from "./Modal";
import { Star } from "./Ornaments";
import { chime } from "../utils/soundAndParticles";

// Separate contours, finger creases, palm lines and movement marks keep the
// little engravings legible both as stamps and as larger animated drawings.
const drawings={
  love:[
    "M64 146l-1-17c-3-10-12-23-15-35L36 58c-2-8 7-12 11-4l15 29-2-16c-1-9 10-12 13-3l6 15-2-16c-1-10 11-11 14-3l4 15 2-44c0-11 13-11 13 0l1 58 17-18c7-7 15 1 10 8l-24 36c-4 7-11 13-17 17l-1 13",
    "M61 82c0 9 10 12 14 5l3-9m1-1c-1 10 10 14 14 5l2-8",
    "M69 102c6-11 17-14 27-12m11-1c-12 7-19 20-16 33",
    "M67 137q15 5 29 0m-57-76 6-3m55-20h7",
    "M53 97l8-3m18-26 7-2",
  ],
  moon:[
    "M62 145l-1-20c-4-10-13-21-11-37 1-10 4-22 9-34 4-10 11-18 21-23l21-8c9-2 14 7 6 11l-20 11-11 16c7-5 13-3 16 2 6-3 12 0 13 6 10 0 13 6 10 14l-10 17 22-9c10-4 15 6 6 12l-27 18c-8 6-13 8-16 14l-1 11",
    "M69 78l11-16m1 24 11-22m2 28 11-22M65 102c8-10 18-10 27-7",
    "M99 104c-9 2-16 9-18 18m-17 16q13 4 25-1",
    "M120 58q17-14 17-33m-7 7 7-8 4 10",
  ],
  always:[
    "M61 147l2-20c-3-11-13-19-15-34L46 75c0-9 10-12 14-5l4 12-1-19c0-9 11-11 13-3l4 18-2-23c-1-10 11-11 13-2l4 21 4-46c1-11 14-10 13 0l-2 62 8-11c6-8 16-2 11 7l-15 29c-5 10-12 15-19 20l-1 13",
    "M60 83c2 8 10 9 15 3l5-7m1-1c1 9 10 10 14-1",
    "M66 104c7-9 15-12 26-10m12-7c-14 9-18 25-15 35",
    "M64 139q15 5 29 0",
    "M80 39c-16-4-16-13-1-18 13-4 34-3 46 3 12 6 5 14-7 16m2-6-4 7 9 2",
  ],
  birthday:[
    "M58 146l8-19c-3-11-9-15-11-25l-5-17c-2-9 8-13 12-6l8 13-10-36c-3-10 8-14 12-5l12 29-8-39c-2-10 10-13 13-3l10 39-3-34c-1-10 11-12 13-2l6 41 2-25c1-9 12-8 12 1l-1 40c0 17-12 27-24 34l-6 16",
    "M67 102c7-7 16-8 25-3m20-14c-11 9-16 23-14 33m-34 20q13 7 28 5",
    "m62 62 7-3m9-10 9-2m11 7 8-1m12 13 8 1",
    "M38 43c-6 23-1 42 9 53m-10-2 11 4 1-12",
    "M88 16q14 8 28-1",
  ],
};
export function HandDrawing({id,animated=false}) {
  return <svg viewBox="22 9 130 148" className={animated?"hand-drawing animated":"hand-drawing"} fill="none" stroke="currentColor" strokeWidth={animated?1.7:4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {(drawings[id]||drawings.love).map((d,i)=>animated?
      <motion.path key={d} d={d} initial={{pathLength:0,opacity:0}} animate={{pathLength:1,opacity:1}} transition={{pathLength:{duration:i===0?1.45:.7,delay:i*.17,ease:"easeInOut"},opacity:{duration:.2,delay:i*.17}}}/>:
      <path key={d} d={d}/>)}
  </svg>;
}
export function SignStamp({id,onOpen,discovered=false,className=""}) {
  return <button className={`sign-stamp ${className} ${discovered?"discovered":""}`} onClick={e=>onOpen(id,e.currentTarget)} aria-label={C.signs.hiddenLabel} data-chime="bloom">
    <HandDrawing id={id}/>{discovered&&<i/>}
  </button>;
}
export default function SignLanguageModal({id,discovered,onDiscover,onClose}) {
  const item=C.signs.items.find(s=>s.id===id);
  const [wrong,setWrong]=useState("");
  const found=discovered.includes(id);
  function reveal(){if(!found){onDiscover(id);chime("decode");}}
  return <Modal title={found?item.meaning:C.signs.heading} eyebrow={found?C.signs.discovered:C.signs.eyebrow} onClose={onClose} className="sign-modal">
    <div className="gesture-medallion"><span className="gesture-orbit"/><HandDrawing id={id} animated/><Star size={12}/></div>
    <p className="art-caption">{C.signs.artNote}</p>
    {found?<div className="sign-answer">
      <p>{item.description}</p>
      <span className="found-badge"><Check size={14}/>{discovered.length} / {C.signs.items.length} {C.ui.found}</span>
      {discovered.length===C.signs.items.length&&<div className="secret-reward"><Sparkles size={18}/><strong>{C.signs.complete}</strong><p>{C.signs.reward}</p></div>}
      <button className="gold-button" onClick={onClose}>{C.signs.backToNight}</button>
    </div>:<>
      <p className="guess-prompt">{C.signs.prompt}</p>
      <div className="guess-tiles">{item.choices.map(choice=><button key={choice} className={wrong===choice?"tried":""}
        onClick={()=>choice===item.meaning?reveal():setWrong(choice)}>{choice}</button>)}</div>
      {wrong&&<p className="inline-notice" role="status">{C.signs.retry}</p>}
      <button className="text-button" onClick={reveal}>{C.signs.reveal}<ChevronRight size={13}/></button>
    </>}
  </Modal>;
}
export function SignJournal({discovered,onOpen,onVisit,onClose}) {
  return <Modal title={C.signs.foundTitle} eyebrow={`${discovered.length} / ${C.signs.items.length} ${C.ui.found}`} onClose={onClose}>
    <p className="modal-description">{C.signs.journalIntro}</p>
    <div className="journal-list">{C.signs.items.map(s=>{
      const found=discovered.includes(s.id);
      return <button key={s.id} onClick={()=>found?onOpen(s.id):onVisit(s.act)}>
        {found?<HandDrawing id={s.id}/>:<Hand size={21} strokeWidth={1.3}/>}
        <span><small>{C.chapters[s.act].label}</small><strong>{found?s.meaning:s.hint}</strong></span><ChevronRight size={15}/>
      </button>;
    })}</div>
    {discovered.length===4&&<p className="secret-reward">{C.signs.reward}</p>}
  </Modal>;
}
