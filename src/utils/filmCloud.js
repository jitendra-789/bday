import {filmLimit} from "./filmLimits";

const url=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const cloudEnabled=!!(url&&key?.startsWith("sb_publishable_"));
export const validFilmName=name=>name==="birthday"||
  (typeof name==="string"&&/^birthday-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(mp4|webm)$/.test(name));
let client;

// Private Supabase Storage upload/restore/remove for a finished recording.
export async function filmCloud(action,name,blob){
  if(!cloudEnabled||!navigator.onLine||!validFilmName(name))throw new Error("cloudError");
  if(action==="upload"&&(!blob?.size||!["video/mp4","video/webm"].includes(blob.type)||blob.size>filmLimit))throw new Error("cloudError");
  const {createClient}=await import("@supabase/supabase-js");
  client??=createClient(url,key,{
    auth:{storageKey:"nocturne-film-auth",persistSession:true,autoRefreshToken:true,detectSessionInUrl:false},
    global:{fetch:(input,init)=>fetch(input,{...init,signal:init?.signal||globalThis.AbortSignal?.timeout?.(90000)})},
  });
  let {data:{session},error}=await client.auth.getSession();
  if(error&&action!=="upload")throw new Error("cloudError");
  if(!session){
    if(action!=="upload")throw new Error("noBackup");
    const auth=await client.auth.signInAnonymously();
    if(auth.error||!auth.data.session)throw new Error("cloudError");
    session=auth.data.session;
  }
  const bucket=client.storage.from("nocturne-birthday-films"),path=`${session.user.id}/${name}`;
  if(action==="upload"){
    const result=await bucket.upload(path,blob,{contentType:blob.type,upsert:false,cacheControl:"0"});
    if(result.error){
      const text=result.error.message||"";
      throw new Error(/already exists|duplicate/i.test(text)?"exists":"cloudError");
    }
    return null;
  }
  if(action==="restore"){
    const result=await bucket.download(path);
    if(result.error){
      const text=result.error.message||"";
      throw new Error(/not found/i.test(text)?"noBackup":"cloudError");
    }
    if(!result.data?.size||result.data.size>filmLimit||!["video/mp4","video/webm"].includes(result.data.type))throw new Error("cloudError");
    return result.data;
  }
  if(action==="remove"){
    const result=await bucket.remove([path]);
    if(result.error)throw new Error("cloudError");
    return null;
  }
  throw new Error("cloudError");
}
