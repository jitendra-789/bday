import { memo, useLayoutEffect, useRef } from "react";
import { animate, useMotionValue } from "framer-motion";
import C from "../../data/keepsakeContent";
import { bindFlowerPainting, stemLength } from "./flowerPoses";

const activate=fn=>({onClick:fn,onKeyDown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.currentTarget.dispatchEvent(new MouseEvent("click",{bubbles:true}));}}});
function Tulip({type}) {
  const p=type==="black"?"plum":type==="secret"?"starlight":"rose";
  const stroke=type==="black"?"#a06a8a":type==="secret"?"#f2dba2":"#f9c1c8";
  return <g strokeLinejoin="round">
    <path d="M-25-25Q-11-17-10-39Q-2-32 5-30L14-43Q18-26 27-28Q37 4 12 19Q0 27-11 19Q-31 10-25-25Z" fill={`url(#${p}-dark)`} stroke={stroke} strokeWidth=".6"/>
    <path d="M-15-31Q-6-43 0-42Q2-27 15-17Q24-3 7 16Q-10 20-18 4Z" fill={`url(#${p})`}/>
    <path className="petal-left" d="M-31-32Q-27-19-17-18Q3-11 4 21Q-12 23-23 11Q-36-4-31-32Z" fill={`url(#${p})`} stroke={stroke} strokeWidth=".8"/>
    <path className="petal-right" d="M29-36Q25-22 14-17Q-4-13-5 19Q10 25 23 9Q33-4 29-36Z" fill={`url(#${p})`} stroke={stroke} strokeWidth=".75"/>
    <path d="M-27-23Q-20-6-6 14M25-28Q20-10 3 13M-22-13Q-19 5-9 15" stroke={stroke} strokeWidth=".8" opacity=".48" fill="none"/>
    <path d="M-3 21q5-4 11-2l-5 7Z" fill="#576d48"/>
  </g>;
}
function Moonflower() {
  return <g>
    {[0,72,144,216,288].map(deg=><g key={deg} transform={`rotate(${deg})`}>
      <path d="M0 4Q-15-3-17-14Q-11-24 0-35Q1-19 11-16Q15-7 0 4Z" fill="url(#moon-petal)" stroke="#c6c9c0" strokeWidth=".65"/>
      <path d="M-1 1Q-4-11-1-27m-1 23-8-11m9 8 5-5" fill="none" stroke="#a4b3a2" strokeWidth=".7" opacity=".7"/>
    </g>)}
    <circle r="4" fill="#e8d69d"/>{[0,60,120,180,240,300].map(a=><g key={a} transform={`rotate(${a})`}><path d="M0 1Q3-6 1-9" stroke="#b49c58" fill="none"/><ellipse cy="-9" rx="1.5" ry="2.7" fill="#ecd389"/></g>)}
  </g>;
}
function ForgetMeNots() {
  return <g>{[[-18,-6,1],[-6,-21,.85],[10,-12,1.05],[22,-26,.7],[18,7,.85],[-8,12,.85],[0,0,.8]].map(([x,y,s],i)=>
    <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M0 0Q${-x/2} 11 ${-x} ${27-y}`} fill="none" stroke="#647859" strokeWidth="1"/>
      {[0,72,144,216,288].map(a=><ellipse key={a} cy="-4.8" rx="4.3" ry="5.5" transform={`rotate(${a})`} fill="url(#blue-petal)"/>)}
      <circle r="2.7" fill="#ddbc6a"/><circle r="1" fill="#7c6345"/>
    </g>)}</g>;
}
function Lily(){
  return <g strokeLinejoin="round">
    {[-48,72,192,12,132,252].map((deg,i)=><g key={deg} transform={`rotate(${deg}) scale(${i<3?.87:1} 1)`}>
      <path d="M-2 6C-5-5-20-14-17-28c1-8 9-13 13-20-1 14 16 17 16 30C12-8 4 1-2 6Z" fill="url(#silk-lily)" stroke="#d7bfaf" strokeWidth=".75"/>
      <path d="M-2 3C1-8-10-21-5-38m3 24-9-11m9 16 7-12" stroke="#b18b8d" strokeWidth=".65" opacity=".62" fill="none"/>
      {[[0,-7],[-4,-12],[2,-13],[-6,-17]].map(([x,y])=><ellipse key={y} cx={x} cy={y} rx=".8" ry="1.4" fill="#a87377" opacity=".74"/>)}
    </g>)}
    {[-53,-26,1,30,53].map(a=><g key={a} transform={`rotate(${a})`}><path d="M0 4Q-1-7 2-15" stroke="#ac945f" strokeWidth="1.2" fill="none"/><ellipse cx="2" cy="-15" rx="1.7" ry="3.2" fill="#a76845" transform="rotate(16 2 -15)"/></g>)}
  </g>;
}
function Sunflower(){
  return <g strokeLinejoin="round">
    {[0,1].map(layer=><g key={layer} transform={`rotate(${layer*8}) scale(${layer?.85:1})`}>
      {Array.from({length:19},(_,i)=><g key={i} transform={`rotate(${i*360/19})`}>
        <path d={`M-4-8Q-13-22 ${i%2?-4:-7} -33Q-1-38 1 ${-43-i%3}Q4-36 7-30Q12-18 4-8Z`}
          fill={`url(#sun-${layer})`} stroke="#bf924c" strokeWidth=".65"/>
        <path d="M0-11Q3-22 0-35" stroke="#a6793f" strokeWidth=".65" fill="none" opacity=".57"/>
      </g>)}
    </g>)}
    <circle r="15.7" fill="url(#sun-heart)" stroke="#84633d" strokeWidth="1.3"/>
    {Array.from({length:56},(_,i)=>{const a=i*2.39996,r=1.78*Math.sqrt(i);
      return <ellipse key={i} cx={r*Math.cos(a)} cy={r*Math.sin(a)} rx=".88" ry="1.06" fill={i%3?"#b09158":"#5a4639"}/>;})}
  </g>;
}
function Sprig({type}){
  const broad=type==="sunflower",twig=type==="blue";
  return <g>
    <path d={`M0 1C8-52-8-109 0 ${-stemLength+6}`} stroke={broad?"#67794c":twig?"#718266":"#768663"} strokeWidth={broad?4.3:twig?2.2:3.2} fill="none" strokeLinecap="round"/>
    <path d={broad?"M2-55Q-22-98-48-90q1 12 6 17l-1 4 9 6 2 4q16 6 36 4Z":"M2-37C-20-69-36-93-31-120c17 33 37 45 33 83Z"} fill="url(#eucalypt)" stroke="#87967a" strokeWidth=".65"/>
    <path d={broad?"M0-95Q17-129 41-123l-3 12-7 6 1 3-9 4q-8 4-23 3Z":"M0-79Q24-123 28-145c7 28-4 50-28 66Z"} fill="url(#eucalypt)" stroke="#829079" strokeWidth=".65"/>
    <path d={broad?"M1-55q-21-20-42-30m40-9q19-13 34-24":"M1-39q-16-40-28-65m27 24q19-28 26-52"} stroke="#afb49a" opacity=".56" fill="none" strokeWidth=".7"/>
  </g>;
}
function Eucalyptus({x,y,angle,scale=1}) {
  return <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
    <path d="M1 105Q-7 59 1 0" fill="none" stroke="#78846c" strokeWidth="1.7"/>
    {[0,1,2,3,4,5].map(i=><g key={i} transform={`translate(${-3*Math.sin(i)} ${8+i*14})`}>
      <path d={`M0 6C-8 4 ${-16-i} -3 -13 -12Q-3-17 0 4`} fill="url(#eucalypt)" stroke="#859180" strokeWidth=".45"/>
      <path d="M0 12C9 10 21 3 16-6Q6-12 0 12" fill="url(#eucalypt)" transform="rotate(10)"/>
      <path d="M-1 5l-10-13m12 20L13 0" fill="none" stroke="#a7b19c" strokeWidth=".55" opacity=".52"/>
    </g>)}
  </g>;
}
function Breath({x,y,scale=1,angle=0}) {
  return <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} stroke="#b4a789" strokeWidth=".85">
    <path d="M0 103Q6 65 0 2m3 73-24-26m23-7L-11 22m14 38 21-30m-22-2L16 9" fill="none"/>
    {[[0,4],[-11,22],[16,9],[-22,48],[25,30],[5,59]].map(([a,b],j)=><g key={j} transform={`translate(${a} ${b})`}>
      {[[-4,1],[3,-4],[7,3],[-1,6],[-6,-5]].map(([i,k],n)=><g key={n}><path d={`M0 7l${i} ${k-7}`} fill="none"/><circle cx={i} cy={k} r={2+(n%2)*.7} fill={n%2?"#dfd9c9":"#f2e6ca"} strokeWidth=".5"/></g>)}
    </g>)}
  </g>;
}
export default function AnimatedBouquet({arrangement,selected,onSelect,unlocked,ribbon,picking,complete,active,replay,assembled,artLabel,photo,onAssembly}) {
  const ids=C.garden.pickingOrder;
  const art=useRef(null),reveal=useMotionValue(0),version=useRef(""),interactive=complete&&assembled;
  useLayoutEffect(()=>{
    const svg=art.current,mq=matchMedia("(prefers-reduced-motion: reduce)");
    const paint=bindFlowerPainting(svg,arrangement);
    const draw=()=>paint(mq.matches?Math.round(picking.get()):picking.get(),reveal.get());
    draw();const unpick=picking.on("change",draw),unfold=reveal.on("change",draw);
    mq.addEventListener("change",draw);
    return()=>{unpick();unfold();mq.removeEventListener("change",draw);};
  },[arrangement,unlocked,picking,reveal,ids]);
  useLayoutEffect(()=>{
    const key=`${arrangement}:${replay}:${unlocked}`;
    if(!complete||version.current!==key){reveal.set(0);onAssembly(false);version.current=key;}
    if(!complete||!active||reveal.get()>=1)return;
    const mq=matchMedia("(prefers-reduced-motion: reduce)");
    const finish=()=>{reveal.set(1);onAssembly(true);};
    if(mq.matches){finish();return;}
    const run=animate(reveal,1,{duration:2.45*(1-reveal.get()),ease:"linear",onComplete:finish});
    const calm=()=>{if(mq.matches){run.stop();finish();}};
    mq.addEventListener("change",calm);
    return()=>{run.stop();mq.removeEventListener("change",calm);};
  },[complete,active,replay,arrangement,unlocked,onAssembly,reveal]);
  return <BouquetDrawing art={art} unlocked={unlocked} interactive={interactive} selected={selected} onSelect={onSelect} ribbon={ribbon} artLabel={artLabel} photo={photo}/>;
}

