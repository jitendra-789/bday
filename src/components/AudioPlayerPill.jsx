import { useEffect, useState, useSyncExternalStore } from "react";
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Music2, Check, LoaderCircle } from "lucide-react";
import C from "../data/keepsakeContent";
import { playlistTracks } from "../data/photoSoundtracks";
import { usePlayer, useTrackPosition, seekTrack, playTrack, togglePlayback, skipTrack, setFollowStory } from "../utils/moonlightPlayer";
import { getMuted, subscribeMute, toggleMute } from "../utils/soundAndParticles";
import Modal from "./Modal";
import TactileSwitch from "./TactileSwitch";

function Record({playing=false}) {
  return <span aria-hidden="true" className={`vinyl-record ${playing?"spinning":""}`}><i/></span>;
}
const time=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`;
const playLabel=(playing,pending)=>pending?C.audio.cancel:playing?C.ui.pause:C.ui.play;
function Scrubber(){
  const {at,duration}=useTrackPosition();
  return <div className="playlist-timeline">
    <input type="range" aria-label={C.audio.position} aria-valuetext={`${time(at)} / ${time(duration)}`}
      min="0" max={duration||1} step="any" value={at} disabled={!duration} onChange={e=>seekTrack(e.currentTarget.valueAsNumber)}/>
    <span aria-hidden="true">{time(at)}</span><span aria-hidden="true">{time(duration)}</span>
  </div>;
}
export default function AudioPlayerPill({onOpen,locked=false}) {
  const {track,playing,error,pending}=usePlayer();
  const muted=useSyncExternalStore(subscribeMute,getMuted);
  const PlayIcon=pending?LoaderCircle:playing?Pause:Play, VolumeIcon=muted?VolumeX:Volume2;
  if(!track)return null;
  return <section className="radio-bar" aria-label={C.audio.label}>
    <div className="radio-pill">
      <button className="radio-info" disabled={locked} onClick={e=>onOpen(e.currentTarget)} aria-label={`${C.audio.open}: ${[track.title,track.artist].filter(Boolean).join(", ")}`}>
        <Record playing={playing}/><span className="radio-type"><small role="status">{pending?C.audio.loading:error?C.audio.retry:playing?C.audio.playing:C.audio.label}</small><span className="current-track">{track.title}</span></span>
      </button>
      <button className="radio-play" onClick={togglePlayback} data-silent="" aria-label={`${playLabel(playing,pending)} ${track.title}`}><PlayIcon className={pending?"music-spinner":undefined} size={16} fill={pending?"none":"currentColor"} strokeWidth={1.5}/></button>
    </div>
    <button className="volume-toggle" aria-label={muted?C.ui.unmute:C.ui.mute} aria-pressed={muted} onClick={toggleMute}><VolumeIcon size={18} strokeWidth={1.5}/></button>
  </section>;
}
export function PlaylistModal({onClose}) {
  const {track,playing,error,pending,followStory}=usePlayer();
  const muted=useSyncExternalStore(subscribeMute,getMuted);
  const [category,setCategory]=useState(track?.category);
  useEffect(()=>{setCategory(track?.category);},[track?.category]);
  if(!track)return null;
  const songs=playlistTracks.filter(t=>t.category===category);
  return <Modal fixedHead title={C.audio.heading} eyebrow={C.audio.label} onClose={onClose} className="playlist-modal">
    <div className="playlist-body">
    <div className="playlist-current"><Record playing={playing}/><div>
      <p className="eyebrow" role="status">{error?(error==="blocked"?C.audio.blocked:C.audio.error):pending?C.audio.loading:playing?C.audio.playing:C.audio.paused}</p>
      <h3>{track.title}</h3><p className="muted-text">{track.artist}</p>
    </div></div>
    <Scrubber/>
    <div className="transport-controls">
      <button disabled={playlistTracks.length<2} data-silent="" onClick={()=>skipTrack(-1)} aria-label={C.audio.previous}><SkipBack size={20}/></button>
      <button className="transport-play" data-silent="" onClick={togglePlayback} aria-label={playLabel(playing,pending)}>{pending?<LoaderCircle className="music-spinner" size={20}/>:playing?<Pause size={20}/>:<Play size={20}/>}</button>
      <button disabled={playlistTracks.length<2} data-silent="" onClick={()=>skipTrack(1)} aria-label={C.audio.next}><SkipForward size={20}/></button>
    </div>
    <div className="playlist-sound"><TactileSwitch label={C.audio.sound} checked={!muted} onChange={toggleMute}/>
      <TactileSwitch label={C.audio.soundtrack} checked={followStory} onChange={setFollowStory}/></div>
    <div className="playlist-tabs" aria-label={C.audio.heading}>{C.audio.categories.map(cat=>
      <button key={cat.id} className={category===cat.id?"active":""} aria-pressed={category===cat.id} onClick={()=>setCategory(cat.id)}>{cat.label}</button>)}</div>
    <div className="track-list">{songs.map(t=>
      <button key={t.id} data-silent="" onClick={()=>playTrack(t.id)} className={t.id===track.id?"selected":""} aria-current={t.id===track.id?"true":undefined}>
        <Music2 size={16}/><span><strong>{t.title}</strong><small>{t.artist}</small></span>{t.id===track.id?<Check size={15}/>:<Play size={13}/>}
      </button>)}</div>
    {!songs.length&&<p className="muted-text">{C.audio.emptyCollection}</p>}
    {"mediaSession" in navigator&&<p className="system-audio-hint">{C.audio.systemHint}</p>}
    </div>
  </Modal>;
}
