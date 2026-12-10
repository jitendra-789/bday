import { createContext, useContext, useEffect, useRef } from "react";
import C from "../../data/keepsakeContent";

export const ScoreContext=createContext(null);
export const readingTime=text=>Math.max(3800,(text.trim().split(/\s+/).length*60000/C.flow.pacing.readingWpm)+C.flow.pacing.afterWords);

/** A single, pausable conductor for the entire night. Time spent touching,
 * reading a discovery, or in another tab never consumes a cue's duration. */
export function createNightScore(){
  const subscribers=new Set(),pointers=new Set();
  let paused=false,attached=false,timer=0,last=0,quietUntil=0;
  function stop(){clearTimeout(timer);timer=0;last=0;}
  function schedule(){
    if(timer||!attached||paused||document.hidden||pointers.size||!subscribers.size)return;
    const now=performance.now();
    if(!last)last=now;
    timer=setTimeout(tick,Math.max(48,quietUntil-now));
  }
  function tick(){
    timer=0;
    const now=performance.now(),delta=Math.max(0,Math.min(140,now-Math.max(last,quietUntil)));
    last=now;
    if(!paused&&!document.hidden&&!pointers.size&&now>=quietUntil)
      [...subscribers].forEach(fn=>fn(delta));
    schedule();
  }
  function breathe(ms=C.flow.pacing.touchRest){
    quietUntil=Math.max(quietUntil,performance.now()+ms);stop();schedule();
  }
  function down(e){pointers.add(e.pointerId);stop();}
  function up(e){pointers.delete(e.pointerId);breathe();}
  function wheel(){breathe();}
  function key(e){if(!e.repeat)breathe();}
  function visibility(){pointers.clear();stop();schedule();}
  return {
    breathe,
    pause(value){if(paused===value)return;paused=value;stop();schedule();},
    subscribe(fn){
      subscribers.add(fn);schedule();
      return()=>{subscribers.delete(fn);if(!subscribers.size)stop();};
    },
    connect(){
      attached=true;
      const events=[[window,"pointerdown",down],[window,"pointerup",up],[window,"pointercancel",up],
        [window,"wheel",wheel],[window,"keydown",key],[document,"visibilitychange",visibility],[window,"blur",visibility]];
      events.forEach(([el,name,fn])=>el.addEventListener(name,fn,{capture:true,passive:true}));
      schedule();
      return()=>{attached=false;stop();pointers.clear();events.forEach(([el,name,fn])=>el.removeEventListener(name,fn,true));};
    },
  };
}

export function useNightCue(enabled,key,duration,onCue,onProgress){
  const clock=useContext(ScoreContext);
  const beat=useRef({key:null,elapsed:0,fired:false}),callbacks=useRef(null);
  callbacks.current={onCue,onProgress};
  useEffect(()=>{
    if(beat.current.key!==key)beat.current={key,elapsed:0,fired:false};
    if(!clock||!enabled||beat.current.fired)return;
    let remove;
    remove=clock.subscribe(dt=>{
      const b=beat.current;
      b.elapsed+=dt;
      const progress=Math.min(1,b.elapsed/Math.max(1,duration));
      callbacks.current.onProgress?.(progress);
      if(progress>=1&&!b.fired){b.fired=true;remove();callbacks.current.onCue();}
    });
    return remove;
  },[clock,enabled,key,duration]);
}
