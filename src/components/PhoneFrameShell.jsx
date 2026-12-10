import { useLayoutEffect, useState } from "react";
import { Heart, Wifi } from "lucide-react";
import C from "../data/keepsakeContent";
import { BrandMark, Star } from "./Ornaments";
import { usePlayer } from "../utils/moonlightPlayer";

function PreviewIsland(){
  const {playing}=usePlayer();
  return <i className={`dynamic-island ${playing?"preview-playing":""}`}>{playing&&<>
    <img src="/icon-192.png" alt=""/><span className="island-wave"><b/><b/><b/><b/></span></>}</i>;
}

function DesktopSky() {
  return <div className="desktop-sky" aria-hidden="true">
    <svg className="sky-chart" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" fill="none">
      <g stroke="#c6ae85" strokeWidth=".7" opacity=".34">
        <path d="m113 182 52-34 71 13 31-42 49 17"/><path d="m1226 116 44 55 68-26 46 47 60-31 32-64"/>
        <path d="m274 740 34-34 58 18 41-31" opacity=".4"/>
        <path d="M-250 719C123 239 756-164 1477-175" strokeDasharray="2 9" opacity=".36"/>
      </g>
      {[[113,182],[165,148],[236,161],[267,119],[316,136],[1226,116],[1270,171],[1338,145],[1384,192],[1444,161],[1476,97]].map(([x,y],i)=>
        <g key={i} transform={`translate(${x} ${y})`} fill="#e6d4ae" opacity={i%3===0?".9":".6"}>
          <circle r={i%3===0?2.5:1.7}/>{i%3===0&&<path d="m0-7 1.1 5.9L7 0 1.1 1.1 0 7l-1.1-5.9L-7 0l5.9-1.1Z"/>}
        </g>)}
    </svg>
    <span className="ambient-glow"/>
  </div>;
}
// A marginal constellation gradually becomes a tulip as places are visited.
// It is scenery, not a second set of navigation controls.
function SkyFlower({visited}) {
  const lines=[
    [[48,124],[72,98],[91,112]],
    [[91,112],[112,76],[130,111],[159,86],[158,134],[140,157],[115,166],[85,154],[65,135],[48,124]],
    [[115,166],[120,190],[116,220],[105,248],[95,273]],
    [[116,220],[84,211],[58,176],[86,186],[107,201],[116,220]],
    [[106,247],[138,232],[161,194],[134,208],[117,229],[106,247]],
  ];
  return <svg className="sky-flower desktop-only" viewBox="0 0 218 330" aria-hidden="true">
    <g stroke="#bba47f" fill="none"><ellipse cx="111" cy="169" rx="90" ry="132" transform="rotate(24 111 169)" strokeWidth=".5" opacity=".22" strokeDasharray="1 6"/>
      <path d="M31 182q-6-39 11-70m142 70q1 36-20 65" strokeWidth=".65" opacity=".3"/></g>
    {lines.map((points,i)=><g key={i} opacity={(visited&(1<<i)) ? .85 : .14}>
      <polyline points={points.map(p=>p.join(",")).join(" ")} fill="none" stroke="#c4aa7e" strokeWidth=".85"/>
      {points.map(([x,y],j)=><g key={j} transform={`translate(${x} ${y})`} fill={i===4?"#c8ceaf":"#e5cfa5"}><circle r={j%2?1.4:2}/>
        {j%3===0&&<path d="m0-5 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/>}</g>)}
    </g>)}
  </svg>;
}
export default function PhoneFrameShell({act,visited,modalOpen,phase,prelude,children,framed,installed}) {
  const [scale,setScale]=useState(1);
  const [canFrame,setCanFrame]=useState(()=>matchMedia("(min-width:761px) and (min-height:540px)").matches);
  useLayoutEffect(()=>{
    function resize(){setCanFrame(innerWidth>=761&&innerHeight>=540);setScale(Math.max(.3,Math.min(1,(window.innerHeight-(innerWidth<780?34:76))/932,(innerWidth-32)/430)));}
    resize();addEventListener("resize",resize);
    return()=>removeEventListener("resize",resize);
  },[]);
  return <div className={`keepsake-world ${framed&&canFrame&&!installed?"framed-edition":"open-edition"} ${installed?"standalone-edition":""} sky-${phase} atmosphere-${act}`}>
    <DesktopSky/>
    <header className="edition-header desktop-only" inert={modalOpen||phase!=="story"||undefined}>
      <div className="brand-lockup"><BrandMark/><span>{C.edition.brand}</span><b/><small>{C.edition.imprint}</small></div>
      <span className="edition-badge"><Star size={10}/>{C.edition.badge}</span>
    </header>
    <main className="universe-layout" inert={phase!=="story"||undefined} aria-hidden={phase!=="story"||undefined}
      style={{"--phone-scale":scale,"--device-w":`${430*scale}px`,"--device-h":`${932*scale}px`}}>
      <aside className="evening-dedication desktop-only">
        <p>{C.edition.description}</p><small>{C.meta.date}</small>
        <span className="caption-ornament"><i/><Star size={8}/><i/></span>
      </aside>
      <div className="phone-space">
        <div className="phone-device">
          <div className="device-buttons" aria-hidden="true"><i/><i/><i/><i/></div>
          <div className={`phone-screen screen-act-${act+1}`}>
            <div className="device-status" aria-hidden="true">
              <span>{C.meta.time}</span><PreviewIsland/><div className="status-symbols">
                <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx=".8"/><rect x="5" y="6" width="3" height="6" rx=".8"/><rect x="10" y="3" width="3" height="9" rx=".8"/><rect x="15" width="3" height="12" rx=".8"/></svg>
                <Wifi size={15} strokeWidth={2.7}/><i className="battery"/>
              </div>
            </div>
            {children}
            <div className="home-indicator" aria-hidden="true"/>
          </div>
        </div>
      </div>
      <SkyFlower visited={visited}/>
    </main>
    {prelude}
    <footer className="edition-footer desktop-only"><span><i/>{C.edition.footer}<b> / </b>{C.edition.series}</span><span><Heart size={12}/>{C.edition.signature}</span></footer>
  </div>;
}
