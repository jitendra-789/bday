import {test,expect} from "./silent.js";
import {existsSync} from "node:fs";
import C from "../src/data/keepsakeContent.js";
import {setControls} from "./controls";

const button=(p,n)=>p.getByRole("button",{name:n,exact:true});
const playlist=()=>[...C.audio.tracks,...C.memories.photos.flatMap((photo,index)=>{
  const name=photo.src.split("/").at(-1).replace(/\.[^.]+$/,"");
  const src=[`/audio/songs/${name}.mp3`,`/audio/${name}.mp3`].find(url=>existsSync(`dist${url}`));
  return src?[{title:`${C.memories.photoLabel} ${index+1}`,category:"reminders",src}]:[];
})];
async function observeAudio(page){
  await page.addInitScript(()=>{
    window.musicDecks=[];
    window.Audio=new Proxy(Audio,{construct(target,args){const element=Reflect.construct(target,args);musicDecks.push(element);return element;}});
  });
}
const onTrack=(page,track,at=.1)=>page.waitForFunction(({src,at})=>
  musicDecks.some(a=>a.currentSrc.endsWith(src)&&!a.paused&&!a.ended&&a.currentTime>at&&Number.isFinite(a.duration)),{src:track.src,at});
const openMusic=p=>p.getByRole("button",{name:new RegExp(`^${C.audio.open}:`) }).click();
async function enter(page){
  await button(page,C.prologue.skip).click();await setControls(page);
  await page.getByRole("switch",{name:C.journeyBar.auto}).uncheck();await setControls(page,false);
}

test("the opening attempts autoplay before interaction and retries on entry if blocked",async({page})=>{
  await observeAudio(page);
  await page.addInitScript(()=>{
    const play=HTMLMediaElement.prototype.play;
    window.autoplayAttempts=0;
    HTMLMediaElement.prototype.play=function(){
      if(++autoplayAttempts===1)return Promise.reject(new DOMException("Fixture autoplay rejection","NotAllowedError"));
      return play.call(this);
    };
  });
  await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
  await expect(page.getByText(C.prologue.headphones,{exact:true})).toBeVisible();
  await page.waitForFunction(()=>autoplayAttempts===1);
  await button(page,C.prologue.skip).click();
  const track=C.audio.tracks.find(song=>song.id===C.audio.initialTrack);
  await onTrack(page,track);
  await expect(button(page,`${C.ui.pause} ${track.title}`)).toBeVisible();
});

test("the finale cue starts after the letter, loops through the candles and ends on the card",async({page})=>{
  await observeAudio(page);await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");await enter(page);
  const letter=C.audio.tracks.find(t=>t.id===C.audio.letterTrack),finale=C.audio.tracks.find(t=>t.id===C.audio.finaleTrack);
  const seek=(at)=>page.evaluate(({src,at})=>{
    const clip=musicDecks.find(a=>!a.paused&&a.currentSrc.endsWith(src));
    clip.currentTime=at??clip.duration-.18;
  },{src:finale.src,at});
  await setControls(page);
  await button(page,`${C.journeyBar.jump}: ${C.chapters[3].label}`).click();await onTrack(page,letter);
  await button(page,C.letter.reveal).click();await onTrack(page,finale);
  await button(page,C.ui.replay).click();await onTrack(page,letter);
  await button(page,C.letter.readFull).click();
  await page.getByRole("dialog").locator(".folio-scroll").evaluate(el=>{el.scrollTop=el.scrollHeight;});
  await onTrack(page,finale);
  await button(page.getByRole("dialog"),C.ui.close).click();

  await seek(8);
  await button(page,C.theatre.foldAction).click();
  await page.clock.install();
  await button(page,C.finale.blow).click();
  await onTrack(page,finale,7.9);
  await seek(null);
  await page.waitForFunction(src=>musicDecks.some(a=>a.currentSrc.endsWith(src)&&a.loop&&!a.paused&&a.currentTime<2),finale.src);
  await page.clock.runFor(44000);
  await expect(page.getByRole("article",{name:C.finale.openCard})).toBeVisible();
  await page.waitForFunction(src=>musicDecks.some(a=>a.currentSrc.endsWith(src)&&!a.loop&&!a.paused),finale.src);
  await seek(null);
  await page.waitForFunction(src=>musicDecks.some(a=>a.currentSrc.endsWith(src)&&a.ended)&&musicDecks.every(a=>a.paused),finale.src);
  await expect(button(page,`${C.ui.play} ${finale.title}`)).toBeVisible();
});

