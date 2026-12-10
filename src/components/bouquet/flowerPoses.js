// All coordinates are in the original botanical illustration's viewBox.
// Each keyed stem has one life: specimen → corner bunch → tied bouquet.
const spreads={
  queen:{black:[151,93,-14,1.16],pink:[256,99,17,1.04],lily:[109,153,-24,1],sunflower:[212,139,8,1.08],white:[291,160,21,.87],blue:[154,190,-16,.97]},
  serenity:{black:[164,133,-14,1.02],pink:[253,135,16,.98],lily:[197,76,-8,1.15],sunflower:[287,164,22,.92],white:[116,111,-19,1.04],blue:[130,185,-20,.96]},
  celebration:{black:[148,133,-20,1.13],pink:[249,90,14,1.11],lily:[295,144,26,1.04],sunflower:[185,78,-6,1.16],white:[109,166,-24,.93],blue:[218,178,7,1.02]},
};
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const phase=(t,a,b)=>ease((t-a)/(b-a));
const mix=(a,b,t)=>a+(b-a)*t;
export const stemLength=178;
function pose(x,y,bx,by,size,tilt,opacity=1){
  return {x:bx,y:by,a:Math.atan2(x-bx,by-y)*180/Math.PI,s:Math.hypot(x-bx,by-y)/stemLength,size,tilt,opacity};
}
function blend(a,b,t,lift=0){
  return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)-Math.sin(Math.PI*t)*lift,a:mix(a.a,b.a,t),s:mix(a.s,b.s,t),
    size:mix(a.size,b.size,t),tilt:mix(a.tilt,b.tilt,t),opacity:mix(a.opacity,b.opacity,t)};
}
const specimens={black:2.25,pink:2.18,lily:1.91,sunflower:1.94,white:1.98,blue:2.33};
function stemPose(id,i,n,p,r,arrangement){
  const slot=[[-24,-8],[17,-10],[-42,13],[2,7],[38,12],[-12,27]][i%6];
  const stash=pose(314+slot[0],274+slot[1],318+(i%3)*1.4,366,.43+(i%2)*.035,slot[0]*.48);
  const flower=pose(171,116,192,350,specimens[id]||2,i%2?8:-9);
  const waiting=pose(89,162,123,376,flower.size*.74,-21,0);
  const collected=id==="secret"?{...stash,opacity:0}:
    p<=i?blend(waiting,flower,phase(p,i-1,i),15):blend(flower,stash,phase(p,i,i+(i===n-1?.78:1)),36);
  const [x,y,tilt,size]=(spreads[arrangement]||spreads.queen)[id]||[205,48,-6,.72];
  const final=pose(x,y,201+(i%3)*2,324,size,tilt);
  // Hold the last pick in the bunch for a beat, then fan the stems apart.
  return blend(collected,final,phase(r,.14+.03*(i%4),.65+.03*(i%4)),24);
}
export function bindFlowerPainting(svg,arrangement){
  const n=svg.querySelectorAll(".gathering-sprig:not([data-flower=secret])").length;
  const stems=[...svg.querySelectorAll(".gathering-sprig")].map((node,i)=>({
    node,id:node.dataset.flower,head:node.querySelector(".sprig-head"),phase:null,visible:null,pose:null,
    start:i-1,end:i+(i===n-1?.78:1),
  }));
  const rest=svg.querySelector(".stem-rest"),greens=svg.querySelector(".garden-greenery"),back=svg.querySelector(".wrap-back"),
    front=svg.querySelector(".wrap-front"),left=front.querySelector(".paper-left"),right=front.querySelector(".paper-right"),
    ribbon=svg.querySelector(".ribbon-fastening"),tag=svg.querySelector(".tag-settling");
  const layer=(node,t,transform)=>{node.setAttribute("opacity",t);node.setAttribute("transform",transform);};
  let latestLayer;
  return (p,reveal)=>{
    const r=reveal*phase(p,n-.22,n);
    stems.forEach((stem,i)=>{
      const {node,id,head,start,end}=stem,at=id==="secret"?0:Math.max(start,Math.min(end,p));
      // At rest only the outgoing and incoming stems need new transforms.
      if(stem.phase===r&&stem.pose===at)return;
      stem.phase=r;stem.pose=at;
      const v=stemPose(id,i,n,at,r,arrangement);
      const visible=v.opacity>=.002;
      if(stem.visible!==visible){stem.visible=visible;node.style.visibility=visible?"visible":"hidden";}
      node.setAttribute("opacity",v.opacity);
      node.setAttribute("transform",`translate(${v.x} ${v.y}) rotate(${v.a}) scale(${v.s})`);
      head.setAttribute("transform",`translate(0 ${-stemLength}) rotate(${v.tilt-v.a}) scale(${v.size/v.s})`);
    });
    if(latestLayer===r)return;
    latestLayer=r;rest.setAttribute("opacity",1-phase(r,.14,.36));
    const leaf=phase(r,.32,.74),paper=phase(r,.46,.78),tie=phase(r,.76,.94),gift=phase(r,.86,1);
    layer(greens,leaf,`translate(0 ${14*(1-leaf)})`);
    layer(back,phase(r,.22,.61),`translate(201 322) scale(${.75+leaf*.25}) translate(-201 -322)`);
    layer(front,paper,`translate(201 320) scale(${1.26-paper*.26} ${.88+paper*.12}) translate(-201 -320)`);
    left.setAttribute("transform",`rotate(${-22*(1-phase(r,.46,.72))} 195 313)`);
    right.setAttribute("transform",`rotate(${26*(1-phase(r,.54,.82))} 200 313)`);
    layer(ribbon,tie,`translate(197 311) scale(${.08+.92*tie} ${.8+.2*tie}) translate(-197 -311)`);
    layer(tag,gift,`rotate(${(1-gift)*-19+Math.sin(gift*Math.PI*2)*4} 205 311)`);
  };
}
