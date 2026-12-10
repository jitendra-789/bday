import C from "./keepsakeContent";
import urls from "virtual:photo-soundtracks";

export const photoSoundtracks=C.memories.photos.map((photo,index)=>{
  const name=photo.src.split("/").at(-1).replace(/\.[^.]+$/,"");
  const src=urls[name];
  if(src)return {id:`memory:${name}`,title:`${C.memories.photoLabel} ${index+1}`,category:"reminders",artist:"",src,photoClip:true};
});

export const playlistTracks=[...C.audio.tracks,...photoSoundtracks.filter(Boolean)];
