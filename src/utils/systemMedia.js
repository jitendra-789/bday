import C from "../data/keepsakeContent";

// Safari owns the lock screen and Dynamic Island presentation. This bridge
// publishes only real audio information and routes system controls to music.
export function connectSystemMedia({getTrack,getElement,play,pause,skip,playing,seek}){
  const session=navigator.mediaSession;
  if(!session)return {update(){},position(){},dispose(){}};
  let lastTrack=null,lastPosition=-Infinity;
  function syncPlayback(){
    // WebKit can publish the outgoing deck's pause after a crossfade. Read
    // only the selected element; a genuine interruption stays paused.
    const a=getElement(),value=playing()&&a&&!a.paused&&!a.ended?"playing":"paused";
    try{if(session.playbackState!==value)session.playbackState=value;}catch{}
  }
  function position(force=false){
    const audio=getElement(),now=performance.now();
    if(!audio||(!force&&now-lastPosition<1250))return;
    syncPlayback();
    const d=audio.duration;
    if(!Number.isFinite(d)||d<=0||!Number.isFinite(audio.currentTime))return;
    try{session.setPositionState?.({duration:d,playbackRate:audio.playbackRate||1,position:Math.max(0,Math.min(d,audio.currentTime))});lastPosition=now;}catch{}
  }
  const handlers={
    play:()=>{if(!playing())play();},pause,stop:()=>{pause();seek(0);},
    nexttrack:()=>skip(1),previoustrack:()=>skip(-1),
    seekto:d=>seek(d.seekTime,d.fastSeek),
    seekforward:d=>seek((getElement()?.currentTime||0)+(d.seekOffset||10)),
    seekbackward:d=>seek((getElement()?.currentTime||0)-(d.seekOffset||10)),
  };
  const installed=[];
  for(const [name,fn] of Object.entries(handlers)){
    try{session.setActionHandler(name,fn);installed.push(name);}catch{/* Optional action on this OS. */}
  }
  function update(){
    const t=getTrack();if(!t)return;
    try{
      if(t.id!==lastTrack&&typeof MediaMetadata!=="undefined"){
        const art=t.artwork||C.audio.artwork;
        session.metadata=new MediaMetadata({title:t.title,artist:t.artist,album:C.meta.title,
          artwork:(typeof art==="string"?[{src:art}]:art).map(a=>({...a,src:new URL(a.src,document.baseURI).href}))});
        lastTrack=t.id;
        try{session.setPositionState?.();}catch{}
      }
    }catch{/* Partial Media Session support must never interrupt playback. */}
    position(true);
  }
  return {update,position,dispose(){for(const a of installed){try{session.setActionHandler(a,null);}catch{}}}};
}
