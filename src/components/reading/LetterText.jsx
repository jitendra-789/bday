import { memo } from "react";
import C from "../../data/keepsakeContent";

// One source for the typewriter, accessible text and uninterrupted reader.
// A pasted block with blank lines works just like separate array entries.
const paragraphs=[C.letter.paragraphs].flat().flatMap(p=>p.replace(/\r\n?/g,"\n").split(/\n[ \t]*\n+/)).map(p=>p.trim()).filter(Boolean);
const parts=[C.letter.salutation,...paragraphs,C.letter.closing];
export const letterText=parts.join("\n\n");
let offset=0;
const passages=parts.map((text,i)=>{
  const start=offset;offset+=text.length+2;
  return {start,text,style:i===0?"salutation":i===parts.length-1?"signature":"paragraph"};
});
const Passage=memo(function Passage({index,style,text,cursor}){
  return <p data-passage={index} className={`letter-${style}`}>{text}{cursor&&<i className="type-cursor"/>}</p>;
});
export default memo(function LetterText({length=letterText.length,typing=false}){
  const nodes=[];
  for(let i=0;i<passages.length;i++){
    const p=passages[i];if(p.start>length)break;
    const count=length-p.start;
    nodes.push(<Passage key={i} index={i} style={p.style} text={count>=p.text.length?p.text:p.text.slice(0,count)}
      cursor={typing&&length<letterText.length&&length<(passages[i+1]?.start??Infinity)}/>);
  }
  return nodes;
});
