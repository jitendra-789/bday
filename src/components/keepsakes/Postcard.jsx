import {useEffect,useState} from "react";
import {createRoot} from "react-dom/client";
import {flushSync} from "react-dom";
import C from "../../data/keepsakeContent";
import Modal from "../Modal";
import {BouquetDrawing} from "../bouquet/AnimatedBouquet";
import {bindFlowerPainting} from "../bouquet/flowerPoses";
import FileActions,{useBlobURL} from "./FileActions";

function loadImage(src){return new Promise((ok,no)=>{const img=new Image();img.onload=()=>ok(img);img.onerror=no;img.src=src;});}
async function printFlowers(arrangement,unlocked){
  const host=document.createElement("div"),root=createRoot(host);
  let source;
  try{
    flushSync(()=>root.render(<BouquetDrawing unlocked={unlocked}/>));
    const svg=host.firstElementChild,n=C.garden.pickingOrder.length;
    bindFlowerPainting(svg,arrangement)(n,1);
    svg.setAttribute("width","752");svg.setAttribute("height","842");
    source=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:"image/svg+xml;charset=utf-8"}));
    return await loadImage(source);
  }finally{root.unmount();if(source)URL.revokeObjectURL(source);}
}
async function makePrint(arrangement,unlocked){
  const [lake,moon,flowers]=await Promise.all([loadImage("/art/lake-night.webp"),loadImage(C.birthMoon.image),printFlowers(arrangement,unlocked),document.fonts?.ready]);
  const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=2340;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas unavailable");
  ctx.drawImage(lake,0,0,1080,2340);ctx.fillStyle="#05081255";ctx.fillRect(0,0,1080,2340);
  ctx.strokeStyle="#ccb28899";ctx.lineWidth=2;ctx.strokeRect(49,56,982,2228);
  ctx.drawImage(moon,424,335,232,232);ctx.drawImage(flowers,84,780,912,1021);
  ctx.textAlign="center";ctx.fillStyle="#d7be93";ctx.font="32px Georgia, serif";ctx.fillText(C.birthMoon.date,540,648);
  ctx.fillStyle="#f7e9d6";ctx.font='78px "Cormorant Garamond", Georgia, serif';ctx.fillText(C.finale.birthday,540,1954,918);
  ctx.font='italic 48px "Cormorant Garamond", Georgia, serif';ctx.fillStyle="#e0c7a9";
  ctx.fillText((C.postcard.quote||C.letter.closing).split("\n")[0],540,2045,900);
  try{return await new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(new Error("PNG unavailable")),"image/png"));}
  finally{canvas.width=canvas.height=1;}
}
export default function Postcard({arrangement,unlocked,onClose}){
  const [blob,setBlob]=useState(null),[failed,setFailed]=useState(false),[attempt,retry]=useState(0);
  const url=useBlobURL(blob);
  useEffect(()=>{
    let live=true;setFailed(false);
    // Only allocate the print-sized canvas when the recipient requests a card.
    Promise.resolve().then(()=>live&&makePrint(arrangement,unlocked)).then(b=>{if(live)setBlob(b);},()=>{if(live)setFailed(true);});
    return()=>{live=false;};
  },[arrangement,unlocked,attempt]);
  return <Modal page title={C.postcard.title} eyebrow={C.postcard.format} onClose={onClose} className="souvenir-page">
    <div className="souvenir-body">{url&&blob?<><img className="postcard-preview" src={url} alt={C.postcard.alt}/>
      <FileActions blob={blob} url={url} name="Your-birthday-bouquet.png" label={C.postcard.download}/></>:
      <p role="status">{failed?C.postcard.failed:C.postcard.preparing}</p>}
      {failed&&<button className="subtle-button" onClick={()=>retry(n=>n+1)}>{C.postcard.retry}</button>}
    </div>
  </Modal>;
}
