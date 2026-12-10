import { useRef } from "react";
import C from "../../data/keepsakeContent";
import useObjectRitual from "../journey/useObjectRitual";
import { RitualHint } from "../journey/ObjectArt";
import { useNightCue } from "../journey/NightScore";

function CelestialEtching() {
  return <svg viewBox="0 0 360 310" className="celestial-etching" fill="none" aria-hidden="true">
    <g transform="rotate(-25 180 153)" stroke="currentColor">
      <ellipse cx="180" cy="153" rx="126" ry="98" strokeWidth=".6" opacity=".46" strokeDasharray="1 6"/>
      <ellipse cx="180" cy="153" rx="111" ry="105" strokeWidth=".5" opacity=".24"/>
      <path d="M66 136c2-49 37-85 89-92M269 192c-15 37-51 61-93 64" strokeWidth="1" opacity=".57"/>
      <circle cx="68" cy="126" r="2.4" fill="currentColor" stroke="none"/>
      <ellipse cx="180" cy="153" rx="154" ry="57" strokeWidth=".55" opacity=".5" transform="rotate(-7 180 153)"/>
      <circle cx="317" cy="137" r="2.4" fill="currentColor" stroke="none"/>
    </g>
    <g fill="currentColor">
      <path d="m257 45 2 9 9 2-9 2-2 9-2-9-9-2 9-2Z"/>
      <path d="m67 156 1.7 7.3 7.3 1.7-7.3 1.7-1.7 7.3-1.7-7.3-7.3-1.7 7.3-1.7Z"/>
      <path d="m262 233 1.4 6.6 6.6 1.4-6.6 1.4-1.4 6.6-1.4-6.6-6.6-1.4 6.6-1.4Z"/>
      <path d="m132 23 1 4.5 4.5 1-4.5 1-1 4.5-1-4.5-4.5-1 4.5-1Z"/>
      <circle cx="92" cy="65" r="1.5"/><circle cx="294" cy="192" r="1.2"/><circle cx="114" cy="252" r="1.5"/>
    </g>
  </svg>;
}
export default function Act1MidnightGate({onNavigate,active,guided,visit}) {
  const instrument=useRef(null);
  const grow=natural=>onNavigate(1,"seed",instrument.current?.querySelector(".sleeping-seed"),natural);
  const grasp=useObjectRitual({kind:"moon",enabled:active,onComplete:()=>grow(false)});
  useNightCue(guided,visit,C.flow.pacing.moon,()=>grow(true),p=>instrument.current?.style.setProperty("--moonrise",String(p*p)));
  function stir(e){
    grasp.onPointerMove(e);
    const r=e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--orbit-x",`${((e.clientX-r.left)/r.width-.5)*13}px`);
    e.currentTarget.style.setProperty("--orbit-y",`${((e.clientY-r.top)/r.height-.5)*10}px`);
  }
  return <section className="gate-act">
    <button ref={instrument} className="moon-instrument ritual-target" {...grasp} onPointerMove={stir} aria-label={C.theatre.moonAction} aria-describedby="moon-date moon-record moon-invitation">
      <span className="moon-halo"/><CelestialEtching/>
      <span className="moon-berth" aria-hidden="true"/>
      <svg className="moon-charge" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="91" pathLength="1"/></svg>
      <i className="sleeping-seed" aria-hidden="true"/>
    </button>
    <div className="gate-copy">
      <div className="eyebrow gate-dateline"><i/><time id="moon-date" dateTime={C.birthMoon.utc}>{C.birthMoon.date}</time><i/></div>
      <p className="lunar-record" id="moon-record">{C.birthMoon.phase} · {C.birthMoon.light}</p>
      <p className="welcome-line">{C.gate.welcome}</p>
    </div>
    <div className="gate-action">
      <RitualHint id="moon-invitation">{C.theatre.moonHint}</RitualHint>
    </div>
  </section>;
}
