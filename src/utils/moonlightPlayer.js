import { useEffect, useSyncExternalStore } from "react";
import C from "../data/keepsakeContent";
import { photoSoundtracks, playlistTracks } from "../data/photoSoundtracks";
import { unlockAudio, getMuted, subscribeMute } from "./soundAndParticles";
import { connectSystemMedia } from "./systemMedia";
import { skyAct,cardAct } from "../components/journey/nightRoute";

const tracks=C.audio.tracks,first=tracks.find(t=>t.id===C.audio.initialTrack)||tracks[0];
const storyQueue=tracks.filter(t=>t.id!==C.audio.finaleTrack);
let letterComplete=false;
const finaleScene=act=>act===skyAct||act===cardAct||(act===3&&letterComplete);
const cue=(act,index)=>((act===2&&photoSoundtracks[index])||
  tracks.find(t=>t.id===(finaleScene(act)?C.audio.finaleTrack:act===3?C.audio.letterTrack:first?.id))||first);
const nativeDeck=/Apple/i.test(navigator.vendor)||/iPhone|iPad|iPod/i.test(navigator.userAgent);
let state={track:first,playing:false,pending:false,error:null,followStory:true,photoEnded:false};
let slots=[],current=0,generation=0,fadeTimer,loadTimer,systemMedia,unsubscribeMute,wantsPlayback=false,scene=0,photoIndex=0;
let retryBlocked=false,finaleEnded=false;
const canContinue=()=>wantsPlayback||state.photoEnded;
const listeners=new Set(),clockListeners=new Set();
const empty={at:0,duration:0};
let position=empty;
const selected=()=>slots[current];
const followingFinale=()=>state.followStory&&state.track?.id===C.audio.finaleTrack&&finaleScene(scene);
function syncFinaleLoop(){
  // The clip is shorter than the celebration. Repeat it until the card,
  // then let the last pass finish without moving on to another song.
  for(const slot of slots)slot.element.loop=slot===selected()&&followingFinale()&&scene!==cardAct;
}
const subscribe=fn=>{listeners.add(fn);return()=>listeners.delete(fn);};
const subscribeClock=fn=>{clockListeners.add(fn);return()=>clockListeners.delete(fn);};
export const usePlayer=()=>useSyncExternalStore(subscribe,()=>state);
export function useTrackPosition(){
  const snapshot=useSyncExternalStore(subscribeClock,()=>position);
  useEffect(()=>syncPosition(true),[]);
  return snapshot;
}
function syncPosition(force=false){
  systemMedia?.position(force);
  if(!force&&!clockListeners.size)return;
  const el=selected()?.element;
  const d=el?.duration,duration=Number.isFinite(d)&&d>0?d:0;
  const at=duration?Math.min(duration,Math.max(0,el.currentTime||0)):0;
  if(at!==position.at||duration!==position.duration){position={at,duration};clockListeners.forEach(fn=>fn());}
}
function notify(patch){
  if(Object.keys(patch).every(k=>state[k]===patch[k]))return;
  state={...state,...patch};syncFinaleLoop();systemMedia?.update();listeners.forEach(fn=>fn());
}
function ramp(slot,to,seconds=0){
  if(!slot.gain)return;
  const g=slot.gain.gain,t=slot.context.currentTime,old=slot.level;
  const k=old.end===old.start?1:Math.max(0,Math.min(1,(t-old.start)/(old.end-old.start)));
  g.cancelScheduledValues(t);
  g.setValueAtTime(seconds?old.from+(old.to-old.from)*k:to,t);
  if(seconds)g.linearRampToValueAtTime(to,t+seconds);
  slot.level={from:seconds?old.from+(old.to-old.from)*k:to,to,start:t,end:t+seconds};
}
function halt(slot){
  slot.started=false;ramp(slot,0);
  if(!slot.element.paused)slot.element.pause();
}
function cancelTimers(){clearTimeout(fadeTimer);clearTimeout(loadTimer);}
function fail(error){
  retryBlocked=error==="blocked";
  wantsPlayback=false;generation++;cancelTimers();slots.forEach(halt);
  notify({playing:false,pending:false,photoEnded:false,error});syncPosition(true);
}
function finishPhoto(){
  wantsPlayback=false;cancelTimers();slots.forEach(halt);
  notify({playing:false,pending:false,photoEnded:true});syncPosition(true);
}
function finishFinale(){
  finaleEnded=true;pausePlayback();
}
function waitForAudio(){
  clearTimeout(loadTimer);
  const token=generation;
  loadTimer=setTimeout(()=>{if(token===generation&&wantsPlayback)fail("unavailable");},12000);
}
function began(slot,token){
  if(token!==generation||slot!==selected()||!wantsPlayback||slot.element.paused||slot.element.ended)return;
  clearTimeout(loadTimer);
  if(!slot.started){
    slot.started=true;
    const others=slots.filter(s=>s!==slot&&!s.element.paused);
    const fade=slot.fade;
    ramp(slot,.68,others.length?fade:.16);
    for(const other of others)ramp(other,0,fade);
    clearTimeout(fadeTimer);
    if(others.length)fadeTimer=setTimeout(()=>{
      if(token===generation){others.forEach(halt);syncPosition(true);}
    },fade*1000+70);
  }
  notify({playing:true,pending:false,error:null});syncPosition(true);
}
function setup(){
  // WebKit grants autoplay per audio element. Reuse the same native deck
  // for scene cues and natural endings instead of trying a fresh element
  // outside the original tap. Keep the two-deck mix on other engines.
  const graph=nativeDeck?null:unlockAudio();
  if(slots.length)return;
  slots=Array.from({length:graph?2:1},()=>{
    const element=new Audio();
    element.preload="auto";element.playsInline=true;
    let gain=null;
    if(graph){
      try{gain=graph.context.createGain();gain.gain.value=0;graph.context.createMediaElementSource(element).connect(gain).connect(graph.master);}
      catch{gain=null;}
    }
    if(!gain)element.muted=getMuted();
    const slot={element,gain,context:graph?.context,id:null,src:"",started:false,token:0,level:{from:0,to:0,start:0,end:0}};
    const active=()=>selected()===slot&&slot.token===generation;
    const loaded=()=>active()&&element.currentSrc===slot.src;
    const photoPlaying=()=>state.track?.photoClip&&scene===2&&state.followStory;
    element.onplaying=()=>{if(loaded())began(slot,slot.token);};
    element.onwaiting=()=>{
      if(loaded()&&wantsPlayback&&!element.paused){if(!state.pending)waitForAudio();notify({playing:false,pending:true});}
    };
    element.onended=()=>{
      if(!loaded()||!wantsPlayback||!element.ended)return;
      slot.started=false;
      if(photoPlaying())finishPhoto();
      else if(followingFinale())finishFinale();
      else if((state.followStory?storyQueue:playlistTracks).length<2){notify({playing:false});seekTrack(0);void request(state.track,true);}
      else advance(1,false);
    };
    element.onpause=()=>{
      if(loaded()&&slot.started&&element.paused&&wantsPlayback){
        // WebKit can report a pause at the end of an MP3 before `ended`.
        if(photoPlaying()&&(element.ended||element.duration-element.currentTime<=.05))finishPhoto();
        else if(followingFinale()&&!element.loop&&(element.ended||element.duration-element.currentTime<=.05))finishFinale();
        else if(!element.ended)pausePlayback();
        else syncPosition(true);
      }
      else syncPosition(true);
    };
    element.ontimeupdate=()=>{if(loaded())syncPosition();};
    element.onloadedmetadata=element.ondurationchange=element.onseeked=element.onratechange=()=>{if(loaded())syncPosition(true);};
    element.onerror=()=>{if(active()&&element.error)fail("unavailable");};
    return slot;
  });
  unsubscribeMute=subscribeMute(()=>slots.forEach(s=>{if(!s.gain)s.element.muted=getMuted();}));
  systemMedia=connectSystemMedia({getTrack:()=>state.track,getElement:()=>selected()?.element,
    play:resumePlayback,pause:pausePlayback,skip:skipTrack,playing:()=>state.playing,seek:seekTrack});
}
async function request(track,play,{manual=false,follow=manual?false:state.followStory}={}){
  if(!track)return;
  setup();
  if(play&&track.id===state.track?.id&&wantsPlayback&&!state.error&&(state.playing||state.pending)){
    notify({followStory:follow});return;
  }
  const token=++generation;cancelTimers();wantsPlayback=play;
  if(play)retryBlocked=false;
  finaleEnded=false;
  const old=selected(),changing=old.id!==track.id;
  if(changing&&slots.length>1&&(old.started||old.element.paused))current=(current+1)%slots.length;
  const slot=selected(),el=slot.element;
  if(changing||slot.id!==track.id||state.error==="unavailable"){
    halt(slot);slot.id=track.id;el.src=track.src;slot.src=el.src;
  }
  slot.token=token;slot.fade=(track.photoClip||state.track?.photoClip)? .18:1.25;
  if(!play)slots.forEach(halt);
  if(!slot.gain)el.muted=getMuted();
  notify({track,playing:false,pending:play,error:null,followStory:follow,photoEnded:false});syncPosition(true);
  if(!play)return;
  waitForAudio();
  try{
    try{if(navigator.audioSession)navigator.audioSession.type="playback";}catch{}
    await el.play(); // Call before yielding so entry taps retain activation.
    if(token===generation)began(slot,token);
  }catch(error){
    if(token===generation)fail(error?.name==="NotAllowedError"?"blocked":"unavailable");
  }
}
export function playTrack(id){
  return request(playlistTracks.find(t=>t.id===id),true,{manual:true});
}
export function playPhotoClip(index,{explicit=false}={}){
  const clip=photoSoundtracks[index];
  if(clip&&(explicit||state.followStory))return request(clip,true);
}
function resumePlayback(){if(!wantsPlayback)void request(state.track,true);}
export function pausePlayback(){
  retryBlocked=false;
  wantsPlayback=false;generation++;cancelTimers();slots.forEach(halt);
  notify({playing:false,pending:false,photoEnded:false});syncPosition(true);
}
export function togglePlayback(){if(wantsPlayback)pausePlayback();else resumePlayback();}
export function seekTrack(seconds,fast=false){
  const el=selected()?.element;
  if(!el||!Number.isFinite(el.duration)||!Number.isFinite(seconds))return;
  const to=Math.min(el.duration,Math.max(0,seconds));
  try{if(fast&&el.fastSeek)el.fastSeek(to);else el.currentTime=to;syncPosition(true);}catch{}
}
function advance(direction,manual){
  const queue=manual||!state.followStory?playlistTracks:storyQueue;
  if(queue.length<2)return;
  const i=queue.indexOf(state.track);
  const next=i<0?(direction<0?queue.at(-1):queue[0]):queue[(i+direction+queue.length)%queue.length];
  void request(next,canContinue(),{manual});
}
export function skipTrack(direction){advance(direction,true);}
export function startMusicIfNew(act=scene,index=photoIndex){
  // A blocked prelude attempt still creates a deck. Let the next entry gesture
  // retry it without restarting a track that's already playing or was paused.
  if(!slots.length||retryBlocked){scene=act;photoIndex=index;void request(cue(act,index),true);}
}
export function scoreLetter(complete){
  if(scene!==3||letterComplete===complete)return;
  letterComplete=complete;syncFinaleLoop();
  const next=cue(scene,photoIndex);
  if(slots.length&&state.followStory&&next?.id!==state.track?.id)void request(next,canContinue());
}
export function ensureFinaleMusic(){
  if(!state.followStory||!finaleScene(scene))return;
  if(!slots.length||retryBlocked){startMusicIfNew();return;}
  if(finaleEnded&&followingFinale()){seekTrack(0);void request(state.track,true);}
}
export function scoreAct(act,index=photoIndex){
  if(scene===act&&(act!==2||index===photoIndex))return;
  const sameFinale=(scene===skyAct||scene===cardAct)&&(act===skyAct||act===cardAct);
  scene=act;photoIndex=index;letterComplete=false;syncFinaleLoop();
  const next=cue(act,index);
  // The card is the coda of the wishing sky, not a second music cue.
  if(sameFinale||!state.followStory)return;
  if(next?.photoClip){void playPhotoClip(index);return;}
  if(slots.length&&next?.id!==state.track?.id)void request(next,canContinue());
}
export function setFollowStory(follow){
  const next=cue(scene,photoIndex);
  if(follow&&next?.id!==state.track?.id)void request(next,canContinue(),{follow:true});
  else notify({followStory:follow});
}
if(import.meta.hot)import.meta.hot.dispose(()=>{
  generation++;wantsPlayback=false;cancelTimers();slots.forEach(s=>{halt(s);s.gain?.disconnect();});
  systemMedia?.dispose();unsubscribeMute?.();
});
