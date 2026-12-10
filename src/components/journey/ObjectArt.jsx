import { Star } from "../Ornaments";
import C from "../../data/keepsakeContent";

export function Envelope() {
  return <span className="paper-envelope" aria-hidden="true">
    <i className="envelope-sheet"><span/><span/><span/></i>
    <i className="envelope-pocket"/><i className="envelope-flap"/>
    <i className="envelope-seal"><Star size={10}/></i>
    <small>{C.theatre.envelopeMonogram}</small>
  </span>;
}
export function RitualHint({children,id}) {
  return <p id={id} className="ritual-hint"><Star size={9}/><span>{children}</span></p>;
}
