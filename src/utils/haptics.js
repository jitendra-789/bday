const key="nocturne:touch-feedback";
const listeners=new Set();
let enabled=true,last=-Infinity;
try{const saved=localStorage.getItem(key);enabled=saved===null?!matchMedia("(prefers-reduced-motion: reduce)").matches:saved==="true";}catch{}
const patterns={tap:9,star:12,bloom:15,travel:[12,32,15],open:[16,34,20],decode:[12,32,12,35,20],wish:[20,38,24]};

export const getTouchFeedback=()=>enabled;
export const subscribeTouchFeedback=fn=>{listeners.add(fn);return()=>listeners.delete(fn);};
export function feedbackSupport(){
  if(typeof navigator.vibrate==="function")return "vibration";
  return "switch" in document.createElement("input")?"switches":"visual";
}
export function setTouchFeedback(value){
  enabled=Boolean(value);
  try{localStorage.setItem(key,String(enabled));if(!enabled)navigator.vibrate?.(0);}catch{}
  listeners.forEach(fn=>fn());
  if(enabled)feel("tap");
}
// Called only for deliberate input, never from an automatic story cue.
// iOS switch feedback is delivered by the real, directly tapped control.
export function feel(kind="tap"){
  if(!enabled||document.hidden||typeof navigator.vibrate!=="function")return false;
  const now=performance.now();
  if(now-last<75)return false;
  last=now;
  try{return navigator.vibrate(patterns[kind]||patterns.tap);}catch{return false;}
}
