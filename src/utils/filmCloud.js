import {filmLimit} from "./filmLimits";

const url=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const cloudEnabled=!!(url&&key?.startsWith("sb_publishable_"));

// Private Supabase Storage upload/restore/remove for a finished recording.
export async function filmCloud(action,blob){
  if(!cloudEnabled||!navigator.onLine)throw new Error("cloudError");
  if(action==="upload"&&(!blob?.size||!["video/mp4","video/webm"].includes(blob.type)||blob.size>filmLimit))throw new Error("cloudError");
  const {createClient}=await import("@supabase/supabase-js");
  const client=createClient(url,key,{
    auth:{storageKey:"nocturne-film-auth",persistSession:true,autoRefreshToken:false,detectSessionInUrl:false},
  });
  let {data:{session},error}=await client.auth.getSession();
  if(error)throw new Error("cloudError");
  if(!session){
    const auth=await client.auth.signInAnonymously();
    if(auth.error||!auth.data.session)throw new Error("cloudError");
    session=auth.data.session;
  }
  const bucket=client.storage.from("nocturne-birthday-films"),path=`${session.user.id}/birthday`;
  if(action==="upload"){
    const result=await bucket.upload(path,blob,{contentType:blob.type,upsert:false});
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
