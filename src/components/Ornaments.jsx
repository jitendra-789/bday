import React from "react";

export function Star({size=14,...props}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}><path d="M12 0c1.35 8.8 3.2 10.65 12 12-8.8 1.35-10.65 3.2-12 12C10.65 15.2 8.8 13.35 0 12c8.8-1.35 10.65-3.2 12-12Z"/></svg>;
}
export function BrandMark({size=40}) {
  return <svg width={size} height={size} viewBox="0 0 50 50" fill="none" aria-hidden="true" className="brand-mark">
    <circle cx="25" cy="25" r="23" stroke="currentColor" strokeWidth=".6" opacity=".55"/>
    <circle cx="25" cy="25" r="19.5" stroke="currentColor" strokeWidth=".5" strokeDasharray="1 3" opacity=".45"/>
    <path d="M31.6 10.8a16.1 16.1 0 1 0 6.1 23.7A16.3 16.3 0 0 1 31.6 10.8Z" fill="currentColor"/>
    <path d="m35.5 11.9 1.1 4.8 4.6 1.1-4.6 1.2-1.1 4.8-1.2-4.8-4.6-1.2 4.6-1.1Z" fill="currentColor"/>
    <circle cx="27.2" cy="25.3" r="1" fill="currentColor"/>
  </svg>;
}
export function Ornament({className=""}) {
  return <div aria-hidden="true" className={`ornament ${className}`}><span/><i/><Star size={10}/><i/><span/></div>;
}
