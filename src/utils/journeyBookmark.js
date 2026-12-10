import C from "../data/keepsakeContent";
import {readLocal,writeLocal} from "./soundAndParticles";
import {cardAct,skyAct} from "../components/journey/nightRoute";

const key="nocturne:place:v1";
const index=(n,max)=>Number.isInteger(n)?Math.min(Math.max(n,0),max):0;
export function readPlace(){
  const a=readLocal(key,null);
  if(!a||a.v!==1||!Number.isInteger(a.act)||a.act<0||a.act>=C.chapters.length)return null;
  const m=a.mark;
  // Legacy card bookmarks could come from a shortcut, not a completed show.
  const finaleComplete=a.finaleComplete===true;
  const act=a.act===cardAct&&!finaleComplete?skyAct:a.act;
  return {act,step:index(a.step,C.garden.pickingOrder.length),photo:index(a.photo,C.memories.photos.length-1),
    arrangement:C.garden.arrangements.find(r=>r.id===a.arrangement)?.id||"queen",finaleComplete,card:act===cardAct,
    mark:m&&Number.isInteger(m.index)&&m.index>=0&&Number.isFinite(m.fraction)?{index:m.index,fraction:Math.min(1,Math.max(0,m.fraction))}:null};
}
export const keepPlace=place=>writeLocal(key,place?{...place,v:1}:null);

// Preserve a paragraph and a point inside it, rather than a device-specific pixel.
export function passageAt(el,ink=el){
  if(!el||!ink||el.scrollTop<2)return null;
  const top=el.getBoundingClientRect().top;
  for(const p of ink.querySelectorAll("[data-passage]")){
    const r=p.getBoundingClientRect();
    if(r.bottom>top)return {index:Number(p.dataset.passage),fraction:Math.max(0,Math.min(1,(top-r.top)/Math.max(1,r.height)))};
  }
  return null;
}
