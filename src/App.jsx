import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import C from "./data/keepsakeContent";
import PhoneFrameShell from "./components/PhoneFrameShell";
import AudioPlayerPill, { PlaylistModal } from "./components/AudioPlayerPill";
import { JourneyBar, NightMap } from "./components/journey/NightMap";
import Starfield from "./components/Starfield";
import SignLanguageModal, { SignJournal } from "./components/SignLanguageModal";
import { InstallGuide, KeepsakeCard } from "./components/KeepsakeCard";
import Act1 from "./components/acts/Act1MidnightGate";
import Act2 from "./components/acts/Act2MoonlightGarden";
import Act3 from "./components/acts/Act3MemoriesPolaroids";
import Act4 from "./components/acts/Act4TypewriterLetter";
import Act5 from "./components/acts/Act5FullMoonFinale";
import KeepsakeTheatre from "./components/journey/KeepsakeTheatre";
import StarlightPrelude from "./components/journey/StarlightPrelude";
import { createNightScore, ScoreContext } from "./components/journey/NightScore";
import { mountParticleCanvas, onMeaningfulTap, readLocal, writeLocal, unlockAudio } from "./utils/soundAndParticles";
import { startMusicIfNew, scoreAct, scoreLetter, ensureFinaleMusic, playPhotoClip } from "./utils/moonlightPlayer";
import { createNightSurface } from "./utils/nightSurface";
import { FullLetter, FullPhoto } from "./components/reading/FullViews";
import { cardAct, gardenOffset, pageFor, placeAt, skyAct, stemCount } from "./components/journey/nightRoute";
import {readPlace,keepPlace,passageAt} from "./utils/journeyBookmark";
import {createBirthdayFilm} from "./utils/birthdayFilm";
import {cloudEnabled} from "./utils/filmCloud";
const Postcard=lazy(()=>import("./components/keepsakes/Postcard"));
const acts=[Act1,Act2,Act3,Act4,Act5];
const safeSigns=()=>{const saved=readLocal("nocturne:signs",[]);return Array.isArray(saved)?C.signs.items.filter(s=>saved.includes(s.id)).map(s=>s.id):[];};
export default function App() {
  const [act,setAct]=useState(0),[modal,setModal]=useState(null),[discovered,setDiscovered]=useState(safeSigns);
  const [phase,setPhase]=useState("prelude");
  const [flight,setFlight]=useState(null);
  const [turn,setTurn]=useState(null),[visited,setVisited]=useState(1),[letterTicket,setLetterTicket]=useState(0);
  const [glide,setGlide]=useState(null);
  const [gardenStep,setGardenStep]=useState(0);
  const [arrangement,setArrangement]=useState("queen"),[saved,setSaved]=useState(readPlace);
  const [film]=useState(createBirthdayFilm),filmView=useSyncExternalStore(film.subscribe,film.snapshot);
  const [memoryIndex,setMemoryIndex]=useState(0);
  const [toolsOpen,setToolsOpen]=useState(false);
  const [fullScreen,setFullScreen]=useState(()=>!!document.fullscreenElement);
  const installed=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  const [framed,setFramed]=useState(()=>readLocal("nocturne:phone-preview",false)===true);
  const bookmark=useRef(null),dialogTrigger=useRef(null),toolsButton=useRef(null);
  const [score]=useState(createNightScore),[linger,setLinger]=useState(false);
  const [surface]=useState(createNightSurface),[celebration,setCelebration]=useState("ready"),finale=useRef(null);
  const cardUnlocked=celebration==="finished",cardHandoff=useRef(false);
  const [visible,setVisible]=useState(()=>!document.hidden),[visit,setVisit]=useState(0);
  const fx=useRef(null),busy=useRef(false),moon=useRef(null),gateMoon=useRef(null),arrivalFocus=useRef(null);
  const place=useRef(null);
  place.current={act,step:gardenStep,photo:memoryIndex,arrangement,finaleComplete:cardUnlocked,phase,turn,glide,reader:modal?.type==="reader"};
  const storePlace=useCallback(()=>{
    const s=place.current;if(s.phase!=="story"||s.turn||s.glide)return;
    let mark=bookmark.current;
    if(s.act===3&&!s.reader&&!mark){const paper=document.querySelector(".letter-scroll");mark=passageAt(paper,paper?.querySelector(".letter-writing"));}
    keepPlace(s.act||s.finaleComplete?{act:s.act,step:s.step,photo:s.photo,arrangement:s.arrangement,finaleComplete:s.finaleComplete,mark}:null);
  },[]);
  useEffect(()=>{storePlace();},[phase,act,gardenStep,memoryIndex,arrangement,celebration,turn,glide,storePlace]);
  useEffect(()=>{
    const hide=()=>{if(document.hidden)storePlace();};
    window.addEventListener("pagehide",storePlace);document.addEventListener("visibilitychange",hide);
    return()=>{window.removeEventListener("pagehide",storePlace);document.removeEventListener("visibilitychange",hide);};
  },[storePlace]);
  useEffect(()=>film.connect(),[film]);
  useEffect(()=>{
    const sync=()=>setFullScreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange",sync);
    return()=>document.removeEventListener("fullscreenchange",sync);
  },[]);
  useEffect(()=>score.connect(),[score]);
  useEffect(()=>{score.pause(!!modal||!!turn||!!glide||phase==="opening"||(phase==="story"&&linger));},[score,modal,turn,glide,phase,linger]);
  useEffect(()=>{
    const change=()=>setVisible(!document.hidden);
    document.addEventListener("visibilitychange",change);return()=>document.removeEventListener("visibilitychange",change);
  },[]);
  useEffect(()=>mountParticleCanvas(fx.current),[]);
  useEffect(()=>{startMusicIfNew();},[]);
  useEffect(()=>{
    // The first physical gesture unlocks the iOS audio graph.
    const ready=()=>unlockAudio();
    addEventListener("pointerdown",ready,{once:true,passive:true});addEventListener("keydown",ready,{once:true});
    return()=>{removeEventListener("pointerdown",ready);removeEventListener("keydown",ready);};
  },[]);
  const finishEntry=useCallback(()=>{
    arrivalFocus.current={entry:true};setPhase("story");setFlight(null);
  },[]);
  // Focus only after React has committed the scene: a frame callback can
  // run while both the incoming object and its route control are still inert.
  useLayoutEffect(()=>{
    const arrival=arrivalFocus.current;
    if(phase!=="story"||turn||!arrival)return;
    arrivalFocus.current=null;
    const control=arrival.control;
    const target=arrival.entry?document.querySelector(".keepsake-stage"):
      control?.isConnected?(control.disabled?document.querySelector('.journey-stops [aria-current="step"]'):control):
      document.querySelector(`[data-room="${act}"]`);
    target?.focus({preventScroll:true});
  },[phase,turn,act]);
  useEffect(()=>{
    if(phase!=="opening")return;
    // Finish gracefully if Safari's chrome changes the viewport mid-flight.
    const mq=matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion=()=>{if(mq.matches)finishEntry();};
    addEventListener("resize",finishEntry);mq.addEventListener("change",onMotion);
    return()=>{removeEventListener("resize",finishEntry);mq.removeEventListener("change",onMotion);};
  },[phase,finishEntry]);
  function enter(withFilm=false){
    if(!withFilm)film.cancelPending();
    setSaved(null);setModal(null);keepPlace(null);
    startMusicIfNew();setLinger(false);
    const a=moon.current?.getBoundingClientRect(),b=gateMoon.current?.getBoundingClientRect();
    if(!a||!b||matchMedia("(prefers-reduced-motion: reduce)").matches){finishEntry();return;}
    if(!a.width||!b.width){finishEntry();return;}
    setFlight({size:b.width,from:{x:a.x,y:a.y,scale:a.width/b.width},to:{x:b.x,y:b.y,scale:1}});
    setPhase("opening");
  }
  function resumeNight(){
    if(!saved)return;
    film.cancelPending();
    bookmark.current=saved.mark;setAct(saved.act);setVisited(1|1<<saved.act);setGardenStep(saved.step);
    setArrangement(saved.arrangement);setMemoryIndex(saved.photo);setCelebration(saved.finaleComplete?"finished":"ready");
    setLinger(true);startMusicIfNew(saved.act,saved.photo);scoreAct(saved.act,saved.photo);setSaved(null);setPhase("story");
    if(saved.act===3)setModal({type:"reader"});else arrivalFocus.current=saved.card?{}:{entry:true};
  }
  function replayPrelude(){
    arrivalFocus.current=null;
    film.stop();setSaved(null);keepPlace(null);cardHandoff.current=false;setArrangement("queen");
    bookmark.current=null;dialogTrigger.current=null;setToolsOpen(false);
    setTurn(null);setGlide(null);busy.current=false;setAct(0);setGardenStep(0);setVisit(n=>n+1);setVisited(1);setMemoryIndex(0);setLetterTicket(0);
    scoreAct(0);setCelebration("ready");setLinger(false);setModal(null);setPhase("prelude");
  }
  function navigate(next,kind="atlas",object=null,natural=false,control=null,step=gardenStep){
    if(busy.current||glide||phase!=="story"||!Number.isInteger(next)||next<0||next>=C.chapters.length||(next===cardAct&&!cardUnlocked))return;
    setModal(null);
    if(kind==="atlas")score.breathe(C.flow.pacing.beforeWish);
    if(next===act&&(next!==1||step===gardenStep))return;
    busy.current=true;
    const stage=document.querySelector(".keepsake-stage"),b=stage.getBoundingClientRect(),r=object?.getBoundingClientRect();
    const origin=r?{x:(r.x+r.width/2-b.x)*stage.clientWidth/b.width,y:(r.y+r.height/2-b.y)*stage.clientHeight/b.height,
      w:r.width*stage.clientWidth/b.width,h:r.height*stage.clientHeight/b.height}:null;
    setVisited(v=>v|1<<next);
    if(kind==="fold")setLetterTicket(n=>n+1);
    setTurn({from:act,to:next,kind,origin,natural,control,page:pageFor(next,step)});
    if(!natural)stage.focus({preventScroll:true});
    // Claim the music change during the object gesture; both audio decks
    // stay in the unlocked graph while the artifact moves.
    if(kind!=="atlas")startMusicIfNew();
    scoreAct(next,memoryIndex);
  }
  function arrive(completed){
    arrivalFocus.current=completed.natural?null:completed;
    if(completed.to===1)setGardenStep(gardenOffset(completed.page));
    setAct(completed.to);setVisit(n=>n+1);setTurn(null);busy.current=false;
    if(completed.kind==="encore")finale.current?.celebrate();
  }
  function openDialog(dialog,trigger){
    if(!busy.current&&!glide&&phase==="story"){
      dialogTrigger.current=trigger||null;setModal(dialog);
    }
  }
  function openFullView(trigger){
    const root=document.documentElement;
    if(document.fullscreenElement){void document.exitFullscreen().catch(()=>{});return;}
    if(document.fullscreenEnabled&&root.requestFullscreen){
      void root.requestFullscreen().catch(()=>openDialog({type:"install",forView:true},trigger));
    }else openDialog({type:"install",forView:true},trigger);
  }
  useLayoutEffect(()=>{
    if(!modal&&dialogTrigger.current){
      const el=dialogTrigger.current;dialogTrigger.current=null;
      if(el.isConnected&&!el.closest("[hidden],[inert]"))el.focus({preventScroll:true});
    }
  },[modal]);
  function toggleTools(value){setToolsOpen(value);score.breathe();}
  function toggleFrame(value){setFramed(value);writeLocal("nocturne:phone-preview",value);}
  function holdLastPhoto(){setLinger(true);}
  function selectGalleryPhoto(index){setMemoryIndex(index);scoreAct(2,index);}
  function viewPhoto(trigger){
    if(act!==2||busy.current||glide||phase!=="story")return;
    void playPhotoClip(memoryIndex);
    openDialog({type:"photo"},trigger);
  }
  function land(page){
    setGlide(null);score.breathe();
    const next=placeAt(page);
    if(next===1&&!busy.current)setGardenStep(gardenOffset(page));
    if(busy.current||next===act||(next===cardAct&&!cardUnlocked))return;
    setVisited(v=>v|1<<next);
    if(act===3&&next===4)setLetterTicket(n=>n+1);
    setAct(next);setVisit(n=>n+1);scoreAct(next,memoryIndex);
  }
  function discover(id){setDiscovered(old=>{const found=[...new Set([...old,id])];writeLocal("nocturne:signs",found);return found;});}
  function travel(next,control=null){
    if(next!==act+1||(act===1&&gardenStep<stemCount)){navigate(next,"atlas",null,false,control);return;}
    const room=document.querySelector(`[data-room="${act}"]`);
    const kinds=["seed","unwrap","unseal","fold"],anchors=[".sleeping-seed",".stowed-print",".tucked-letter",".gilded-corner"];
    navigate(next,kinds[act]||"atlas",room?.querySelector(anchors[act]),false,control);
  }
  const sign=(id,el)=>openDialog({type:"sign",id},el),close=()=>{
    if(modal?.type==="reader"&&!dialogTrigger.current)dialogTrigger.current=document.querySelector(".open-folio");
    setModal(null);
  };
  const hasFilm=!!filmView.blob||filmView.cloud;
  async function recordPrelude(){
    startMusicIfNew();
    const ok=await film.start({upload:cloudEnabled});
    enter(ok);
  }
  function celebrationChanged(state){
    cardHandoff.current=state==="finished";
    if(state==="showing"){ensureFinaleMusic();setToolsOpen(false);}
    setCelebration(state);
  }
  useEffect(()=>{
    if(!cardHandoff.current||!cardUnlocked||turn||glide)return;
    if(act!==skyAct){cardHandoff.current=false;return;}
    if(!modal&&visible){
      cardHandoff.current=false;navigate(cardAct,"coda");
    }
  },[cardUnlocked,act,turn,glide,modal,visible]);
  useLayoutEffect(()=>{
    if(phase==="story"&&act===cardAct&&!turn&&!glide)film.finish();
  },[phase,act,turn,glide,film]);
  const modalOpen=!!modal,ready=phase==="story",immersive=celebration==="showing"&&act===skyAct;
  return <ScoreContext.Provider value={score}><MotionConfig reducedMotion="user"><div onClickCapture={onMeaningfulTap}>
    <PhoneFrameShell act={act} visited={visited} modalOpen={modalOpen} framed={framed&&!fullScreen&&!immersive}
      phase={phase} installed={installed} prelude={!ready&&<StarlightPrelude moonRef={moon} leaving={phase==="opening"} blocked={modalOpen} onEnter={enter}
        saved={saved} onResume={resumeNight} hasFilm={hasFilm} filmView={filmView} onRecord={recordPrelude}/>}>
      <div className="scene-landscape" aria-hidden="true"/><div className={`scene-tint flowing-tint light-${turn?.to??glide?.near??act}`} aria-hidden="true"><i className="garden-veil"/><i className="memory-veil"/><i className="letter-veil"/><i className="moon-veil"/></div>
      {phase!=="prelude"&&<Starfield surface={surface} paused={modalOpen}/>}
      <div className={`phone-content ${toolsOpen?"tools-visible":"content-first"}${immersive?" immersive-sky":""}`} inert={modalOpen||!ready||undefined} aria-hidden={modalOpen||!ready||undefined}
        onKeyDown={e=>{if(e.key==="Escape"&&toolsOpen){e.preventDefault();toggleTools(false);toolsButton.current?.focus({preventScroll:true});}}}>
        <div className="music-rail">
          <AudioPlayerPill onOpen={el=>openDialog({type:"music"},el)} locked={!!turn||!!glide}/>
        </div>
        <KeepsakeTheatre act={act} turn={turn} visited={visited} onArrive={arrive} moonRef={gateMoon} surface={surface}
          enabled={ready&&!modalOpen} glide={glide} gardenStep={gardenStep} onPreview={setGlide} onLand={land} cardUnlocked={cardUnlocked}
          renderRoom={(i,atRest,picking)=>{
            const Act=acts[i];
            if(i===cardAct)return <KeepsakeCard onBack={()=>navigate(skyAct)} onSave={el=>openDialog({type:"install"},el)}
              onExport={el=>openDialog({type:"postcard"},el)}/>;
            return <Act onNavigate={navigate} onSign={sign} discovered={discovered} active={ready&&atRest&&!modalOpen}
                guided={ready&&atRest&&!modalOpen&&!linger&&visible} visit={visit}
                entry={turn?.to===i?turn.kind:null} letterTicket={letterTicket}
                memoryIndex={memoryIndex} setMemoryIndex={selectGalleryPhoto} onBrowseEnd={holdLastPhoto}
                  surface={surface} finaleRef={finale} onCelebration={celebrationChanged} celebration={celebration}
                  onCard={()=>navigate(cardAct,"coda")}
                  arrangement={arrangement} setArrangement={setArrangement}
                 gardenStep={gardenStep} picking={picking} onPickStep={(n,natural=false,control=null)=>{
                   if(Number.isInteger(n)&&n>=0&&n<=stemCount)navigate(1,"pick",null,natural,control,n);
                 }}
                obscured={modalOpen||!ready||!atRest||!visible}
                   onRead={el=>openDialog({type:"reader"},el)} onLetterScore={scoreLetter} onViewPhoto={viewPhoto}/>;
          }}/>
        <JourneyBar act={act} turn={turn} glide={glide} linger={linger} onLinger={setLinger} onVisit={travel} cardUnlocked={cardUnlocked}
          fullScreen={fullScreen} onFullView={installed?null:openFullView}
          expanded={toolsOpen} onExpand={toggleTools} buttonRef={toolsButton} framed={framed} onFrame={toggleFrame}
          onCelebrate={()=>act===cardAct?navigate(skyAct,"encore"):finale.current?.celebrate()} onMap={el=>openDialog({type:"map"},el)}/>
      </div>
       <AnimatePresence>
        {modal?.type==="map"&&<NightMap key="map" act={act} discovered={discovered} onVisit={navigate} onPrelude={replayPrelude} cardUnlocked={cardUnlocked}
          onJournal={()=>setModal({type:"journal"})} onClose={close}/>}
        {modal?.type==="music"&&<PlaylistModal key="music" onClose={close}/>}
        {modal?.type==="sign"&&<SignLanguageModal key={modal.id} id={modal.id} discovered={discovered} onDiscover={discover} onClose={close}/>}
        {modal?.type==="journal"&&<SignJournal key="journal" discovered={discovered} onOpen={sign} onVisit={navigate} onClose={close}/>}
        {modal?.type==="install"&&<InstallGuide key="install" forView={modal.forView} onClose={close}/>}
        {modal?.type==="reader"&&<FullLetter key="reader" bookmark={bookmark} onBookmark={storePlace} onComplete={()=>scoreLetter(true)} onClose={close}/>}
        {modal?.type==="photo"&&<FullPhoto key="photo" index={memoryIndex} onIndex={selectGalleryPhoto} onClose={close} onBrowseEnd={holdLastPhoto}/>}
        {modal?.type==="postcard"&&<Suspense key="postcard" fallback={null}><Postcard arrangement={arrangement} unlocked={discovered.length===C.signs.items.length} onClose={close}/></Suspense>}
       </AnimatePresence>
    </PhoneFrameShell>
    {flight&&<motion.img className="moon-crossing" src={C.birthMoon.image} alt="" style={{width:flight.size,height:flight.size}} initial={flight.from} animate={flight.to}
      transition={{duration:1.18,ease:[.45,0,.18,1]}} onAnimationComplete={finishEntry}/>}
    <canvas ref={fx} className="interaction-particles" aria-hidden="true"/>
  </div></MotionConfig></ScoreContext.Provider>;
}
