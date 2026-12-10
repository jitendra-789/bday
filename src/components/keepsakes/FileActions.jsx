import {useEffect,useMemo,useState} from "react";
import C from "../../data/keepsakeContent";

export function useBlobURL(blob){
  const [url,setURL]=useState("");
  useEffect(()=>{if(!blob){setURL("");return;}const next=URL.createObjectURL(blob);setURL(next);return()=>URL.revokeObjectURL(next);},[blob]);
  return url;
}
export default function FileActions({blob,url,name,label}){
  const [error,setError]=useState(false);
  const file=useMemo(()=>new File([blob],name,{type:blob.type}),[blob,name]);
  let canShare=false;try{canShare=!!navigator.canShare?.({files:[file]});}catch{/* Download remains available. */}
  return <><div className="souvenir-actions">
    {canShare&&<button className="gold-button" onClick={async()=>{try{await navigator.share({files:[file]});}catch(e){if(e.name!=="AbortError")setError(true);}}}>{C.postcard.share}</button>}
    <a className="subtle-button" href={url} download={name}>{label}</a>
  </div>{error&&<p role="status">{C.postcard.shareError}</p>}</>;
}
