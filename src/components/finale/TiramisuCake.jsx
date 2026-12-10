import {useId} from "react";

export default function TiramisuCake({lit}){
  const id=useId();
  const paint=name=>`url(#${id}-${name})`;
  return <svg viewBox="0 0 340 208" className="cake-art" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-cocoa`} x2=".72" y2="1">
        <stop stopColor="#634035"/><stop offset=".37" stopColor="#935a40"/><stop offset="1" stopColor="#4d2a20"/>
      </linearGradient>
      <linearGradient id={`${id}-cream`} x2=".84" y2=".26">
        <stop stopColor="#c6a17b"/><stop offset=".32" stopColor="#fff0cf"/><stop offset=".7" stopColor="#dbb890"/><stop offset="1" stopColor="#a17e60"/>
      </linearGradient>
      <linearGradient id={`${id}-sponge`} x2=".32" y2="1">
        <stop stopColor="#ba8055"/><stop offset=".48" stopColor="#885337"/><stop offset="1" stopColor="#68412d"/>
      </linearGradient>
      <linearGradient id={`${id}-gold`} x2="1" y2=".4">
        <stop stopColor="#70533e"/><stop offset=".22" stopColor="#d8b787"/><stop offset=".48" stopColor="#f1d6a0"/><stop offset="1" stopColor="#8a6646"/>
      </linearGradient>
      <linearGradient id={`${id}-candle`} x2="1" y2=".22">
        <stop stopColor="#a98873"/><stop offset=".35" stopColor="#ffebc8"/><stop offset=".66" stopColor="#e9cba4"/><stop offset="1" stopColor="#987861"/>
      </linearGradient>
      <radialGradient id={`${id}-flame`}><stop stopColor="#ffd38b" stopOpacity=".46"/><stop offset="1" stopColor="#f5ae59" stopOpacity="0"/></radialGradient>
      <pattern id={`${id}-dust`} width="17" height="12" patternUnits="userSpaceOnUse">
        <path d="M2 3h1m8-1h1m-6 6h.5m9 2h.5m-13 1h.5" stroke="#321b1b" strokeWidth="1.25" strokeLinecap="round" opacity=".63"/>
        <path d="M6 3h.65m8 3h.85m-5 4h1" stroke="#f4c89a" strokeWidth=".85" strokeLinecap="round" opacity=".51"/>
      </pattern>
      <path id={`${id}-top`} d="M38 94 95 60q4-2 10-2h189q11 0 7 5l-53 35q-5 4-14 4H46q-14 0-8-8Z"/>
      <path id={`${id}-front`} d="M38 96q0 5 9 6h188q8 0 13-4v66q-5 5-13 5H47q-10 0-10-7Z"/>
      <clipPath id={`${id}-layers`}><use href={`#${id}-front`}/></clipPath>
    </defs>

    <ellipse cx="170" cy="187" rx="163" ry="15" fill="#070810" opacity=".79"/>
    <path d="M11 177q0 17 159 18t159-18v-5H11Z" fill={paint("gold")} opacity=".84"/>
    <ellipse cx="170" cy="171" rx="159" ry="19" fill="#34303c" stroke={paint("gold")} strokeWidth="1.5"/>
    <ellipse cx="170" cy="171" rx="145" ry="14" stroke="#c5a47b" opacity=".44"/>
    <ellipse cx="167" cy="167" rx="127" ry="12" fill="#1d161a" opacity=".76"/>

    {/* Continue each pale layer around the darker side face. */}
    <path d="m247 98 54-37v62q0 6-6 10l-47 31Z" fill={paint("sponge")}/>
    <path d="m247 104 54-37v15l-54 36Zm0 25 54-37v12l-54 37Zm0 22 54-37v9q0 6-6 10l-48 32Z" fill={paint("cream")}/>
    <path d="m247 98 54-37v62q0 6-6 10l-47 31Z" fill="#2a1518" opacity=".26" stroke="#472924" strokeWidth=".9"/>
    <use href={`#${id}-front`} fill={paint("sponge")}/>
    <g clipPath={paint("layers")}>
      <path d="M32 100h222v18q-40-2-77 0t-73 0-72 1Z" fill={paint("cream")}/>
      <path d="M32 128q42 2 76 0t77 0 69 1v12q-40 0-76-1t-73 1-73-1Z" fill={paint("cream")}/>
      <path d="M32 151q36 1 73-1t69 1 80 0v20H32Z" fill={paint("cream")}/>
      <path d="M34 119h219v9H34Zm0 22h219v10H34Z" fill={paint("dust")} opacity=".68"/>
      <path d="M46 114q40-1 72 0m12 0q51-2 100 0M48 136q31 2 72 0m11 1q62-2 96-1M47 158q46 2 88 0m12 1q48-2 83 0" stroke="#ffefd4" strokeLinecap="round" opacity=".43"/>
      <path d="M33 162q98 7 221-1v10H33Z" fill="#724b3e" opacity=".22"/>
    </g>
    <use href={`#${id}-front`} stroke="#e9bc9066" strokeWidth=".95"/>
    <use href={`#${id}-top`} fill={paint("cocoa")} stroke="#946953" strokeWidth="1"/>
    <use href={`#${id}-top`} fill={paint("dust")}/>
    <path d="M48 98h183q12 0 19-4l47-31" stroke="#d5a47e" opacity=".64"/>

    {/* Mascarpone rosettes and coffee beans on the cocoa-dusted top. */}
    {[52,75,98,121,144,167,190,213,236].map(x=><g key={x} transform={`translate(${x} 96)`}>
      <ellipse rx="10" ry="2.4" fill="#3b221d" opacity=".5"/>
      <path d="M-9-1Q-10-5-5-6q-1-3 3-5 3-1 4-4 6 2 5 7Q13-5 9-1 0 2-9-1Z" fill={paint("cream")}/>
      <path d="M-7-2Q4-3 7-8M-4-6q7-2 8-5" stroke="#aa8161" strokeWidth=".7" opacity=".67"/>
    </g>)}
    {[[102,79,-27],[117,71,24],[248,74,-31]].map(([x,y,r])=><g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
      <ellipse rx="7" ry="4.4" fill="#422421" stroke="#b47d58" strokeWidth=".65"/>
      <path d="M-5 .4q3-2.6 5-.5t5-.8" stroke="#d0a07a" strokeWidth=".65"/>
    </g>)}
    <path d="M226 80q6-10 15-12-6 3-6 9m-18 4q-1-6 7-11-4 5-2 9" stroke="#e0a87d" strokeLinecap="round" strokeWidth="1.3"/>

    <ellipse cx="173" cy="80" rx="13" ry="2.8" fill="#4b281f" opacity=".8"/>
    <rect x="169" y="35" width="8" height="45" rx="2.4" fill={paint("candle")}/>
    {[42,50,58,66,74].map(y=><path key={y} d={`m169 ${y} 8-4`} stroke="#c18966" strokeWidth="1.25"/>)}
    <path d="M173 36q-2-4 0-7" stroke="#56382e" strokeWidth="1.15"/>
    {lit?<><circle cx="173" cy="22" r="27" fill={paint("flame")}/>
      <g className="candle-fire">
        <path d="M173 33c-14-6-2-16 1-25 1 10 11 19-1 25Z" fill="#f6aa56"/>
        <path d="M173 32c-5-4 0-10 1-14 2 6 5 12-1 14Z" fill="#fff0b7"/>
      </g></>:<g className="candle-smoke" stroke="#d8c7bf" strokeWidth="1.8" strokeLinecap="round">
      <path d="M173 28q-10-7-3-13t-2-11"/><path d="M177 18q6-4-1-9" opacity=".42"/>
    </g>}
  </svg>;
}
