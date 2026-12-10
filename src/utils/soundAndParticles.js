import { feel } from "./haptics";
// One audio graph for both music and chimes. GainNodes also work on iOS,
// where changing HTMLMediaElement.volume is not a reliable crossfade.
let context;
let master;
let muted = readLocal("nocturne:muted", false);
const muteSubscribers = new Set();

export function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
export function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Private browsing. */ }
}
export function unlockAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  try {
    if (!context) {
      context = new Context();
      master = context.createGain();
      master.gain.value = muted ? 0 : .72;
      master.connect(context.destination);
    }
    if (context.state === "suspended" || context.state === "interrupted") context.resume().catch(() => {});
    return { context, master };
  } catch { return null; }
}
export const getMuted = () => muted;
export const subscribeMute = fn => { muteSubscribers.add(fn); return () => muteSubscribers.delete(fn); };
export function toggleMute() {
  const graph = unlockAudio();
  muted = !muted;
  writeLocal("nocturne:muted", muted);
  if (graph) master.gain.setTargetAtTime(muted ? 0 : .72, context.currentTime, .035);
  muteSubscribers.forEach(fn => fn());
}
export function chime(kind = "tap") {
  const graph = unlockAudio();
  if (!graph || muted) return;
  const chords = { tap: [783.99], bloom: [523.25, 783.99], star: [659.25, 987.77],
    wish: [523.25,659.25,783.99,1046.5], decode: [587.33,739.99,880], open: [392,493.88,587.33,783.99] };
  const notes = chords[kind] || chords.tap;
  notes.forEach((f, i) => {
    const t = context.currentTime + .008 + i*.075;
    const len = kind === "tap" ? .48 : 1.4;
    [1, 2.002].forEach((harmonic, j) => {
      const oscillator = context.createOscillator(), gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = f*harmonic;
      gain.gain.setValueAtTime(.00001, t);
      gain.gain.exponentialRampToValueAtTime(j ? .007 : .028, t+.012);
      gain.gain.exponentialRampToValueAtTime(.00001, t+len/(j+1));
      oscillator.connect(gain).connect(master);
      oscillator.start(t); oscillator.stop(t+len+.03);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    });
  });
}

export function burstAt(x, y, kind = "tap", touched = true) {
  if(touched)feel(kind);
  window.dispatchEvent(new CustomEvent("nocturne:spark", { detail: { x, y, kind } }));
  chime(kind);
}
export function onMeaningfulTap(event) {
  const el = event.target.closest?.("button, [role=button]");
  if (!el || el.disabled || el.dataset.silent !== undefined) return;
  const rect = el.getBoundingClientRect();
  burstAt(event.detail ? event.clientX : rect.x + rect.width/2,
    event.detail ? event.clientY : rect.y + rect.height/2, el.dataset.chime || "tap",event.isTrusted);
}
// The overlay uses viewport coordinates, independently of the scaled bezel.
export function mountParticleCanvas(canvas) {
  const ctx = canvas.getContext("2d");
  let particles = [], pulses = [], frame = 0, last = 0,w=0,h=0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const glow=document.createElement("canvas");glow.width=glow.height=48;
  const brush=glow.getContext("2d"),gradient=brush.createRadialGradient(24,24,0,24,24,24);
  gradient.addColorStop(0,"#f1c482");gradient.addColorStop(1,"#f1c48200");brush.fillStyle=gradient;brush.fillRect(0,0,48,48);
  const size = () => {
    w=innerWidth;h=innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1100000/Math.max(1,w*h)));
    canvas.width = w*dpr; canvas.height = h*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
  };
  size();
  function draw(t) {
    // A frame timestamp may precede a gesture processed in the same frame.
    const dt = Math.max(0, Math.min((t-last)/1000 || .016, .04)); last=t;
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation="screen";
    pulses=pulses.filter(p => (p.age+=dt)<.66);
    for (const p of pulses) {
      const r=(30+p.age*115)*(p.strong?1.65:1);
      ctx.globalAlpha=.16*(1-p.age/.66);ctx.drawImage(glow,p.x-r,p.y-r,r*2,r*2);
    }
    particles=particles.filter(p => (p.age+=dt)<p.life);
    for(const p of particles) {
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.975;p.vy=p.vy*.975+22*dt;
      ctx.globalAlpha=(1-p.age/p.life)**1.4;ctx.fillStyle=p.color;
      ctx.beginPath();ctx.arc(p.x,p.y,p.r*(1-.65*p.age/p.life),0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
    frame=particles.length||pulses.length?requestAnimationFrame(draw):0;
  }
  function onSpark({detail:{x,y,kind}}) {
    const strong=kind!=="tap", count=reduced.matches?0:strong?26:12;
    pulses.push({x,y,age:0,strong});
    for(let i=0;i<count;i++) {
      const a=i/count*Math.PI*2+Math.random()*.35, speed=(35+Math.random()*80)*(strong?1.4:1);
      particles.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,age:0,life:.4+Math.random()*.6,
        r:.7+Math.random()*1.25,color:i%4===0?"#eda6b7":"#f4d89b"});
    }
    if(particles.length>110)particles.splice(0,particles.length-110);
    if(pulses.length>10)pulses.shift();
    if(!frame) {last=performance.now();frame=requestAnimationFrame(draw);}
  }
  addEventListener("resize",size);addEventListener("nocturne:spark",onSpark);
  return () => {cancelAnimationFrame(frame);removeEventListener("resize",size);removeEventListener("nocturne:spark",onSpark);};
}
