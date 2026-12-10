import { useSyncExternalStore } from "react";
import { MoonStar, Flower2, Images, Mail, Eclipse, Gift, Compass, Hand, RotateCcw, ChevronDown, ChevronUp, SlidersHorizontal, Sparkles, Maximize, Minimize } from "lucide-react";
import C from "../../data/keepsakeContent";
import { Star } from "../Ornaments";
import Modal from "../Modal";
import TactileSwitch from "../TactileSwitch";
import { getTouchFeedback, subscribeTouchFeedback, setTouchFeedback, feedbackSupport } from "../../utils/haptics";
import { cardAct, chapterCount, skyAct } from "./nightRoute";
const icons=[MoonStar,Flower2,Images,Mail,Eclipse,Gift];

function FeedbackSwitch(){
  const feedback=useSyncExternalStore(subscribeTouchFeedback,getTouchFeedback);
  return <TactileSwitch checked={feedback} onChange={setTouchFeedback} label={C.feedback.label} feedbackSetting/>;
}
export function JourneyBar({act,turn,glide,onMap,linger,onLinger,onVisit,onCelebrate,cardUnlocked,expanded,onExpand,buttonRef,framed,onFrame,fullScreen,onFullView}){
  const destination=turn?.to??glide?.near??act,total=C.chapters.length,count=chapterCount(cardUnlocked),busy=!!turn||!!glide;
  const Indicator=expanded?ChevronDown:ChevronUp;
  return <nav className="journey-bar" aria-label={C.journeyBar.label} data-expanded={expanded} style={{"--stop-count":count,"--stop-span":`${100/total}%`}}>
    <div className="journey-position">
      <span className="position-count">{destination+1} / {total}</span>
      <span aria-live="polite">{C.chapters[destination].label}</span>
      <div className="route-actions">
        {cardUnlocked&&(destination===cardAct||destination===skyAct)&&<button className="journey-encore" data-silent="" disabled={busy} onClick={onCelebrate}>
          <Sparkles size={13}/>{C.journeyBar.encore}</button>}
        <button ref={buttonRef} className="unfold-controls" aria-expanded={expanded} aria-controls="journey-tools" disabled={busy} title={expanded?C.journeyBar.hideControls:C.journeyBar.controls}
          onClick={()=>onExpand(!expanded)}><SlidersHorizontal size={14}/>{C.journeyBar.controls}<Indicator size={13}/></button>
      </div>
    </div>
    <div className="journey-measure" role="progressbar" aria-label={C.journeyBar.progress} aria-valuemin={0} aria-valuemax={total}
        aria-valuenow={destination+1} aria-valuetext={`${C.chapters[destination].label}, ${destination+1} ${C.ui.of} ${total}`}>
      <i style={{transform:`scaleX(${(destination+1)/total})`}}/>
    </div>
    <div id="journey-tools" hidden={!expanded}>
    <div className="journey-stops">
      {C.chapters.slice(0,count).map((c,i)=><button key={c.id} className={i<destination?"passed":i===destination?"here":""}
        disabled={busy} data-chime="travel" aria-current={i===destination?"step":undefined} aria-label={`${C.journeyBar.jump}: ${c.label}`} onClick={e=>onVisit(i,e.currentTarget)}>
        <span>{c.short}</span>
      </button>)}
    </div>
    <div className="journey-transport">
      <TactileSwitch checked={!linger} label={C.journeyBar.auto} onChange={v=>onLinger(!v)}/>
      <span className="frame-preference"><TactileSwitch checked={framed} label={C.journeyBar.phonePreview} onChange={onFrame}/></span>
      <button className="journey-map" onClick={e=>onMap(e.currentTarget)} disabled={busy} aria-label={C.theatre.map} title={C.theatre.map}><Compass size={16}/><span>{C.journeyBar.map}</span></button>
    </div>
    <div className="journey-preferences"><FeedbackSwitch/>
      {onFullView&&<button className="text-button full-view-button" disabled={busy} onClick={e=>onFullView(e.currentTarget)}>
        {fullScreen?<Minimize size={14}/>:<Maximize size={14}/>}
        {fullScreen?C.journeyBar.exitFullscreen:C.journeyBar.fullscreen}
      </button>}
    </div>
    </div>
  </nav>;
}
export function NightMap({act,discovered,onVisit,onPrelude,onJournal,onClose,cardUnlocked}) {
  return <Modal title={C.theatre.mapTitle} eyebrow={C.theatre.map} onClose={onClose} className="night-map">
    <p className="modal-description">{C.theatre.mapIntro}</p>
    <nav className="atlas-path" aria-label={C.ui.navLabel}>{C.chapters.slice(0,chapterCount(cardUnlocked)).map((c,i)=>{
      const Icon=icons[i];
      return <button key={c.id} aria-label={c.label} aria-current={i===act?"page":undefined} onClick={()=>onVisit(i)}>
        <span className="atlas-point"><Icon size={19} strokeWidth={1.3}/></span>
        <span className="chapter-copy"><strong>{c.label}</strong></span>
        {i===act&&<Star size={9}/>}
      </button>;
    })}</nav>
    <div className="atlas-tools">
      <button onClick={onJournal}><Hand size={14}/>{discovered.length} / {C.signs.items.length} {C.ui.found}</button>
      <button onClick={onPrelude}><RotateCcw size={13}/>{C.prologue.replay}</button>
    </div>
    <div className="sensory-preference"><FeedbackSwitch/>
      <p>{C.feedback[feedbackSupport()]}</p></div>
  </Modal>;
}
