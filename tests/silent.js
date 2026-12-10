import { test as base, expect } from "@playwright/test";

// Keep native playback clocks and Media Session real, but never send test
// music, chimes or recordings to the speakers, even in sound-toggle tests.
export const test=base.extend({
  silentOutput:[async({context},use)=>{
    await context.addInitScript(()=>{
      const media=HTMLMediaElement.prototype,muted=Object.getOwnPropertyDescriptor(media,"muted");
      const play=media.play;
      Object.defineProperty(media,"muted",{...muted,set(){muted.set.call(this,true);}});
      media.play=function(...args){muted.set.call(this,true);return play.apply(this,args);};
      if(!window.AudioNode)return;
      const connect=AudioNode.prototype.connect,outputs=new WeakMap();
      AudioNode.prototype.connect=function(destination,...args){
        const context=this.context;
        if(destination===context.destination){
          let sink=outputs.get(context);
          if(!sink){sink=context.createGain();sink.gain.value=0;connect.call(sink,destination);outputs.set(context,sink);}
          return connect.call(this,sink,...args);
        }
        return connect.call(this,destination,...args);
      };
    });
    await use();
  },{auto:true}],
});
export {expect};
