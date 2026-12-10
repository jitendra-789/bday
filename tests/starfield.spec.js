import {test,expect} from "./silent.js";
import C from "../src/data/keepsakeContent.js";

test("shooting stars cross the intro and story skies without crowding or ignoring Reduce Motion",async({page})=>{
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.clock.install();
  await page.addInitScript(()=>{
    const skies=window.meteorFrames={intro:[],story:[]};
    const gradient=CanvasRenderingContext2D.prototype.createLinearGradient;
    CanvasRenderingContext2D.prototype.createLinearGradient=function(...args){
      if(this.canvas.classList.contains("starfield")){
        const frames=this.canvas.classList.contains("shared-night-surface")?skies.story:skies.intro;
        frames.push(performance.now());
      }
      return gradient.apply(this,args);
    };
  });
  await page.goto("/");
  const shots=sky=>page.evaluate(sky=>window.meteorFrames[sky].filter((t,i,frames)=>i===0||t-frames[i-1]>1000),sky);
  await page.clock.runFor(20000);
  const intro=await shots("intro");
  expect(intro.length).toBeGreaterThanOrEqual(3);
  expect(intro.length).toBeLessThanOrEqual(4);
  for(let i=1;i<intro.length;i++){
    expect(intro[i]-intro[i-1]).toBeGreaterThanOrEqual(4900);
    expect(intro[i]-intro[i-1]).toBeLessThanOrEqual(8150);
  }

  await page.getByRole("button",{name:C.prologue.skip,exact:true}).click();
  await page.clock.runFor(4000);
  expect(await shots("story")).toHaveLength(1);
  await page.emulateMedia({reducedMotion:"reduce"});
  const before=await page.evaluate(()=>window.meteorFrames.story.length);
  await page.clock.runFor(20000);
  expect(await page.evaluate(()=>window.meteorFrames.story.length)).toBe(before);
});