// The print and the live garden share the actual flower paths and final poses.
export function BouquetDrawing({art,unlocked,interactive=false,selected,onSelect,ribbon,artLabel,photo}){
  const ids=C.garden.pickingOrder,blooms=unlocked?[...ids,"secret"]:ids;
  return <svg ref={art} className="bouquet-art" viewBox="12 3 376 421" role={interactive?"group":"img"} aria-label={artLabel}>
    <defs>
      {[["plum",["#260e29","#6c3556","#401b3c","#1d0b23"]],["rose",["#914a66","#f6b4bf","#e793ac","#a65478"]],["starlight",["#6b5037","#f5d591","#b48c50","#4b3042"]]].map(([id,colors])=><g key={id}>
        <linearGradient id={id} x1="0" y1=".7" x2="1" y2=".2" gradientUnits="objectBoundingBox">{colors.map((c,i)=><stop key={c} offset={i/3} stopColor={c}/>)}</linearGradient>
        <linearGradient id={`${id}-dark`}><stop stopColor={colors[3]}/><stop offset=".55" stopColor={colors[2]}/><stop offset="1" stopColor={colors[0]}/></linearGradient>
      </g>)}
      <linearGradient id="moon-petal" x2=".6" y2="1"><stop stopColor="#fff4dc"/><stop offset=".5" stopColor="#e4e5d7"/><stop offset="1" stopColor="#a0ad9d"/></linearGradient>
      <linearGradient id="blue-petal" x2="1" y2="1"><stop stopColor="#cabddd"/><stop offset=".65" stopColor="#8c94be"/><stop offset="1" stopColor="#595c87"/></linearGradient>
      <linearGradient id="silk-lily" x2=".75" y2="1"><stop stopColor="#fff3dc"/><stop offset=".42" stopColor="#ebded5"/><stop offset=".7" stopColor="#e5c8c6"/><stop offset="1" stopColor="#ba9197"/></linearGradient>
      <linearGradient id="sun-0" x2="1" y2=".8"><stop stopColor="#a97839"/><stop offset=".47" stopColor="#d4a04c"/><stop offset="1" stopColor="#b7823e"/></linearGradient>
      <linearGradient id="sun-1" x2=".85" y2="1"><stop stopColor="#ffe1a0"/><stop offset=".5" stopColor="#efc56e"/><stop offset="1" stopColor="#bf8742"/></linearGradient>
      <radialGradient id="sun-heart"><stop stopColor="#493438"/><stop offset=".65" stopColor="#70503c"/><stop offset="1" stopColor="#a98348"/></radialGradient>
      <linearGradient id="eucalypt" x2=".9" y2="1"><stop stopColor="#879a86"/><stop offset=".5" stopColor="#536f61"/><stop offset="1" stopColor="#324b41"/></linearGradient>
      <linearGradient id="wrap" x2="1" y2=".3"><stop stopColor="#111320"/><stop offset=".25" stopColor="#353143"/><stop offset=".63" stopColor="#171823"/><stop offset="1" stopColor="#3c3241"/></linearGradient>
      <linearGradient id="front-wrap" x2="1" y2=".4"><stop stopColor="#3a3040"/><stop offset=".2" stopColor="#24222f"/><stop offset=".65" stopColor="#10141e"/><stop offset="1" stopColor="#46404c"/></linearGradient>
      <linearGradient id="ribbon" x2=".8" y2="1"><stop stopColor="#77515b"/><stop offset=".32" stopColor="#d4aaa0"/><stop offset=".52" stopColor="#986e73"/><stop offset=".8" stopColor="#cda8a1"/><stop offset="1" stopColor="#65434e"/></linearGradient>
      <linearGradient id="giftpaper" x2="1" y2="1"><stop stopColor="#e0cd9d"/><stop offset="1" stopColor="#b9a179"/></linearGradient>
      <radialGradient id="bloom-aura"><stop offset=".32" stopColor="#f1ce94" stopOpacity=".34"/><stop offset="1" stopColor="#f1ce94" stopOpacity="0"/></radialGradient>
    </defs>
    <g className="bouquet-sway">
      <g className="stem-rest" aria-hidden="true" fill="none" stroke="#c9ab7c">
        <path d="M246 346q32 29 80 24 24-2 39-15" strokeWidth=".8" opacity=".65"/><path d="M247 352q54 39 117 9" strokeWidth=".6" strokeDasharray="1 4" opacity=".5"/>
        <path d="m314 369 4 5 5-5-5 2Z" fill="#d1b788" strokeWidth=".45"/>
      </g>
      <g className="wrap-back"><path d="M54 146l66 23 27-28 58 49 54-44 34 16 55-14-70 122-63 129-50-97Z" fill="url(#wrap)" stroke="#ad9772" strokeWidth="1.1"/>
      <path d="m55 147 109 70-44-48m228-21-104 90 49-76" fill="#5d4b58" opacity=".5"/></g>
      <g className="garden-greenery"><g className="bouquet-wind">
        <Eucalyptus x={76} y={103} angle={-33} scale={1.18}/><Eucalyptus x={303} y={91} angle={32}/><Eucalyptus x={178} y={40} angle={-8} scale={.85}/>
        <Eucalyptus x={325} y={167} angle={51} scale={1.04}/><Eucalyptus x={69} y={188} angle={-58} scale={.91}/>
        <Breath x={105} y={74} angle={-20} scale={.9}/><Breath x={270} y={61} angle={23} scale={.87}/>
        <Breath x={57} y={152} angle={-29} scale={.74}/><Breath x={324} y={112} angle={30} scale={.7}/>
      </g></g>
      {blooms.map((type,i)=><g key={type} className="gathering-sprig" data-flower={type}>
        <StemArt type={type}/>
        <g className="sprig-head" transform={`translate(0 ${-stemLength})`}>
          {interactive&&selected===type&&<circle cy="-9" r="56" fill="url(#bloom-aura)" pointerEvents="none"/>}
          <FlowerArt type={type}/>
          {interactive&&<circle r="34" cy="-6" fill="transparent" className="flower-hit" role="button" tabIndex="0" data-bloom={type} data-stem={i}
            aria-label={`${C.garden.flowerLabel} ${C.garden.flowers[type].name}`} data-chime="bloom" {...activate(()=>onSelect(type,i))}/>}
        </g>
      </g>)}
      {photo&&<g transform="translate(192 272) rotate(-12)" aria-hidden="true" pointerEvents="none">
        <g className="stowed-print"><rect x="-31" y="-22" width="62" height="70" rx="1.5" fill="#302834" stroke="#c3a478"/>
          <image href={photo.src} x="-28" y="-19" width="56" height="49" preserveAspectRatio="xMidYMid slice"/>
          <path d="M-18 39h15m6 0h8" stroke="#c7b89b" strokeWidth=".7"/></g>
      </g>}
      <g strokeLinejoin="round"><g className="wrap-front"><g className="paper-left">
        <path d="M58 174q55 36 113 44l46 160-30 26-32-92Z" fill="url(#front-wrap)" stroke="#9c8668" strokeWidth="1"/>
        <path d="m58 174 131 147-18-103" fill="#6b5864" opacity=".27"/>
        <path d="m64 181 116 133m1-75 15 61m-34-31 16 32" stroke="#b9a178" strokeWidth=".6" opacity=".65"/>
        </g><g className="paper-right">
        <path d="M332 173q-31 53-75 113l-49 119-26-9 12-94Z" fill="url(#wrap)" stroke="#ad9778" strokeWidth="1"/>
        <path d="m332 173-121 149 46-36" fill="#78616b" opacity=".19"/>
        <path d="m324 184-121 136" stroke="#b9a178" strokeWidth=".6" opacity=".65"/>
        </g></g><g className="ribbon-fastening"><path d="M155 301q34 16 72 0l-6 16q-31 13-60-4Z" fill="url(#ribbon)" stroke="#b38f85" strokeWidth=".7"/>
        <g className="tugged-ribbon">
          <path className="ribbon-ends" d="M190 313q-24 16-55 30 16 2 23 0l-3 10q24-10 44-39m1-1q35 15 49 42l2-13 11 3q-22-27-60-38" fill="url(#ribbon)"/>
          <g className="ribbon-loops"><path d="M194 308q-22-35-43-25-14 9-2 22 15 14 47 8m5-6q23-32 44-25 13 10 2 22-13 14-46 8" fill="url(#ribbon)" stroke="#c09a94" strokeWidth=".85"/>
          <path d="M191 309q-26-21-39-17 12 13 39 17m13-2q22-18 36-16-7 13-36 16" fill="#6a4554"/></g>
          <path d="M191 303q8-4 13 2l-1 12q-9 2-13-4Z" fill="url(#ribbon)"/>
        </g>
        </g>
        {interactive&&<rect x="144" y="279" width="98" height="54" rx="20" fill="transparent" role="button" tabIndex="0"
          aria-label={C.theatre.ribbonAction} aria-describedby="ribbon-invitation" className="ribbon-grip ritual-target" {...ribbon}/>}
      </g>
      <g className="tag-settling" pointerEvents={interactive?"auto":"none"}><g className="gift-tag" {...(interactive?{role:"button",tabIndex:0,"aria-label":C.garden.tagTitle,"data-chime":"bloom",...activate(()=>onSelect("tag"))}:{})}>
        <path d="M205 311q41-1 38 24" stroke="#cfb280" fill="none"/>
        <g transform="translate(244 338) rotate(15)"><path d="m-20-8 9-8h40v39h-49Z" fill="url(#giftpaper)" stroke="#d6bd90"/>
          <circle cx="-12" cy="-8" r="2" fill="#584c3d"/><text x="7" y="2" textAnchor="middle" fill="#514033" fontFamily="Cormorant Garamond,serif" fontStyle="italic" fontSize="13">{C.garden.tag}</text>
          <text x="6" y="14" textAnchor="middle" fill="#614e3e" fontSize="6.9" letterSpacing="1.2">{C.garden.tagDate.toUpperCase()}</text>
        </g>
      </g></g>
    </g>
  </svg>;
}
const StemArt=memo(Sprig);
const FlowerArt=memo(function FlowerArt({type}){
  return type==="lily"?<Lily/>:type==="sunflower"?<Sunflower/>:type==="white"?<Moonflower/>:type==="blue"?<ForgetMeNots/>:<Tulip type={type}/>;
});
