import { createContext, useContext, useEffect, useId, useRef } from "react";
import { motion, useIsPresent } from "framer-motion";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import C from "../data/keepsakeContent";

export const ModalNotice=createContext(null);

export default function Modal({title,eyebrow,children,onClose,className="",page=false,fixedHead=false,toolbar,onKeyDown}) {
  const id=useId(),ref=useRef(null),callback=useRef(onClose);
  const present=useIsPresent();
  const notice=useContext(ModalNotice);
  callback.current=onClose;
  useEffect(()=>{
    if(!present)return;
    const previous=document.activeElement;
    const box=ref.current;
    const focusables=()=>[...box.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),summary,video[controls],[tabindex="0"]')]
      .filter(el=>el.getClientRects().length&&!el.closest("[inert],[hidden]"));
    (box.querySelector("[data-initial-focus]")||box).focus({preventScroll:true});
    function key(e){
      if(e.key==="Escape"){e.preventDefault();callback.current();return;}
      if(e.key==="Tab"){
        const all=focusables(),first=all[0],last=all.at(-1);
        if(!all.length){e.preventDefault();return;}
        if(e.shiftKey&&(document.activeElement===first||document.activeElement===box)){
          e.preventDefault();last.focus();
        }else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
    }
    document.addEventListener("keydown",key);
    return()=>{document.removeEventListener("keydown",key);
      if(previous?.isConnected&&!previous.closest("[hidden],[inert]")&&(box.contains(document.activeElement)||document.activeElement===document.body))previous.focus({preventScroll:true});};
  },[present]);
  const heading=<>
    <button className="modal-close icon-button" aria-label={C.ui.close} onClick={onClose}><X size={18}/></button>
    {eyebrow&&<p className="eyebrow modal-eyebrow">{eyebrow}</p>}
    <h2 id={id}>{title}</h2>
  </>;
  const panel=<motion.div className={`modal-backdrop ${page?"page-backdrop":""} ${fixedHead?"compact-backdrop":""}`} inert={!present||undefined} aria-hidden={!present||undefined} style={{pointerEvents:present?"auto":"none"}}
    initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
    <motion.section role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} ref={ref} onKeyDown={present?onKeyDown:undefined}
      className={`velvet-modal ${className}`} initial={{y:22,opacity:0}} animate={{y:0,opacity:1}} transition={{duration:.28}}>
      {page?<header className="page-mast"><div>{eyebrow&&<p className="eyebrow">{eyebrow}</p>}<h2 id={id}>{title}</h2></div>
        {toolbar}<button className="page-close" onClick={onClose}><X size={16}/>{C.ui.close}</button></header>:
        fixedHead?<header className="modal-fixed-head">{heading}</header>:heading}
      {notice&&<div className="modal-notice">{notice}</div>}{children}
    </motion.section>
  </motion.div>;
  return page?createPortal(panel,document.body):panel;
}
