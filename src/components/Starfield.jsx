import { useEffect, useRef } from "react";

const between=(min,max)=>min+Math.random()*(max-min);

function newMeteor(start){
  return {start,duration:between(.85,1.1),direction:Math.random()<.5?-1:1,
    x:between(.09,.43),y:between(.12,.4),distance:between(.31,.45),slope:between(.3,.5)};
}

function paintMeteor(ctx,w,h,glow,meteor,time){
  const p=(time-meteor.start)/meteor.duration;
  if(p<=0||p>=1)return;
  const travel=Math.min(w*meteor.distance,h*.68),advance=travel*p;
  const tail=Math.min(advance,travel*.36,116);
  const x=(meteor.direction===1?meteor.x:1-meteor.x)*w+meteor.direction*advance;
  const y=meteor.y*h+meteor.slope*advance;
  const tx=x-meteor.direction*tail,ty=y-meteor.slope*tail;
  const fade=Math.min(1,p/.15,(1-p)/.38);
  const trail=ctx.createLinearGradient(tx,ty,x,y);
  trail.addColorStop(0,"#bbcfff00");
  trail.addColorStop(.68,"#d3ddf095");
  trail.addColorStop(1,"#fff0ce");
  ctx.save();
  ctx.globalAlpha=fade*.82;ctx.strokeStyle=trail;ctx.lineWidth=1.4;ctx.lineCap="round";
  ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke();
  ctx.globalAlpha=fade*.46;ctx.drawImage(glow,x-7,y-7,14,14);
  ctx.restore();
}

export default function Starfield({surface=null,paused=false}) {
  const ref=useRef(null);
  const redraw=useRef(null),held=useRef(paused);held.current=paused;
  useEffect(()=>{
    const canvas=ref.current, ctx=canvas.getContext("2d");
    let w,h,frame=0,lastFrame=0,nextFrame=0,px=0,py=0,tx=0,ty=0,skyTime=0,box;
    let meteor=null,nextMeteor=between(1.8,2.8);
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let seed=1211;
    const rand=()=>((seed=(seed*16807)%2147483647)-1)/2147483646;
    const stars=Array.from({length:88},(_,i)=>({x:rand(),y:rand(),s:.45+rand()*1.05,
      p:rand()*Math.PI*2,fly:i<10,gold:i%5===0}));
    const glow=document.createElement("canvas");glow.width=glow.height=32;
    const brush=glow.getContext("2d"),light=brush.createRadialGradient(16,16,0,16,16,16);
    light.addColorStop(0,"#ffe8b0");light.addColorStop(.18,"#edc88e");light.addColorStop(.32,"#edc88e55");light.addColorStop(1,"#edc88e00");
    brush.fillStyle=light;brush.fillRect(0,0,32,32);
    function size(){
      w=canvas.clientWidth;h=canvas.clientHeight;box=null;
      const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(1450000/Math.max(1,w*h)));
      canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
      restart();
    }
    function draw(time) {
      frame=0;
      if(document.hidden||held.current||!w||!h)return;
      const moving=surface?.moving();
      if(!moving&&!reduced.matches&&time+1<nextFrame){frame=requestAnimationFrame(draw);return;}
      const dt=lastFrame?Math.max(0,(time-lastFrame)/1000):.016;
      nextFrame=moving?0:Math.max(time-1000/30,nextFrame||time)+1000/30;
      lastFrame=time;skyTime+=Math.min(.1,dt);const t=reduced.matches?0:skyTime;
      const depth=reduced.matches?0:(surface?.depth()||0);
      const ease=1-Math.exp(-dt*2.8);
      ctx.clearRect(0,0,w,h);px+=(tx-px)*ease;py+=(ty-py)*ease;
      for(const s of stars){
        let x=s.x*w+px*s.s,y=((s.y*h-depth*(4+s.s*5)+h)%h)+py*s.s;
        if(s.fly){x+=Math.sin(t*.13+s.p)*10;y+=Math.cos(t*.18+s.p)*18;}
        const a=.35+.44*(.5+.5*Math.sin(t*(s.fly?.65:.32)+s.p));
        ctx.globalAlpha=a;ctx.fillStyle=s.fly||s.gold?"#ecca8d":"#d4dfec";
        if(s.fly){const r=s.s*5;ctx.drawImage(glow,x-r,y-r,2*r,2*r);}
        else{const r=s.s*.68;ctx.fillRect(x-r*.7,y-r*.7,r*1.4,r*1.4);}
      }
      ctx.globalAlpha=1;
      if(reduced.matches||surface?.hasFireworks()){
        if(meteor||skyTime>=nextMeteor){meteor=null;nextMeteor=skyTime+between(1.8,2.8);}
      }else{
        if(skyTime>=nextMeteor){meteor=newMeteor(skyTime);nextMeteor=skyTime+between(5,8);}
        if(meteor&&skyTime>=meteor.start+meteor.duration)meteor=null;
        if(meteor)paintMeteor(ctx,w,h,glow,meteor,skyTime);
      }
      surface?.paint(ctx,w,h,Math.min(.1,dt));
      if(!reduced.matches||surface?.moving())frame=requestAnimationFrame(draw);
    }
    function pointer(e){if(reduced.matches||held.current||e.pointerType==="touch")return;const r=box??=canvas.getBoundingClientRect();if(r.width&&r.height){tx=(e.clientX-r.left-r.width/2)/r.width*3;ty=(e.clientY-r.top-r.height/2)/r.height*3;}}
    function wake(){if(!frame&&!document.hidden&&!held.current){lastFrame=nextFrame=0;frame=requestAnimationFrame(draw);}}
    function restart(){cancelAnimationFrame(frame);frame=0;box=null;wake();}
    redraw.current=restart;
    const detach=surface?.attach(wake);
    const ob=new ResizeObserver(size);ob.observe(canvas);size();
    document.addEventListener("pointermove",pointer,{passive:true});
    document.addEventListener("visibilitychange",restart);reduced.addEventListener("change",restart);
    return()=>{redraw.current=null;detach?.();cancelAnimationFrame(frame);ob.disconnect();document.removeEventListener("pointermove",pointer);document.removeEventListener("visibilitychange",restart);reduced.removeEventListener("change",restart);};
  },[surface]);
  useEffect(()=>{redraw.current?.();},[paused]);
  return <canvas ref={ref} className={`starfield ${surface?"shared-night-surface":""}`} aria-hidden="true"/>;
}
