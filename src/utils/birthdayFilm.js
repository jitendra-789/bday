import {readLocal,writeLocal} from "./soundAndParticles";
import {cloudEnabled,filmCloud,validFilmName} from "./filmCloud";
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
  const storedCloud=readLocal(cloudKey,false),hasLocal=readLocal(localKey,false)===true;
  let state={status:hasLocal?"loading":"idle",blob:null,name:"",error:"",temporary:false,
    cloud:storedCloud===true?"birthday":validFilmName(storedCloud)?storedCloud:"",
    cloudAction:"",cloudMessage:"",autoReview:"",ends:0};
  const listeners=new Set();
  let session=null,token=0,hydrating=false;
  function change(patch){state={...state,...patch};listeners.forEach(fn=>fn(state));}
  const readyStatus=()=>state.blob?"ready":"idle";
  async function saveLocal(blob,name){
    try{
      // Some WebKit private stores reject Blob records but accept binary
      const bytes=await blob.arrayBuffer();
      await localFilm("readwrite",s=>s.put({type:blob.type,bytes,name},"opening"));
      writeLocal(localKey,true);
      change({temporary:false});
    }catch{
      change({temporary:true});
    }
  }
  async function syncCloud(action){
    if(state.cloudAction||!["idle","ready"].includes(state.status))return;
    const name=action==="upload"?state.name:state.cloud;
    if(!name)return;
    change({cloudAction:action,cloudMessage:"",error:""});
    try{
      const blob=await filmCloud(action,name,state.blob);
      const cloud=action==="remove"?"":name;
      writeLocal(cloudKey,cloud||false);
      if(blob)await saveLocal(blob,name);
      change({cloud,cloudMessage:{upload:"uploaded",restore:"restored",remove:"removed"}[action],
        ...(blob?{blob,name,status:"ready"}:{})});
    }catch(e){
      change({cloudMessage:["exists","noBackup"].includes(e.message)?e.message:"cloudError"});
    }finally{change({cloudAction:""});}
  }
  async function start({upload=false}={}){
    const unavailable=cameraUnavailable();
    if(unavailable){change({error:unavailable});return false;}
    if(!["idle","ready"].includes(state.status)||state.cloudAction||session)return false;
    const mine=++token;
    change({status:"asking",error:"",cloudMessage:"",autoReview:""});
    let stream=null;
    try{
      stream=await navigator.mediaDevices.getUserMedia({
        video:{facingMode:"user",width:{ideal:640},height:{ideal:480},frameRate:{ideal:15,max:24}},
        audio:false,
      });
      if(mine!==token||document.hidden){stream.getTracks().forEach(t=>t.stop());if(mine===token)cancelPending();return false;}
      const [track]=stream.getVideoTracks();
      if(!track||track.getSettings().facingMode==="environment")throw new Error("Front camera unavailable");
      const type=["video/mp4","video/webm;codecs=vp8","video/webm"].find(t=>MediaRecorder.isTypeSupported?.(t));
      const rec=new MediaRecorder(stream,{...(type?{mimeType:type}:{}),videoBitsPerSecond:380000});
      const s={rec,stream,chunks:[],size:0,timer:null,failed:false,upload,reason:""};
      session=s;
      rec.ondataavailable=e=>{
        if(!e.data?.size||s.failed||s.reason==="discard")return;
        s.size+=e.data.size;
        if(s.size>filmLimit){s.failed=true;s.chunks=[];stop("limit");return;}
        s.chunks.push(e.data);
        if(s.size>=filmLimit-headroom)stop("limit");
      };
      rec.onerror=()=>{s.failed=true;stop();};
      track.addEventListener("ended",()=>{if(session===s)stop();},{once:true});
      rec.onstop=async()=>{
        clearTimeout(s.timer);
        s.stream.getTracks().forEach(t=>t.stop());
        if(session===s)session=null;
        if(s.reason==="discard"||s.failed||!s.chunks.length){
          s.chunks=[];
          change({status:readyStatus(),ends:0,error:s.reason==="discard"?"":"failed",autoReview:""});
          return;
        }
        change({status:"finishing",ends:0});
        const mime=(rec.mimeType||s.chunks[0].type||"video/webm").split(";")[0];
        const blob=new Blob(s.chunks,{type:mime});
        const name=`birthday-${crypto.randomUUID()}.${mime==="video/mp4"?"mp4":"webm"}`;
        s.chunks=[];
        await saveLocal(blob,name);
        change({status:"ready",blob,name,error:s.reason==="limit"?"limited":""});
        if(s.reason==="finish"){
          if(upload&&cloudEnabled)await syncCloud("upload");
          change({autoReview:"ready"});
        }
      };
      rec.start(1000);
      s.timer=setTimeout(()=>stop("limit"),duration);
      change({status:"recording",ends:Date.now()+duration});
      return true;
    }catch{
      stream?.getTracks().forEach(t=>t.stop());
      if(mine!==token)return false;
      session=null;
      change({status:readyStatus(),error:"denied"});
      return false;
    }
  }
  function stop(reason="stop"){
    if(state.status==="asking")cancelPending();
    const s=session;
    if(!s||s.reason)return;
    s.reason=reason;
    clearTimeout(s.timer);
    change({status:"finishing",ends:0,autoReview:reason==="finish"?"pending":""});
    try{if(s.rec.state!=="inactive")s.rec.stop();}
    catch{s.failed=true;session=null;change({status:readyStatus(),error:"failed",autoReview:""});}
    finally{s.stream.getTracks().forEach(t=>t.stop());}
  }
  function cancelPending(){
    token++;
    if(state.status==="asking")change({status:readyStatus()});
  }
  function finish(){
    if(session&&state.status==="recording")stop(document.hidden?"stop":"finish");
  }
  async function removeLocal(){
    if(state.status!=="ready"||state.cloudAction)return;
    change({status:"finishing"});
    try{
      if(readLocal(localKey,false)===true||!state.temporary)await localFilm("readwrite",s=>s.delete("opening"));
      writeLocal(localKey,false);
      change({blob:null,name:"",temporary:false,status:"idle",error:"",autoReview:""});
    }catch{
      change({status:"ready",error:"deleteError"});
    }
  }
  function connect(){
    if(state.status==="loading"&&!hydrating){
      hydrating=true;
      localFilm("readonly",s=>s.get("opening")).then(record=>{
        const blob=record?.bytes instanceof ArrayBuffer?new Blob([record.bytes],{type:record.type}):record;
        if(blob?.size)change({status:"ready",blob,name:validFilmName(record?.name)?record.name:"birthday"});
        else{writeLocal(localKey,false);change({status:"idle"});}
      }).catch(()=>change({status:"idle",error:"readError"}));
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
    consumeReview:()=>change({autoReview:""}),
  };
}
