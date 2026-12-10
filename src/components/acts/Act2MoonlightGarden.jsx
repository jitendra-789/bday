import { useEffect, useLayoutEffect, useState, useRef } from "react";
import { Heart, Moon, Flower2, RotateCcw, ArrowDown, ArrowUp } from "lucide-react";
import C from "../../data/keepsakeContent";
import { Star } from "../Ornaments";
import AnimatedBouquet from "../bouquet/AnimatedBouquet";
import { SignStamp } from "../SignLanguageModal";
import useObjectRitual from "../journey/useObjectRitual";
import { RitualHint } from "../journey/ObjectArt";
import { useNightCue, readingTime } from "../journey/NightScore";
import { burstAt } from "../../utils/soundAndParticles";

export default function Act2MoonlightGarden({onNavigate,onSign,discovered,active,obscured,memoryIndex,guided,visit,gardenStep,picking,onPickStep,arrangement,setArrangement}) {
  const [selected,setSelected]=useState(null),[replay,setReplay]=useState(0);
  const icons={heart:Heart,moon:Moon,flower:Flower2};
  const {pickingOrder:ids,picking:copy,flowers}=C.garden,total=ids.length;
  const [shown,setShown]=useState(()=>Math.round(picking.get()));
  useLayoutEffect(()=>{
    const read=p=>setShown(Math.max(0,Math.min(total,Math.round(p))));
    read(picking.get());return picking.on("change",read);
  },[picking,total]);
  const flower=flowers[ids[Math.min(shown,total-1)]],complete=gardenStep===total,showBunch=shown===total;
  const note=selected==="tag"?{name:C.garden.tagTitle,note:C.garden.tagNote}:C.garden.flowers[selected];
  const [assembled,setAssembled]=useState(false);
  const plot=useRef(null),brushing=useRef(null);
  useEffect(()=>{if(!complete)setSelected(null);},[complete]);
  useLayoutEffect(()=>{if(active)plot.current?.style.setProperty("--untying","0");},[active,arrangement,replay,selected]);
  useEffect(()=>{
    const el=plot.current;
    // Some engines decide touch-action at the outer SVG instead of its
    // individual shapes. Reserve only actual petals and the ribbon for
    // their pointer gestures; empty space in the artwork still scrolls.
    function hold(e){
      if(e.touches.length===1&&e.cancelable&&e.target.closest(".flower-hit,.ribbon-grip"))e.preventDefault();
    }
    el.addEventListener("touchstart",hold,{passive:false});
    return()=>el.removeEventListener("touchstart",hold);
  },[]);
  const ribbon=useObjectRitual({kind:"ribbon",enabled:active&&complete&&assembled,onComplete:node=>onNavigate(2,"unwrap",node.closest("svg")?.querySelector(".stowed-print")||node)});
  const current=flowers[ids[Math.min(gardenStep,total-1)]];
  useNightCue(guided&&!complete,`stem:${visit}:${gardenStep}`,readingTime(`${current.meaning} ${current.note}`),()=>onPickStep(gardenStep+1,true));
  useNightCue(guided&&complete&&assembled,`bouquet:${visit}:${selected}:${replay}`,note?readingTime(note.note):C.flow.pacing.beforeWish,
    ()=>onNavigate(2,"unwrap",plot.current?.querySelector(".stowed-print"),true),
    p=>plot.current?.style.setProperty("--untying",String(Math.max(0,(p-.83)/.17))));
  function brush(e){
    if(brushing.current?.id!==e.pointerId)return;
    const flower=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-bloom]");
    if(!flower||!plot.current.contains(flower)||brushing.current.stem===flower.dataset.stem)return;
    brushing.current.stem=flower.dataset.stem;
    setSelected(flower.dataset.bloom);burstAt(e.clientX,e.clientY,"bloom");
    const r=plot.current.getBoundingClientRect();plot.current.style.setProperty("--petal-wind",`${((e.clientX-r.x)/r.width-.5)*2.8}deg`);
  }
  function releaseBrush(){brushing.current=null;plot.current?.style.setProperty("--petal-wind","0deg");}
  return <section className={`inner-act garden-act flower-garden ${showBunch?"whole-bouquet":"picking-flowers"}`} data-garden-step={shown}>
    <header className="gather-ledger"><span><Star size={10}/>{C.garden.title}</span><small>{shown} / {total} {copy.gathered}</small></header>
    <div className="bouquet-stage" ref={plot} aria-busy={showBunch&&!assembled} onPointerDown={e=>{
      if(!active||!e.isPrimary||e.button!==0||!e.target.closest("[data-bloom]"))return;
      brushing.current={id:e.pointerId,stem:null};e.currentTarget.setPointerCapture(e.pointerId);brush(e);
    }} onPointerMove={brush} onPointerUp={releaseBrush} onPointerCancel={releaseBrush} onLostPointerCapture={releaseBrush}>
      <span className="bouquet-aura"/>
      <AnimatedBouquet arrangement={arrangement} selected={selected} onSelect={setSelected} unlocked={discovered.length===C.signs.items.length}
        ribbon={ribbon} picking={picking} complete={complete} active={active&&!obscured} replay={replay} assembled={assembled}
        artLabel={showBunch?C.garden.bouquetLabel:flower.kind} photo={C.memories.photos[memoryIndex]} onAssembly={setAssembled}/>
      <SignStamp id="love" onOpen={onSign} discovered={discovered.includes("love")} className="garden-sign"/>
      <div className="pollen" aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i} style={{left:`${7+i*10.5}%`,top:`${12+i*7}%`,animationDelay:`${-i*.7}s`}}/>)}</div>
    </div>
    <div className="specimen-panel">
      <div className="stem-marks" aria-hidden="true">{ids.map((id,i)=><i key={id} className={i<shown?"picked":i===shown?"next-stem":""}/>)}</div>
      <div className="flower-inscription" aria-live="polite" aria-atomic="true">
        {!showBunch?<div key={ids[shown]} className="specimen-words">
          <p className="herbarium-label">{flower.kind}</p><h2>{flower.name}</h2>
          <p className="flower-meaning"><span className="sr-only">{copy.meaning}: </span>{flower.meaning}</p>
          <p className="flower-for-you"><em>{copy.personal}</em>{flower.note}</p>
        </div>:<div className="specimen-words" key="wrapped">
          <p className="herbarium-label">{C.garden.tagDate}</p><h2>{assembled?copy.complete:copy.gathering}</h2>
          <p className="flower-meaning">{assembled?(note?.name||copy.dedication):copy.tying}</p>
          <p className="bouquet-message">{assembled?(note?.note||C.flow.brush):"\u00a0"}</p>
        </div>}
      </div>
      {!showBunch?<div className="gather-guide">
        <span><ArrowDown size={13}/><span className="wheel-copy">{copy.scroll}</span><span className="touch-copy">{copy.touch}</span></span>
        <button className="pick-stem" disabled={!active} aria-label={`${copy.pick}: ${flower.name}`}
          data-chime="bloom" onClick={e=>onPickStep(gardenStep+1,false,e.currentTarget)}>{copy.pick}<Flower2 size={14}/></button>
      </div>:null}
      {showBunch&&<div className="bouquet-switcher" aria-label={C.garden.arrangementLabel}>{C.garden.arrangements.map(a=>{
        const Icon=icons[a.symbol];return <button key={a.id} aria-pressed={arrangement===a.id} className={arrangement===a.id?"active":""} onClick={()=>{setArrangement(a.id);setSelected(null);}}><Icon size={12}/>{a.label}</button>;
      })}</div>}
      <div className="garden-foot">
        {showBunch?<><div className="rebind-tools"><button className="bloom-again" onClick={()=>{setReplay(r=>r+1);setSelected(null);}} data-chime="bloom"><RotateCcw size={13}/>{C.garden.replay}</button>
          <button className="bloom-again" onClick={()=>onPickStep(0)}><ArrowUp size={13}/>{copy.again}</button></div>
          <RitualHint id="ribbon-invitation">{C.theatre.ribbonHint}</RitualHint></>:
          shown>0&&<button className="bloom-again" onClick={()=>onPickStep(gardenStep-1)}><ArrowUp size={13}/>{copy.previous}</button>}
      </div>
    </div>
  </section>;
}
