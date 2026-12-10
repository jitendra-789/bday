import { useLayoutEffect, useRef } from "react";
import C from "../../data/keepsakeContent";

const copy=C.celebration,TAU=Math.PI*2;
const gold=["#ffe6a2","#ffc470","#f6b065"],lilac=["#f4dfff","#d1acee","#a999e7"],blue=["#e0efff","#a9dbe9","#a1bdf0"];
// Launch time, apex, spread, palette. Fractional coordinates use the
// whole window, so the curtain never inherits the width of the story.
const score=[
  [.02,.24,.34,.17,gold],[.098,.72,.28,.16,lilac],[.16,.49,.42,.15,blue],
  [.235,.86,.43,.12,gold],[.26,.15,.25,.13,lilac],[.33,.45,.23,.21,gold],
  [.405,.29,.46,.15,blue],[.43,.69,.42,.17,lilac],[.495,.82,.24,.18,gold],[.54,.16,.38,.15,blue],
  [.61,.27,.31,.22,gold],[.635,.71,.32,.21,gold],[.665,.49,.23,.24,lilac],
];
const quietScore=[[.03,.24,.34,.17,gold],[.16,.73,.29,.18,lilac],[.29,.48,.43,.20,blue],
  [.51,.20,.36,.17,gold],[.54,.81,.36,.17,gold],[.58,.50,.24,.24,lilac]];
const clamp=n=>Math.min(1,Math.max(0,n));
const unit=n=>{const v=Math.sin(n*49.431+25.61)*43758.5453;return v-Math.floor(v);};
function prepare(entries,count){
  return entries.map(([start,x,y,r,colors],i)=>({start,x,y,r,colors,
    sparks:Array.from({length:count},(_,j)=>{
      const seed=i*count+j,angle=TAU*j/count+.1*(unit(seed)-.5);
      const distance=.58+unit(seed+1)*.42;
      return {dx:Math.cos(angle)*distance,dy:Math.sin(angle)*distance,weight:.6+unit(seed+2)*1.2};
    })}));
}
const shells=prepare(score,64),softShells=prepare(quietScore,44);
function draw(ctx,w,h,p,quiet){
  const measure=Math.min(w,h),launch=quiet?0:.063,life=quiet?.24:.225;
  ctx.save();ctx.globalCompositeOperation="lighter";ctx.lineCap="round";
  for(const {start,x,y,r,colors,sparks} of quiet?softShells:shells){
    const age=p-start,cx=x*w,cy=y*h,radius=r*measure;
    if(age<0||age>=launch+life)continue;
    if(age<launch){
      const t=age/launch,base=h*.91,offset=(.5-x)*w*.24;
      const position=v=>[cx+offset*(1-v),cy+(base-cy)*(1-v)**1.25];
      const [px,py]=position(t),[tx,ty]=position(Math.max(0,t-.12));
      ctx.strokeStyle=colors[1];ctx.lineWidth=1.4;ctx.globalAlpha=.58;
      ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(px,py);ctx.stroke();
      ctx.fillStyle=colors[0];ctx.fillRect(px-1,py-1,2,2);continue;
    }
    const t=(age-launch)/life,open=quiet?1:1-(1-t)**2.7;
    const tail=1-(1-Math.max(0,t-.14))**2.7,fall=quiet?0:radius*.40*t*t;
    const fade=(quiet?.66:.9)*clamp(t/(quiet?.25:.07))*clamp((1-t)/.70);
    for(let i=0;i<sparks.length;i++){
      const {dx,dy,weight}=sparks[i],sx=cx+dx*radius*open,sy=cy+dy*radius*open+fall;
      if(!quiet){
        ctx.strokeStyle=colors[i%colors.length];ctx.lineWidth=weight;ctx.globalAlpha=fade*.60;
        ctx.beginPath();ctx.moveTo(cx+dx*radius*tail,cy+dy*radius*tail+fall*.8);ctx.lineTo(sx,sy);ctx.stroke();
      }
      ctx.fillStyle=colors[i%colors.length];ctx.globalAlpha=fade;ctx.fillRect(sx,sy,weight,weight);
    }
  }
  ctx.restore();
}

export default function BirthdayFireworks({surface,active,onFinish}){
  const progress=useRef(0),finish=useRef(onFinish);
  finish.current=onFinish;
  useLayoutEffect(()=>{
    if(!active)return;
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    return surface.mountFireworks((ctx,w,h,dt)=>{
      if(progress.current>=1)return;
      const quiet=motion.matches,duration=quiet?copy.quietFireworksDuration:copy.fireworksDuration;
      progress.current=Math.min(1,progress.current+dt/duration);
      if(progress.current>=1){finish.current();return;}
      draw(ctx,w,h,progress.current,quiet);
    });
  },[surface,active]);
  return <span className="sr-only" role="status">{copy.fireworksLabel}</span>;
}
