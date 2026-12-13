import {readLocal,writeLocal} from "./soundAndParticles";
import {cloudEnabled,filmCloud,normalizeFilmMime,preloadFilmCloud,validFilmName} from "./filmCloud";
import {filmLimit,filmMinutes} from "./filmLimits";

const duration=filmMinutes*60000,headroom=2*1024*1024;
const localKey="nocturne:has-film",cloudKey="nocturne:has-cloud-film",pendingKey="nocturne:pending-film",pendingPrefix="pending:";
export const cameraUnavailable=()=>!window.isSecureContext?"insecure":
  !navigator.mediaDevices?.getUserMedia||!window.MediaRecorder?"unsupported":"";
function createRecorder(stream,type){
  const attempts=[
    type?{mimeType:type,videoBitsPerSecond:380000}:{videoBitsPerSecond:380000},
    type?{mimeType:type}:null,
    null,
  ];
  let lastErr=null;
  for(const opts of attempts){
    try{return opts?new MediaRecorder(stream,opts):new MediaRecorder(stream);}
    catch(err){lastErr=err;}
  }
  throw lastErr||new Error("MediaRecorder unavailable");
}
function localFilm(mode,action){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open("nocturne-private-film",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("film");
    request.onerror=request.onblocked=()=>reject(new Error("Film store unavailable"));
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction("film",mode),op=action(tx.objectStore("film"));
      tx.oncomplete=()=>{db.close();resolve(op?.result);};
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
  const listeners=new Set(),activeUploads=new Set();
  let session=null,token=0,hydrating=false,flushing=false;
  function change(patch){state={...state,...patch};listeners.forEach(fn=>fn(state));}
  const readyStatus=()=>state.blob?"ready":"idle";
  async function saveLocal(blob,name,queueUpload=false){
    try{
      // Some WebKit private stores reject Blob records but accept binary
      const bytes=await blob.arrayBuffer();
      const record={type:blob.type,bytes,name};
      await localFilm("readwrite",s=>{
        s.put(record,"opening");
        if(queueUpload)s.put(record,`${pendingPrefix}${name}`);
      });
      writeLocal(localKey,true);
      if(queueUpload)writeLocal(pendingKey,true);
      change({temporary:false});
    }catch{
      change({temporary:true});
    }
  }
  async function uploadRecord(name,blob,pendingStoreKey="",waitForSave=null){
    if(!cloudEnabled||!navigator.onLine||!validFilmName(name)||activeUploads.has(name)){
      console.warn("[film] upload skipped:",{name,cloudEnabled,online:navigator.onLine,valid:validFilmName(name),active:activeUploads.has(name)});
      return false;
    }
    activeUploads.add(name);
    try{
      try{
        await filmCloud("upload",name,blob);
      }catch(err){
        if(err?.message!=="exists"){
          console.warn("[film] cloud upload failed:",name,err?.message||err);
          return false;
        }
      }
      writeLocal(cloudKey,name);
      if(waitForSave)await waitForSave;
      if(pendingStoreKey)await localFilm("readwrite",s=>s.delete(pendingStoreKey)).catch(()=>{});
      change({cloud:name,...(state.name===name?{cloudMessage:"uploaded"}:{})});
      return true;
    }finally{activeUploads.delete(name);}
  }
  async function flushPending(){
    if(!cloudEnabled||!navigator.onLine||flushing)return;
    flushing=true;
    try{
      const keys=await localFilm("readonly",s=>s.getAllKeys()).catch(()=>[]);
      const pending=(keys||[]).filter(k=>typeof k==="string"&&k.startsWith(pendingPrefix));
      let remaining=pending.length;
      for(const key of pending){
        const record=await localFilm("readonly",s=>s.get(key)).catch(()=>null);
        const blob=record?.bytes instanceof ArrayBuffer?new Blob([record.bytes],{type:record.type}):record;
        const name=validFilmName(record?.name)?record.name:key.slice(pendingPrefix.length);
        if(!blob?.size||!validFilmName(name)){
          await localFilm("readwrite",s=>s.delete(key)).catch(()=>{});
          remaining--;
          continue;
        }
        if(await uploadRecord(name,blob,key))remaining--;
      }
      writeLocal(pendingKey,remaining>0);
    }finally{flushing=false;}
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
      if(action==="upload")await localFilm("readwrite",s=>s.delete(`${pendingPrefix}${name}`)).catch(()=>{});
      if(blob)await saveLocal(blob,name);
      change({cloud,cloudMessage:{upload:"uploaded",restore:"restored",remove:"removed"}[action],
        ...(blob?{blob,name,status:"ready"}:{})});
    }catch(err){
      if(action==="upload"&&err?.message==="exists")await localFilm("readwrite",s=>s.delete(`${pendingPrefix}${name}`)).catch(()=>{});
      console.warn("[film] cloud sync failed:",action,err?.message||err);
      change({cloudMessage:["exists","noBackup"].includes(err?.message)?err.message:"cloudError"});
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
      const media=navigator.mediaDevices;
      const attempts=[
        {video:{facingMode:"user",width:{ideal:640},height:{ideal:480},frameRate:{ideal:15}},audio:false},
        {video:{facingMode:"user"},audio:false},
        {video:true,audio:false},
      ];
      let lastErr=null;
      for(const constraints of attempts){
        try{stream=await media.getUserMedia(constraints);break;}
        catch(err){
          lastErr=err;
          if(!["OverconstrainedError","ConstraintNotSatisfiedError"].includes(err?.name))throw err;
        }
      }
      if(!stream)throw lastErr||new Error("Camera unavailable");
      if(mine!==token||document.hidden){stream.getTracks().forEach(t=>t.stop());if(mine===token)cancelPending();return false;}
      const [track]=stream.getVideoTracks();
      if(!track)throw new Error("Camera track unavailable");
      const type=["video/mp4","video/webm;codecs=vp8","video/webm"].find(t=>MediaRecorder.isTypeSupported?.(t));
      const rec=createRecorder(stream,type);
      const s={rec,stream,chunks:[],size:0,timer:null,failed:false,upload,reason:""};
      session=s;
      rec.ondataavailable=e=>{
        if(!e.data?.size||s.failed||s.reason==="discard")return;
        if(s.size+e.data.size>filmLimit){
          if(!s.chunks.length)s.failed=true;
          stop("limit");
          return;
        }
        s.size+=e.data.size;
        s.chunks.push(e.data);
        if(s.size>=filmLimit-headroom)stop("limit");
      };
      rec.onerror=e=>{console.warn("[film] recorder error:",e?.error?.name||e?.name||"Error",e?.error?.message||"");s.failed=true;stop();};
      track.addEventListener("ended",()=>{if(session===s)stop();},{once:true});
      rec.onstop=async()=>{
        clearTimeout(s.timer);
        s.stream.getTracks().forEach(t=>t.stop());
        if(session===s)session=null;
        if(s.reason==="discard"||s.failed||!s.chunks.length){
          console.info("[film] stopped without upload:",{reason:s.reason,failed:s.failed,chunks:s.chunks.length});
          s.chunks=[];
          change({status:readyStatus(),ends:0,error:s.reason==="discard"?"":"failed",autoReview:""});
          return;
        }
        change({status:"finishing",ends:0});
        const mime=normalizeFilmMime(rec.mimeType||s.chunks[0].type)||"video/webm";
        const blob=new Blob(s.chunks,{type:mime});
        const name=`birthday-${crypto.randomUUID()}.${mime==="video/mp4"?"mp4":"webm"}`;
        s.chunks=[];
        const shouldUpload=upload&&cloudEnabled;
        console.info("[film] finalized:",{reason:s.reason,name,size:blob.size,mime,shouldUpload});
        const saved=saveLocal(blob,name,shouldUpload);
        const uploaded=shouldUpload?uploadRecord(name,blob,`${pendingPrefix}${name}`,saved):Promise.resolve(false);
        await saved;
        change({status:"ready",blob,name,error:s.reason==="limit"?"limited":""});
        if(shouldUpload){
          const ok=await uploaded;
          if(!ok)writeLocal(pendingKey,true);
          else void flushPending();
        }
        if(s.reason==="finish")change({autoReview:"ready"});
      };
      rec.start(1000);
      if(upload&&cloudEnabled)preloadFilmCloud();
      s.timer=setTimeout(()=>stop("limit"),duration);
      change({status:"recording",ends:Date.now()+duration});
      console.info("[film] recording started:",{upload:upload&&cloudEnabled,mime:rec.mimeType||type||"default"});
      return true;
    }catch(err){
      console.warn("[film] camera start failed:",err?.name||"Error",err?.message||err);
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
    try{
      if(s.rec.state!=="inactive")s.rec.stop();
      else s.stream.getTracks().forEach(t=>t.stop());
    }catch(err){
      console.warn("[film] stop failed:",err?.name||"Error",err?.message||err);
      s.failed=true;session=null;
      s.stream.getTracks().forEach(t=>t.stop());
      change({status:readyStatus(),error:"failed",autoReview:""});
    }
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
    if(cloudEnabled&&navigator.onLine&&readLocal(pendingKey,false)===true)void flushPending();
    const onOnline=()=>{if(readLocal(pendingKey,false)===true)void flushPending();};
    const leave=()=>{if(document.hidden)stop();};
    const onPageHide=()=>stop();
    window.addEventListener("online",onOnline);
    window.addEventListener("pagehide",onPageHide);
    document.addEventListener("visibilitychange",leave);
    return()=>{
      window.removeEventListener("online",onOnline);
      window.removeEventListener("pagehide",onPageHide);
      document.removeEventListener("visibilitychange",leave);
    };
  }
  return {
    snapshot:()=>state,
    subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn);},
    start,stop,cancelPending,finish,syncCloud,removeLocal,connect,
    consumeReview:()=>change({autoReview:""}),
  };
}
