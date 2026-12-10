import { Share, SquarePlus, Check, Bookmark } from "lucide-react";
import C from "../data/keepsakeContent";
import Modal from "./Modal";
import { Ornament, Star } from "./Ornaments";

export function KeepsakeCard({onBack,onSave,onExport}) {
  return <div className="card-stop"><article aria-label={C.finale.openCard} className="birthday-inscription">
    <div className="birthday-card">
      <i className="card-corner tl"/><i className="card-corner tr"/><i className="card-corner bl"/><i className="card-corner br"/>
      <div className="card-moon"><img src={C.birthMoon.image} alt={C.birthMoon.alt}/><Star size={18}/></div>
      <div className="card-words">
        <p className="eyebrow">{C.finale.cardEyebrow}</p>
        <h2>{C.finale.birthday}</h2><Ornament/>
        <p className="birthday-message">{C.finale.cardMessage}</p>
        <p className="card-signature">{C.finale.cardSignature}</p>
      </div>
    </div>
    <div className="souvenir-actions card-actions"><button className="gold-button" onClick={e=>onExport(e.currentTarget)}><Bookmark size={15}/>{C.postcard.open}</button></div>
    <button className="text-button" onClick={e=>onSave(e.currentTarget)}><SquarePlus size={15}/>{C.finale.save}</button>
    <button className="return-to-sky" onClick={onBack}>{C.flow.backToSky}</button>
  </article></div>;
}
export function InstallGuide({onClose,forView=false}) {
  const installed=window.matchMedia("(display-mode: standalone)").matches||navigator.standalone;
  const appleMobile=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  const icons=[Share,SquarePlus,Check];
  return <Modal title={forView?C.fullView.title:C.finale.installTitle} eyebrow={C.edition.eyebrow} onClose={onClose} className="install-modal">
    <img className="app-icon-preview" src="/apple-touch-icon.png" alt=""/>
    {forView&&!installed&&<p className="modal-description">{appleMobile?C.fullView.safari:C.fullView.browser}</p>}
    <p className="modal-description">{installed?C.finale.installed:C.finale.installIntro}</p>
    {!installed&&<ol className="install-steps">{C.finale.installSteps.map((s,i)=>{const Icon=icons[i];return <li key={s}><span><Icon size={19} strokeWidth={1.5}/></span>{s}</li>;})}</ol>}
    <button className="gold-button" onClick={onClose}>{C.finale.installDone}</button>
  </Modal>;
}