test("every cached song plays offline, can be sought, and advances across playlist collections",async({page,context})=>{
  await observeAudio(page);await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
  await page.evaluate(async()=>{
    await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener("controllerchange",r,{once:true}));
  });
  await context.setOffline(true);await page.reload();await enter(page);await openMusic(page);
  const dialog=page.getByRole("dialog"),queue=playlist();
  for(const song of queue){
    const cat=C.audio.categories.find(c=>c.id===song.category);
    await button(dialog,cat.label).click();await dialog.getByRole("button",{name:new RegExp(song.title)}).click();
    await onTrack(page,song);
    await expect(dialog.getByRole("heading",{name:song.title,exact:true})).toBeVisible();
    const timeline=dialog.getByRole("slider",{name:C.audio.position});
    await expect(timeline).toBeEnabled();
    await timeline.fill("6");
    await onTrack(page,song,5.95);
  }
  const last=queue.at(-1);
  await page.evaluate(src=>{const deck=musicDecks.find(a=>!a.paused&&a.currentSrc.endsWith(src));deck.currentTime=deck.duration-.16;},last.src);
  await onTrack(page,queue[0]);
  await expect(dialog.getByRole("heading",{name:queue[0].title})).toBeVisible();
  await expect(button(dialog,C.audio.categories[0].label)).toHaveAttribute("aria-pressed","true");
  await button(dialog,C.ui.pause).click();
  await button(dialog,C.audio.previous).click();
  await expect(dialog.getByRole("heading",{name:last.title})).toBeVisible();
  expect(await page.evaluate(()=>musicDecks.every(a=>a.paused))).toBe(true);
  await button(dialog,C.ui.play).click();await onTrack(page,last);
});

test("rapid track changes settle on the latest selection and only follow cues when requested",async({page})=>{
  await observeAudio(page);await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");await enter(page);await openMusic(page);
  const dialog=page.getByRole("dialog"),queue=playlist(),next=button(dialog,C.audio.next);
  const track=id=>queue.find(song=>song.id===id);
  const initial=track(C.audio.initialTrack),manual=queue[(queue.indexOf(initial)+1)%queue.length];
  await onTrack(page,initial);
  await next.evaluate((el,count)=>{for(let i=0;i<count;i++)el.click();},queue.length+1);
  await onTrack(page,manual);
  await expect.poll(()=>page.evaluate(()=>musicDecks.filter(a=>!a.paused).length)).toBe(1);
  await page.keyboard.press("Escape");await setControls(page);
  await button(page,`${C.journeyBar.jump}: ${C.chapters[3].label}`).click();
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow","4");
  await onTrack(page,manual);await openMusic(page);
  const follow=dialog.getByRole("switch",{name:C.audio.soundtrack});
  await expect(follow).not.toBeChecked();
  await follow.check();await onTrack(page,track(C.audio.letterTrack));
  await page.keyboard.press("Escape");
  await button(page,`${C.journeyBar.jump}: ${C.chapters[4].label}`).click();await onTrack(page,track(C.audio.finaleTrack));
  await button(page,`${C.journeyBar.jump}: ${C.chapters[1].label}`).click();await onTrack(page,initial);
});

test("a rejected play can be retried and the playlist close button stays reachable on a short screen",async({page})=>{
  await observeAudio(page);
  await page.addInitScript(()=>{
    const play=HTMLMediaElement.prototype.play;
    const failures=["NotAllowedError","NotAllowedError","NotSupportedError"];
    window.failedPlays=0;
    HTMLMediaElement.prototype.play=function(){
      if(failures.length){failedPlays++;return Promise.reject(new DOMException("Fixture playback rejection",failures.shift()));}
      return play.call(this);
    };
  });
  await page.setViewportSize({width:320,height:568});await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
  await page.waitForFunction(()=>failedPlays===1);await enter(page);
  await expect(page.getByText(C.audio.retry,{exact:true})).toBeVisible();await openMusic(page);
  const dialog=page.getByRole("dialog");
  await expect(dialog.getByText(C.audio.blocked,{exact:true})).toBeVisible();
  await button(dialog,C.ui.play).click();await expect(dialog.getByText(C.audio.error,{exact:true})).toBeVisible();
  await button(dialog,C.ui.play).click();await onTrack(page,C.audio.tracks[0]);
  const list=dialog.locator(".playlist-body"),close=button(dialog,C.ui.close);
  await list.evaluate(el=>{el.scrollTop=el.scrollHeight;});
  await expect(close).toBeInViewport();await close.click();
  await expect(page.getByRole("button",{name:new RegExp(`^${C.audio.open}:`)})).toBeFocused();
});
