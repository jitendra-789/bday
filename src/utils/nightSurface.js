/** One viewport-sized canvas for the starfield camera and finale. */
export function createNightSurface(){
  let wake=null,panning=false,place=0,fireworks=null;
  return {
    attach(callback){wake=callback;return()=>{if(wake===callback)wake=null;};},
    track(i){place=i;panning=true;wake?.();},
    settle(i){place=i;panning=false;wake?.();},
    depth(){return place;},
    moving(){return panning||!!fireworks;},
    hasFireworks(){return !!fireworks;},
    paint(ctx,w,h,dt){fireworks?.(ctx,w,h,dt);},
    mountFireworks(paint){
      fireworks=paint;wake?.();
      return()=>{if(fireworks===paint){fireworks=null;wake?.();}};
    },
  };
}
