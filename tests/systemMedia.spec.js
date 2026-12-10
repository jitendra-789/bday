import {test,expect} from "./silent.js";
import C from "../src/data/keepsakeContent.js";
import { setControls } from "./controls";

test("Now Playing follows real audio across remote actions, interruptions and crossfades",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  // Observe the browser's real audio elements and registered callbacks. The
  // OS chrome itself is outside the page and is checked on a physical iPhone.
  await page.addInitScript(()=>{
    const session=navigator.mediaSession;
    if(!session)return;
    const decks=[],actions={};
    window.audioProbe={decks,actions};
    window.Audio=new Proxy(window.Audio,{construct(ctor,args){
      const el=Reflect.construct(ctor,args);decks.push(el);return el;
    }});
    const install=session.setActionHandler.bind(session);
    session.setActionHandler=(name,fn)=>{install(name,fn);actions[name]=fn;};
    if(session.setPositionState){
      const send=session.setPositionState.bind(session);
      session.setPositionState=data=>{send(data);window.audioProbe.position=data;};
    }
  });
  await page.goto("/");
  test.skip(!await page.evaluate(()=>!!window.audioProbe),"No system media controls in this browser.");
  const [first,second]=C.audio.tracks;
  await page.getByRole("button",{name:C.prologue.skip,exact:true}).click();
  const player=page.getByRole("region",{name:C.audio.label,exact:true});
  const stage=page.getByRole("region",{name:C.theatre.label});
  await expect(player).toBeVisible();
  expect((await player.boundingBox()).y).toBeLessThan((await stage.boundingBox()).y);
  await setControls(page);
  await page.getByRole("switch",{name:C.journeyBar.auto}).uncheck();
  await setControls(page,false);
  const action=(name,data={})=>page.evaluate(([n,d])=>{window.audioProbe.actions[n](d);},[name,data]);
  const media=()=>page.evaluate(()=>[navigator.mediaSession.metadata?.title,navigator.mediaSession.playbackState]);
  const afterFade=src=>page.waitForFunction(src=>{
    const decks=window.audioProbe.decks,active=decks.filter(d=>!d.paused);
    return active.length===1&&active[0].currentSrc.endsWith(src)&&active[0].currentTime>2;
  },src);
  await afterFade(first.src);
  await expect.poll(media).toEqual([first.title,"playing"]);
  expect(await page.evaluate(()=>navigator.mediaSession.metadata.artist)).toBe(first.artist);
  expect((await page.evaluate(()=>navigator.mediaSession.metadata.artwork.length))).toBeGreaterThan(0);
  await action("pause");
  await expect(page.getByRole("button",{name:`${C.ui.play} ${first.title}`,exact:true})).toBeVisible();
  await expect.poll(media).toEqual([first.title,"paused"]);
  if(await page.evaluate(()=>!!window.audioProbe.actions.seekto&&!!navigator.mediaSession.setPositionState)){
    await action("seekto",{seekTime:3});
    await expect.poll(()=>page.evaluate(()=>audioProbe.position?.position)).toBeCloseTo(3,1);
  }
  await action("play");
  await expect.poll(media).toEqual([first.title,"playing"]);
  await action("nexttrack");await afterFade(second.src);
  await expect.poll(media).toEqual([second.title,"playing"]);
  // An actual media interruption must not be overwritten by a stale timer.
  await page.evaluate(()=>audioProbe.decks.find(d=>!d.paused).pause());
  await expect.poll(media).toEqual([second.title,"paused"]);
  await expect(page.getByRole("button",{name:`${C.ui.play} ${second.title}`,exact:true})).toBeVisible();
  await action("previoustrack");
  await expect.poll(media).toEqual([first.title,"paused"]);
  await action("play");await afterFade(first.src);
  await expect.poll(media).toEqual([first.title,"playing"]);
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow","1");
});

test("the top playlist restores focus and uses real native switches when available",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await page.getByRole("button",{name:C.prologue.skip,exact:true}).click();
  const player=page.getByRole("region",{name:C.audio.label,exact:true});
  const playlist=player.getByRole("button",{name:new RegExp(C.audio.open)});
  const switchFor=name=>page.getByRole("switch",{name,exact:true});
  await setControls(page);
  const auto=switchFor(C.journeyBar.auto);
  await auto.uncheck();
  const native=await page.evaluate(()=>"switch" in HTMLInputElement.prototype);
  await switchFor(C.feedback.label).check();
  expect(await auto.evaluate(el=>el.hasAttribute("switch"))).toBe(native);
  await setControls(page,false);
  await playlist.click();
  const sound=switchFor(C.audio.sound);
  expect(await sound.evaluate(el=>el.hasAttribute("switch"))).toBe(native);
  await sound.uncheck();
  await page.keyboard.press("Escape");
  await expect(playlist).toBeFocused();
  await expect(player.getByRole("button",{name:C.ui.unmute,exact:true})).toBeVisible();
  await setControls(page);
  await switchFor(C.feedback.label).uncheck();
  expect(await auto.evaluate(el=>el.hasAttribute("switch"))).toBe(false);
});
