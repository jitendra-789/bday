import {readLocal,writeLocal} from "./soundAndParticles";
import {cloudEnabled,filmCloud} from "./filmCloud";
import {filmLimit,filmMinutes} from "./filmLimits";

const duration=filmMinutes*60000,headroom=2*1024*1024;
const localKey="nocturne:has-film",cloudKey="nocturne:has-cloud-film";
export const cameraUnavailable=()=>!window.isSecureContext?"insecure":
  !navigator.mediaDevices?.getUserMedia||!window.MediaRecorder?"unsupported":"";
function localFilm(mode,action){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open("nocturne-private-film",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("film");
    request.onerror=request.onblocked=()=>reject(new Error("Film store unavailable"));
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction("film",mode),op=action(tx.objectStore("film"));
      tx.oncomplete=()=>{db.close();resolve(op.result);};
      tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||new Error("Film storage failed"));};
    };
  });
}

// No camera, encoder or database connection on the ordinary journey.
// Only state transitions reach React; encoded chunks stay outside the UI.
export function createBirthdayFilm(){
  let state={status:"idle",blob:null,error:"",temporary:false,cloud:readLocal(cloudKey,false)===true,
    cloudAction:"",cloudMessage:"",autoReview:"",ends:0};
  const listeners=new Set();
  let session=null,token=0;
  function change(patch){state={...state,...patch};listeners.forEach(fn=>fn(state));}
  async function saveLocal(blob){
    try{
      // Some WebKit private stores reject Blob records but accept binary
      const bytes=await blob.arrayBuffer();
      await localFilm("readwrite",s=>s.put({type:blob.type,bytes},"opening"));
      writeLocal(localKey,true);
      change({temporary:false});
    }catch{
      change({temporary:true});
    }
  }
  async function syncCloud(action){
    if(state.cloudAction||!["idle","ready"].includes(state.status))return;
    change({cloudAction:action,cloudMessage:"",error:""});
    try{
      const blob=await filmCloud(action,state.blob);
      const cloud=action!=="remove";
      writeLocal(cloudKey,cloud);
      change({cloud,cloudMessage:{upload:"uploaded",restore:"restored",remove:"removed"}[action],...(blob?{blob}:{})});
      if(blob)await saveLocal(blob);
    }catch(e){
      change({cloudMessage:["exists","noBackup"].includes(e.message)?e.message:"cloudError"});
    }finally{change({cloudAction:""});}
  }
  async function start({upload=false}={}){
    const unavailable=cameraUnavailable();
    if(unavailable){change({error:unavailable});return false;}
    if(state.status!=="idle"||state.cloudAction||session)return false;
    const mine=++token;
    change({status:"asking",error:"",cloudMessage:"",autoReview:""});
    let stream=null;
    try{
      stream=await navigator.mediaDevices.getUserMedia({
        video:{facingMode:"user",width:{ideal:640},height:{ideal:480},frameRate:{ideal:15,max:24}},
        audio:false,
      });
      if(mine!==token){stream.getTracks().forEach(t=>t.stop());return false;}
      const [track]=stream.getVideoTracks();
      if(!track||track.getSettings().facingMode==="environment")throw new Error("Front camera unavailable");
      const type=["video/mp4","video/webm;codecs=vp8","video/webm"].find(t=>MediaRecorder.isTypeSupported?.(t));
      const rec=new MediaRecorder(stream,{...(type?{mimeType:type}:{}),videoBitsPerSecond:380000});
      const s={rec,stream,chunks:[],size:0,timer:null,failed:false,upload,reason:""};
      session=s;
      rec.ondataavailable=e=>{
        if(!e.data?.size)return;
        s.size+=e.data.size;
        if(s.size>filmLimit){s.failed=true;s.chunks=[];stop("limit");return;}
        s.chunks.push(e.data);
        if(s.size>=filmLimit-headroom)stop("limit");
      };
      rec.onstop=async()=>{
        clearTimeout(s.timer);
        s.stream.getTracks().forEach(t=>t.stop());
        if(session===s)session=null;
        if(s.reason==="discard"||s.failed||!s.chunks.length){
          s.chunks=[];
          change({status:"idle",ends:0,error:s.failed?"failed":""});
          return;
        }
        change({status:"finishing",ends:0});
        const mime=(rec.mimeType||"video/webm").split(";")[0];
        const blob=new Blob(s.chunks,{type:mime});
        s.chunks=[];
        await saveLocal(blob);
        change({status:"ready",blob,error:s.reason==="limit"?"limited":""});
        if(s.reason==="finish"&&upload&&cloudEnabled)await syncCloud("upload");
      };
      rec.start(1000);
      s.timer=setTimeout(()=>stop("limit"),duration);
      change({status:"recording",ends:Date.now()+duration});
      return true;
    }catch{
      stream?.getTracks().forEach(t=>t.stop());
      if(mine!==token)return false;
      change({status:"idle",error:"denied"});
      return false;
    }
  }
  function stop(reason="stop"){
    const s=session;
    if(!s)return;
    s.reason=s.reason||reason;
    clearTimeout(s.timer);
    if(s.rec.state!=="inactive")s.rec.stop();
  }
  function cancelPending(){
    token++;
    if(state.status==="asking")change({status:"idle"});
  }
  function finish(){
    if(session&&state.status==="recording")stop("finish");
  }
  async function removeLocal(){
    if(state.status!=="ready"||state.cloudAction)return;
    try{
      if(!state.temporary)await localFilm("readwrite",s=>s.delete("opening"));
      writeLocal(localKey,false);
      change({blob:null,temporary:false,status:"idle"});
    }catch{
      change({error:"deleteError"});
    }
  }
  function connect(){
    if(readLocal(localKey,false)===true){
      localFilm("readonly",s=>s.get("opening")).then(record=>{
        const blob=record?.bytes instanceof ArrayBuffer?new Blob([record.bytes],{type:record.type}):record;
        if(blob?.size)change({status:"ready",blob});
      }).catch(()=>{});
    }
    const leave=()=>{if(document.hidden)stop();};
    const onPageHide=()=>stop();
    window.addEventListener("pagehide",onPageHide);
    document.addEventListener("visibilitychange",leave);
    return()=>{window.removeEventListener("pagehide",onPageHide);document.removeEventListener("visibilitychange",leave);};
  }
  return {
    snapshot:()=>state,
    subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn);},
    start,stop,cancelPending,finish,syncCloud,removeLocal,connect,
  };
}
