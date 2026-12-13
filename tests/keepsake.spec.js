import { test, expect } from "./silent.js";
import { createServer } from "vite";
import C from "../src/data/keepsakeContent.js";
import { setControls } from "./controls";

const stems=C.garden.pickingOrder;
const pickButton=(page,i)=>page.getByRole("button",{name:`${C.garden.picking.pick}: ${C.garden.flowers[stems[i]].name}`,exact:true});
async function pickGarden(page,start=0){
  for(let i=start;i<stems.length;i++)await pickButton(page,i).click();
  await expect(page.getByRole("button",{name:C.theatre.ribbonAction,exact:true})).toBeVisible();
}

test("a complete birthday journey, including all four discoveries and the saved reward", async ({ page, isMobile }) => {
  test.setTimeout(220000); // Includes full, real-time fireworks and lanterns.
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto("/");
  const button=(name,scope=page)=>scope.getByRole("button",{name,exact:true});
  async function chapter(name){await button(C.theatre.map).click();await button(name,page.getByRole("navigation",{name:C.ui.navLabel})).click();}
  const heading=name=>page.getByRole("heading",{name,exact:true});
  async function decode(id,guess=false){
    await button(C.signs.hiddenLabel).click();
    const dialog=page.getByRole("dialog");
    const item=C.signs.items.find(s=>s.id===id);
    if(guess) {
      await button(item.choices.find(s=>s!==item.meaning),dialog).click();
      await expect(dialog.getByText(C.signs.retry)).toBeVisible();
      await button(item.meaning,dialog).click();
    }else await button(C.signs.reveal,dialog).click();
    await expect(dialog.getByRole("heading",{name:item.meaning,exact:true})).toBeVisible();
    await button(C.signs.backToNight,dialog).click();
    await expect(dialog).toHaveCount(0);
  }
  await expect(page.getByRole("heading",{name:new RegExp(C.prologue.title)})).toBeVisible();
  for(const i of [2,1,3]){
    const star=button(`${C.prologue.gather} ${i}`);
    if(isMobile)await star.tap();else await star.click();
    await expect(star).toHaveAttribute("aria-pressed","true");
  }
  await button(C.prologue.skip).click();
  await setControls(page);
  await page.getByRole("switch",{name:C.journeyBar.auto}).uncheck();
  await button(C.theatre.moonAction).click();
  await expect(page.getByRole("group",{name:C.chapters[1].label,exact:true})).toBeVisible();
  // The story selects its cue even if the OS interrupts the current audio
  // session. The dedicated playlist tests verify actual playback clocks.
  await expect(page.locator(".current-track")).toHaveText(C.audio.tracks[0].title);
  await pickGarden(page);
  for(const a of C.garden.arrangements)await button(a.label).click();
  await button(`${C.garden.flowerLabel} ${C.garden.flowers.black.name}`).first().click();
  await expect(page.getByText(C.garden.flowers.black.note,{exact:true})).toBeVisible();
  await button(C.garden.tagTitle).click();
  await expect(page.getByText(C.garden.tagNote,{exact:true})).toBeVisible();
  await button(C.garden.replay).click();
  await decode("love",true);
  await button(C.theatre.ribbonAction).click();
  await button(`${C.ui.next} ${C.memories.photoLabel}`).click();
  await expect(page.getByAltText(C.memories.photos[1].alt)).toBeVisible();
  await button(`${C.memories.flip}: ${C.memories.photos[1].caption}`).click();
  await expect(page.getByText(C.memories.photos[1].note,{exact:true})).toBeVisible();
  await page.locator(".photo-note").click();
  await decode("moon");
  await button(C.theatre.envelopeAction).click();
  await expect(page.getByRole("group",{name:C.chapters[3].label,exact:true})).toBeVisible();
  await expect(page.locator(".current-track")).toHaveText(C.audio.tracks.find(t=>t.id===C.audio.letterTrack).title);
  await button(C.ui.pause).click();
  await expect(button(C.ui.resume)).toBeVisible();
  await page.getByRole("button",{name:/Reading speed/}).click();
  await button(C.ui.resume).click();
  await button(C.letter.reveal).click();
  await expect(page.locator(".letter-writing")).toContainText(C.letter.closing);
  await button(C.ui.replay).click();
  await expect(page.locator(".letter-writing")).not.toContainText(C.letter.closing);
  await decode("always");
  await button(C.theatre.foldAction).click();
  await expect(page.getByRole("group",{name:C.chapters[4].label,exact:true})).toBeVisible();
  await expect(page.locator(".current-track")).toHaveText(C.audio.tracks.find(t=>t.id===C.audio.finaleTrack).title);
  await button(`${C.finale.starLabel} 1`).click();
  await button(`${C.finale.starLabel} 2`).click();
  await expect(page.getByText(C.finale.compliments[1],{exact:true})).toBeVisible();
  await button(C.finale.skyLabel).click({position:{x:13,y:19}});
  await expect(page.getByText(C.finale.wishes[0],{exact:true})).toBeVisible();
  await decode("birthday");
  await button(C.finale.goldenLantern).click();
  await expect(page.locator(".sky-lantern.golden")).toBeVisible();
  await button(C.garden.flowers.secret.name).click();
  await expect(page.getByText(C.garden.flowers.secret.note,{exact:false})).toBeVisible();
  await page.locator(".finale-petal-note").click();
  await expect(page.locator(".cake-art")).toBeVisible();
  await expect(page.getByText("Tiramisu coffee cake",{exact:true})).toHaveCount(0);
  await button(C.finale.blow).click();
  const sky=page.getByRole("region",{name:C.celebration.label});
  await expect(sky.getByRole("heading",{name:C.celebration.greeting})).toBeVisible();
  await expect(sky.getByText(C.celebration.tagline,{exact:true})).toBeVisible();
  await expect(page.locator(".birthday-inscription")).toHaveCount(0);
  const lines=sky.locator(".dedication-light"),card=page.getByRole("article",{name:C.finale.openCard});
  await expect(sky).toHaveAttribute("data-phase","fireworks");
  await expect(sky.getByRole("button",{name:C.celebration.lines[0],exact:true})).toHaveCount(0);
  for(let i=0;i<C.celebration.lines.length;i++){
    await expect(lines.nth(i)).toBeVisible({timeout:40000});
    await expect(lines.nth(i)).toHaveText(C.celebration.lines[i]);
    await expect(card).toHaveCount(0);
  }
  await expect(sky.getByRole("button",{name:C.celebration.phrases[0].text,exact:true})).toBeVisible();
  await expect(card.getByRole("heading",{name:C.finale.birthday})).toBeVisible({timeout:45000});
  await button(C.finale.save).click();
  await expect(heading(C.finale.installTitle)).toBeVisible();
  await button(C.finale.installDone).click();
  await button(C.flow.backToSky).click();
  await button(C.finale.relight).click();
  await expect(button(C.finale.blow)).toBeEnabled();
  await page.reload();
  await button(C.savedPlace.restart).click();
  await setControls(page);
  await chapter(C.chapters[1].label);
  await expect(button(`${C.garden.flowerLabel} ${C.garden.flowers.secret.name}`)).toHaveCount(0);
  await pickGarden(page);
  await expect(button(`${C.garden.flowerLabel} ${C.garden.flowers.secret.name}`)).toBeVisible();
  expect(errors).toEqual([]);
});

test("offline reopening, local music, byte-range playback and persisted sound and touch settings", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async()=>{
    await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener("controllerchange",resolve,{once:true}));
  });
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button",{name:C.prologue.skip,exact:true}).click();
  await expect(page.getByRole("button",{name:C.theatre.moonAction,exact:true})).toBeVisible();
  await setControls(page);
  const media=await page.evaluate(async src=>{
    const res=await fetch(src,{headers:{Range:"bytes=0-127"}});
    return [res.status,(await res.arrayBuffer()).byteLength,res.headers.get("content-range")];
  },C.audio.tracks[0].src);
  expect(media[0]).toBe(206);expect(media[1]).toBe(128);expect(media[2]).toMatch(/^bytes 0-127\//);
  await page.getByRole("button",{name:C.ui.mute,exact:true}).click();
  await page.getByRole("button",{name:new RegExp(C.audio.open)}).click();
  const dialog=page.getByRole("dialog");
  const queue=C.audio.tracks,letter=queue.find(t=>t.id===C.audio.letterTrack);
  const next=queue[(queue.indexOf(letter)+1)%queue.length];
  await dialog.getByRole("button",{name:C.audio.categories.find(c=>c.id===letter.category).label,exact:true}).click();
  await dialog.getByRole("button",{name:new RegExp(letter.title)}).click();
  await expect(dialog.getByText(C.audio.playing,{exact:true})).toBeVisible();
  await dialog.getByRole("button",{name:C.audio.next,exact:true}).click();
  await expect(dialog.getByRole("heading",{name:next.title})).toBeVisible();
  await dialog.getByRole("button",{name:C.audio.previous,exact:true}).click();
  await expect(dialog.getByRole("heading",{name:letter.title})).toBeVisible();
  await dialog.getByRole("button",{name:C.ui.pause,exact:true}).click();
  await expect(dialog.getByText(C.audio.paused,{exact:true})).toBeVisible();
  await dialog.getByRole("button",{name:C.ui.close,exact:true}).click();
  await page.getByRole("button",{name:C.theatre.map,exact:true}).click();
  const feedback=dialog.getByRole("switch",{name:C.feedback.label,exact:true});
  await feedback.uncheck();
  await page.reload();
  await expect(page.getByRole("button",{name:C.ui.unmute,exact:true})).toBeVisible();
  await page.getByRole("button",{name:C.prologue.skip,exact:true}).click();
  await setControls(page);
  await page.getByRole("button",{name:C.theatre.map,exact:true}).click();
  await expect(feedback).not.toBeChecked();
  await feedback.check();
  await dialog.getByRole("button",{name:C.ui.close,exact:true}).click();
  const auto=page.getByRole("switch",{name:C.journeyBar.auto,exact:true});
  if(await auto.evaluate(el=>"switch" in el))expect(await auto.evaluate(el=>el.switch)).toBe(true);
  await page.getByRole("button",{name:C.theatre.map,exact:true}).click();
  await page.getByRole("navigation",{name:C.ui.navLabel}).getByRole("button",{name:C.chapters[2].label,exact:true}).click();
  const img=page.getByAltText(C.memories.photos[0].alt);
  await expect(img).toBeVisible();
  await expect.poll(()=>img.evaluate(el=>el.complete&&el.naturalWidth>0)).toBe(true);
});

test("objects carry the story: hold, untie, unfold and release; the map restores each keepsake", async ({ page, isMobile }) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  // Real browser touch input catches native pan cancellation on SVG artwork;
  // a synthetic pointermove or mouse drag alone would miss it.
  const touch=!isMobile?await page.context().newCDPSession(page):null;
  if(touch)await touch.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:1});
  const finger=(type,x,y)=>touch.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y}]});
  await page.goto("/");
  const button=name=>page.getByRole("button",{name,exact:true});
  const current=async i=>{const room=page.locator(`[data-room="${i}"]`);await expect(room).toBeVisible();await expect(room).not.toHaveAttribute("inert","");};
  // One uninterrupted drag: this must work without three individual clicks.
  await page.evaluate(()=>document.fonts.ready.then(()=>{}));
  await page.locator(".quest-map").scrollIntoViewIfNeeded();
  const starButtons=[1,2,3].map(i=>button(`${C.prologue.gather} ${i}`));
  for(const star of starButtons)await expect(star).toBeInViewport({ratio:1});
  const stars=await Promise.all(starButtons.map(star=>star.boundingBox()));
  for(let i=0;i<stars.length;i++){
    const r=stars[i];await page.mouse.move(r.x+r.width/2,r.y+r.height/2,{steps:i?12:1});
    if(!i)await page.mouse.down();
  }
  await page.mouse.up();
  for(const star of starButtons)await expect(star).toHaveAttribute("aria-pressed","true");
  await button(C.prologue.skip).click();
  const stage=page.getByRole("region",{name:C.theatre.label});
  await expect(stage).toBeVisible();
  await setControls(page);
  await page.getByRole("switch",{name:C.journeyBar.auto}).uncheck();
  async function revisit(i){
    await button(C.theatre.map).click();await button(C.chapters[i].label).click();
    await current(i);
  }
  async function tug(name,dy) {
    const r=await button(name).boundingBox();
    const x=r.x+r.width/2,y=r.y+r.height*(name===C.theatre.envelopeAction ? .81 : .5);
    if(touch){
      await finger("touchStart",x,y);
      for(let j=1;j<=12;j++)await finger("touchMove",x,y+dy*j/12);
      await finger("touchEnd");
    }else{
      await page.mouse.move(x,y);await page.mouse.down();
      await page.mouse.move(x,y+dy,{steps:12});await page.mouse.up();
    }
  }
  await stage.focus();
  await page.keyboard.press("PageDown");await current(1);
  await page.keyboard.press("PageUp");await current(0);
  const moon=await button(C.theatre.moonAction).boundingBox();
  if(touch)await finger("touchStart",moon.x+moon.width/2,moon.y+moon.height/2);
  else{await page.mouse.move(moon.x+moon.width/2,moon.y+moon.height/2);await page.mouse.down();}
  await expect(pickButton(page,0)).toBeVisible();
  if(touch)await finger("touchEnd");else await page.mouse.up();
  await pickGarden(page);
  await button(C.garden.arrangements[2].label).click();
  await button(C.garden.tagTitle).click();
  await tug(C.theatre.ribbonAction,17); // An unfinished pull must stay here.
  await current(1);
  await tug(C.theatre.ribbonAction,76);await current(2);
  const photo=await page.locator(".photograph-button").boundingBox();
  await page.mouse.move(photo.x+photo.width*.76,photo.y+photo.height*.5);
  await page.mouse.down();await page.mouse.move(photo.x+photo.width*.18,photo.y+photo.height*.5,{steps:12});await page.mouse.up();
  await current(2);
  await tug(C.flow.peel,83);
  await expect(page.getByText(C.memories.photos[1].note,{exact:true})).toBeVisible();
  await tug(C.theatre.envelopeAction,78);await current(3);
  await expect(page.locator(".letter-writing")).not.toHaveText("");
  await button(C.flow.candlePause).click();
  const words=await page.locator(".letter-writing").innerText();
  await tug(C.theatre.foldAction,-72);await current(4);
  await button(C.theatre.releaseLetter).click();
  await expect(page.locator(".sky-lantern")).toContainText(C.theatre.letterWish);
  await revisit(3);
  await expect(button(C.ui.resume)).toBeVisible();
  await expect(page.locator(".letter-writing")).toHaveText(words,{useInnerText:true});
  await button(C.letter.reveal).click();
  const paper=page.locator(".letter-scroll");
  if(await paper.evaluate(el=>el.scrollHeight>el.clientHeight+2)){
    if(isMobile){await paper.focus();await page.keyboard.press("PageDown");}
    else{await paper.hover();await page.mouse.wheel(0,190);}
    await expect.poll(()=>paper.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  }else await expect(paper.locator(".letter-writing .letter-signature")).toBeInViewport();
  await current(3);
  await revisit(2);
  await expect(page.locator(".photo-note")).toContainText(C.memories.photos[1].note);
  await revisit(1);
  await expect(button(C.garden.arrangements[2].label)).toHaveAttribute("aria-pressed","true");
  await expect(page.getByText(C.garden.tagNote,{exact:true})).toBeVisible();
  await button(C.theatre.map).click();
  await button(C.prologue.replay).click();
  await expect(button(`${C.prologue.gather} 1`)).toHaveAttribute("aria-pressed","false");
  await button(C.prologue.skip).click();
  await button(C.theatre.moonAction).focus();await page.keyboard.press("Enter");
  await current(1);
  await expect(pickButton(page,0)).toBeVisible();
  await expect(button(C.theatre.ribbonAction)).toHaveCount(0);
});

test("one star gathers every flower, unfolds every photograph and reads the full letter before the birthday card", async ({page})=>{
  test.setTimeout(150000);
  // The photo soundtrack tests cover real media time; this run exercises the
  // same journey with the reading cadence used when no photo clips are set.
  const server=await createServer({logLevel:"error",server:{host:"127.0.0.1",port:0,hmr:false},
    plugins:[{name:"reading-cadence-fixture",enforce:"pre",
      load(id){if(id==="\0virtual:photo-soundtracks")return "export default {};";}
    }]});
  try{
    await server.listen();
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.clock.install();
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.evaluate(()=>{
      window.traceNight={places:new Set(),sequence:new Set(),prints:new Set(),notes:new Set(),letter:""};
      const record=()=>{
        const room=document.querySelector(".sky-story [data-room]:not([inert]):not([hidden])");
        if(!room)return;
        const n=room.getAttribute("data-room");window.traceNight.places.add(n);
        if(n==="1"){
          const heading=room.querySelector(".picking-flowers .flower-inscription h2");
          if(heading)window.traceNight.sequence.add(heading.textContent);
          if(room.querySelector(".ribbon-grip"))window.traceNight.sequence.add("wrapped");
        }
        if(n==="2"){
          window.traceNight.sequence.add("photos");
          const print=room.querySelector(".photograph-button img")?.getAttribute("src");
          if(print)window.traceNight.prints.add(print);
          const back=room.querySelector(".polaroid-face.back:not([inert]) .photo-note p");
          if(back)window.traceNight.notes.add(back.textContent);
        }
        if(n==="3")window.traceNight.letter=room.querySelector(".letter-writing")?.textContent||"";
      };
      new MutationObserver(record).observe(document.querySelector("#root"),{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["inert","hidden","src"]});
    });
    await page.getByRole("button",{name:C.prologue.skip,exact:true}).click();
    for(let step=0;step<55;step++){
      if(await page.getByRole("article",{name:C.finale.openCard}).count())break;
      await page.clock.runFor(8000);
    }
    await expect(page.getByRole("article",{name:C.finale.openCard})).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const log=await page.evaluate(()=>({places:[...traceNight.places],sequence:[...traceNight.sequence],prints:[...traceNight.prints],notes:[...traceNight.notes],letter:traceNight.letter}));
    expect(log.places).toEqual(["0","1","2","3","4","5"]);
    expect(log.sequence).toEqual([...stems.map(id=>C.garden.flowers[id].name),"wrapped","photos"]);
    expect(log.prints).toEqual(C.memories.photos.map(p=>p.src));
    expect(log.notes).toEqual(C.memories.photos.map(p=>p.note));
    expect(log.letter).toContain(C.letter.closing);
    expect(errors).toEqual([]);
  }finally{await server.close();}
});

test("lingering freezes the score and a single resume continues it",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});await page.clock.install();
  await page.goto("/");
  await page.getByRole("button",{name:C.prologue.skip,exact:true}).click();
  await setControls(page);
  const auto=page.getByRole("switch",{name:C.journeyBar.auto,exact:true});
  await auto.uncheck();
  await page.clock.runFor(C.flow.pacing.moon*2);
  await expect(page.getByRole("button",{name:C.theatre.moonAction,exact:true})).toBeVisible();
  await auto.check();
  await page.clock.runFor(C.flow.pacing.moon+C.flow.pacing.touchRest+1500);
  await expect(pickButton(page,0)).toBeVisible();
  await auto.uncheck();
  await page.clock.runFor(20000);
  await expect(pickButton(page,0)).toBeVisible();
  await auto.check();
  // Neither the headline alone nor the time spent lingering pays for the dedication.
  await page.clock.runFor(C.flow.pacing.touchRest+4500);await expect(pickButton(page,0)).toBeVisible();
  await page.clock.runFor(6800);await expect(pickButton(page,1)).toBeVisible();
  await auto.uncheck();await pickGarden(page,1);
  // A one-stroke flower brush should change the note under the finger.
  const first=page.locator('[data-bloom="black"]').first(),second=page.locator('[data-bloom="pink"]').first();
  const a=await first.boundingBox(),b=await second.boundingBox();
  await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:15});await page.mouse.up();
  await expect(page.getByText(C.garden.flowers.pink.note,{exact:true})).toBeVisible();
  await page.getByRole("button",{name:C.theatre.map,exact:true}).click();
  await expect(page.locator("body")).not.toContainText(/\bAct\s+(?:[IVX]+|\d+)\b/);
});

test("scroll reveals a neighboring place, preserves discoveries and allows an encore",async({page,isMobile})=>{
  await page.goto("/");
  const button=(name,scope=page)=>scope.getByRole("button",{name,exact:true});
  await button(C.prologue.skip).click();
  await setControls(page);
  const bar=page.getByRole("navigation",{name:C.journeyBar.label});
  const stage=page.getByRole("region",{name:C.theatre.label}),port=stage.locator(".scene-scrollport");
  const stop=i=>button(`${C.journeyBar.jump}: ${C.chapters[i].label}`,bar);
  const progress=bar.getByRole("progressbar",{name:C.journeyBar.progress});
  async function here(i){
    await expect(page.getByRole("group",{name:C.chapters[i].label,exact:true})).toBeVisible();
    await expect(progress).toHaveAttribute("aria-valuenow",String(i+1));
    await expect(bar.getByRole("button",{name:`${C.journeyBar.jump}: ${C.chapters[i].label}`,exact:true,includeHidden:true})).toHaveAttribute("aria-current","step");
  }
  const art=page.locator(".bouquet-art");
  const corner=()=>art.evaluate(svg=>{
    const box=svg.getBoundingClientRect();
    return [...svg.querySelectorAll("[data-flower]")].filter(el=>{
      const head=el.querySelector(".sprig-head").getBoundingClientRect();
      return getComputedStyle(el).visibility==="visible"&&Number(getComputedStyle(el).opacity)>.98&&
        head.x+head.width/2>box.x+box.width/2&&head.y+head.height/2>box.y+box.height/2;
    }).map(el=>el.dataset.flower);
  });
  async function flower(i){
    const item=C.garden.flowers[stems[i]];
    await expect(pickButton(page,i)).toBeEnabled();
    await expect(page.getByRole("heading",{name:item.name,exact:true})).toBeVisible();
    await expect(page.locator(".flower-meaning")).toContainText(item.meaning);
    await expect(page.locator(".flower-for-you")).toContainText(item.note);
    await expect(page.locator(".gather-ledger small")).toHaveText(`${i} / ${stems.length} ${C.garden.picking.gathered}`);
    await expect(progress).toHaveAttribute("aria-valuenow","2");
    await expect(button(C.theatre.ribbonAction)).toHaveCount(0);
    expect(await corner()).toEqual(stems.slice(0,i));
  }
  const rememberArt=()=>art.evaluate(svg=>{window.originalSprigs=[...svg.querySelectorAll("[data-flower]")];});
  const sameArt=()=>art.evaluate(svg=>{
    const now=[...svg.querySelectorAll("[data-flower]")];
    return now.length===window.originalSprigs.length&&now.every((el,i)=>el===window.originalSprigs[i]);
  });
  await here(0);
  await bar.getByRole("switch",{name:C.journeyBar.auto}).uncheck();
  if(!isMobile){
    const touch=await page.context().newCDPSession(page);
    await touch.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:1});
    const r=await port.boundingBox(),x=r.x+r.width*.48,y=r.y+r.height*.79;
    const finger=(type,py)=>touch.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y:py}]});
    await finger("touchStart",y);
    for(let j=1;j<=8;j++)await finger("touchMove",y-r.height*.04*j);
    // Both actual places must appear before release, rather than triggering
    // a canned scene change at the end of the gesture.
    await expect.poll(()=>port.evaluate(el=>{
      const p=el.scrollTop/el.clientHeight,box=el.getBoundingClientRect(),next=el.querySelector('[data-room="1"]')?.getBoundingClientRect();
      return p>.1&&p<.75&&next?.top<box.bottom&&next.top>box.top;
    })).toBe(true);
    for(let j=1;j<=8;j++)await finger("touchMove",y-r.height*(.32+.04*j));
    await finger("touchEnd");await here(1);
    await flower(0);await rememberArt();
    const first=art.locator('[data-flower="black"]'),pose=await first.getAttribute("transform");
    await finger("touchStart",y);
    for(let j=1;j<=7;j++)await finger("touchMove",y-r.height*.04*j);
    await expect.poll(()=>first.getAttribute("transform")).not.toBe(pose);
    expect(await sameArt()).toBe(true); // The actual specimen moves under a held finger.
    for(let j=8;j<=16;j++)await finger("touchMove",y-r.height*.04*j);
    await finger("touchEnd");await flower(1);
    await touch.send("Emulation.setTouchEmulationEnabled",{enabled:false});
    await stage.focus();await page.keyboard.press("PageUp");await flower(0);
  }else{
    await stage.focus();await page.keyboard.press("PageDown");await here(1);
    await flower(0);await rememberArt();
    await page.keyboard.press("PageDown");await flower(1);
    await page.keyboard.press("PageUp");await flower(0);
  }
  for(let i=0;i<stems.length;i++){
    await flower(i);
    if(i===2){
      await stop(3).click();await here(3);
      await stop(1).click();await here(1);await flower(i);
    }
    if(!isMobile){
      await port.hover({position:{x:15,y:95}});await page.mouse.wheel(0,Math.round((await port.boundingBox()).height*.85));
    }else{await stage.focus();await page.keyboard.press("PageDown");}
  }
  await expect.poll(corner,{intervals:[30,60,80]}).toEqual(stems);
  await expect(button(C.theatre.ribbonAction)).toBeVisible();
  expect(await sameArt()).toBe(true);
  await button(C.garden.arrangements[2].label).click();
  const bouquet=page.locator(".bouquet-stage");
  await expect(bouquet).toHaveAttribute("aria-busy","false");
  await button(C.garden.replay).click();
  // The bunch opens first, the paper folds, then the bow and tag appear.
  await page.waitForFunction(()=>{
    const opacity=s=>Number(document.querySelector(s).getAttribute("opacity"));
    return opacity(".wrap-front")>.05&&opacity(".ribbon-fastening")===0&&opacity(".tag-settling")===0;
  });
  await expect(bouquet).toHaveAttribute("aria-busy","false");
  expect(await sameArt()).toBe(true);
  if(!isMobile){await port.hover({position:{x:14,y:100}});await page.mouse.wheel(0,650);}
  else{await stage.focus();await page.keyboard.press("PageDown");}
  await here(2);
  const read=page.getByRole("switch",{name:C.journeyBar.showNote});
  await read.check();await expect(page.locator(".photo-note")).toContainText(C.memories.photos[0].note);
  await stage.focus();await page.keyboard.press("PageUp");await here(1);await expect(button(C.garden.arrangements[2].label)).toHaveAttribute("aria-pressed","true");
  await stop(2).click();await here(2);await expect(read).toBeChecked();
  // Switching to reduced motion at runtime still gives a complete, replayable show.
  await page.emulateMedia({reducedMotion:"reduce"});
  await stop(4).click();await here(4);
  await page.clock.install();
  await button(C.finale.blow).click();
  const card=page.getByRole("article",{name:C.finale.openCard});
  await page.clock.runFor(44000);
  await here(5);await expect(card).toBeVisible();
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
  await button(C.journeyBar.encore,bar).click();
  await here(4);
  await expect(page.locator(".birthday-inscription")).toHaveCount(0);
  const firstLantern=page.locator(".dedication-lantern").first();
  await page.clock.runFor(6600);
  await expect(firstLantern).toBeVisible();
  await expect(firstLantern.locator("bdi")).toHaveText(C.celebration.lines[0]);
  await page.clock.runFor(38000);
  await expect(card).toBeVisible();
  await here(5);
});

test("the full-screen fireworks and dedication lead into six staggered message lanterns",async({page,isMobile})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.clock.install();
  await page.goto("/");
  const button=(name,scope=page)=>scope.getByRole("button",{name,exact:true});
  await button(C.prologue.skip).click();
  await setControls(page);
  await page.getByRole("switch",{name:C.journeyBar.auto}).uncheck();
  const frame=page.getByRole("switch",{name:C.journeyBar.phonePreview});
  if(await frame.isVisible())await frame.check();
  await button(`${C.journeyBar.jump}: ${C.chapters[4].label}`).click();
  const stage=page.getByRole("region",{name:C.theatre.label});
  const stop=page.getByRole("button",{name:`${C.journeyBar.jump}: ${C.chapters[5].label}`,exact:true,includeHidden:true});
  const port=stage.locator(".scene-scrollport");
  const sky=page.getByRole("region",{name:C.celebration.label}),lights=sky.locator(".dedication-lantern"),last=lights.last();
  const cardRoom=page.getByRole("group",{name:C.chapters[5].label,exact:true});
  const current=()=>page.locator(".journey-stops [aria-current=step]");
  const tryForward=async()=>{
    await stage.focus();await page.keyboard.press("PageDown");
    await port.dispatchEvent("wheel",{deltaY:900});
    await port.evaluate(el=>{el.scrollTop=el.scrollHeight;});
    await page.clock.runFor(400);
    await expect(current()).toHaveText(C.chapters[4].short);
    await expect(page.locator(".birthday-inscription")).toHaveCount(0);
    await expect(stop).toHaveCount(0);
  };
  await expect(button(C.finale.blow)).toBeVisible();
  await tryForward();
  await button(C.theatre.map).click();
  const map=page.getByRole("dialog");
  await expect(button(C.chapters[5].label,map)).toHaveCount(0);
  await button(C.ui.close,map).click();
  // Script each flight explicitly; wall-clock time spent on locator actions
  // must not make later releases elapse on a busy WebKit worker.
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
  await button(C.finale.blow).click();
  await expect(button(C.journeyBar.controls)).toHaveAttribute("aria-expanded","false");
  await expect(sky.getByRole("heading",{name:C.celebration.greeting})).toBeVisible();
  await expect(sky.getByText(C.celebration.tagline,{exact:true})).toBeVisible();
  await page.clock.runFor(1800);
  await expect(sky).toHaveAttribute("data-phase","fireworks");
  await expect(lights).toHaveCount(0);
  const canvas=await page.locator(".shared-night-surface").boundingBox(),viewport=page.viewportSize();
  expect(canvas.width).toBeCloseTo(viewport.width,0);
  expect(canvas.height).toBeCloseTo(viewport.height,0);
  expect((await sky.boundingBox()).width).toBeGreaterThanOrEqual(viewport.width-4);
  await page.clock.runFor(4900);
  const translation=sky.getByRole("complementary",{name:C.celebration.english});
  const sendOn=button(C.celebration.sendOn,sky);
  for(let i=0;i<C.celebration.lines.length;i++){
    const light=lights.nth(i);
    await expect(light).toBeVisible();
    await expect(light).toHaveText(C.celebration.lines[i]);
  }
  await expect(sky.locator(".dedication-lantern:not(.dedication-light):not([hidden])")).toHaveCount(0);
  await lights.nth(1).click();
  await expect(translation.getByText(C.celebration.lines[1],{exact:true})).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(translation).toHaveCount(0);
  const {lines,phrases,quietFireworksDuration,hold,dedicationStagger,drift}=C.celebration;
  const messageLights=sky.locator(".dedication-lantern:not(.dedication-light)");
  await expect(messageLights).toHaveCount(6);
  expect(phrases.filter(({text,english})=>!text.includes("❤️")&&english==="I love you ❤️")).toHaveLength(3);
  expect(phrases.filter(({text,english})=>!text.includes("❤️")&&english==="Happy birthday!")).toHaveLength(3);
  const firstRelease=(quietFireworksDuration+hold+(lines.length-1)*dedicationStagger+drift)*1000;
  await page.clock.runFor(Math.round(firstRelease)-6700+250);
  const spots=new Set();
  for(const [i,item] of phrases.entries()){
    const light=messageLights.nth(i);
    await expect(light).toBeVisible();
    await expect(messageLights.and(sky.locator(":not([hidden])"))).toHaveCount(Math.min(i+1,5));
    await expect(sky.getByText(item.language,{exact:false})).toHaveCount(0);
    await expect(light.locator("bdi")).toHaveText(item.text);
    await expect(light.locator("bdi")).toHaveAttribute("lang",item.lang);
    await expect(light).toBeInViewport();
    spots.add(await light.evaluate(el=>`${Math.round(parseFloat(el.style.left)/10)},${el.style.getPropertyValue("--rise")}`));
    // Touch or click the first lantern; press Enter on the others.
    if(i===0)await (isMobile?light.tap():light.click());
    else {await light.focus();await page.keyboard.press("Enter");}
    await expect(sky).toHaveAttribute("data-paused","true");
    await expect(translation.getByText(item.english,{exact:true})).toBeVisible();
    await expect(translation.getByText(item.text,{exact:true})).toBeVisible();
    await expect(translation.getByText(`${item.language} · ${C.celebration.english}`,{exact:true})).toBeVisible();
    await expect(sendOn).toBeFocused();
    if(i===0){
      const frozen=await light.getAttribute("style");
      await page.clock.runFor(24000);
      await expect(light).toHaveAttribute("style",frozen);
      await expect(sky.locator(".dedication-light:not([hidden])")).toHaveCount(0);
      await expect(stop).toHaveCount(0);
    }
    await sendOn.click();
    await expect(sky).toHaveAttribute("data-paused","false");
    if(i+1<phrases.length){
      await page.clock.runFor(500);
      await expect(messageLights.nth(i+1)).toBeHidden();
      await page.clock.runFor(500);
    }
  }
  expect(spots.size).toBe(6);
  await expect(last).toBeVisible();
  await expect(last).toHaveText(C.celebration.phrases.at(-1).text);
  await tryForward();
  // Time in the map must not let the last lantern fade or unlock the card.
  await setControls(page);
  await button(C.theatre.map).click();
  await page.clock.runFor(14000);
  await expect(button(C.chapters[5].label,map)).toHaveCount(0);
  await button(C.ui.close,map).click();
  await expect(last).toBeVisible();
  await page.clock.runFor(10000);
  await expect(cardRoom.getByRole("heading",{name:C.finale.birthday})).toBeInViewport();
  await expect(current()).toHaveText(C.chapters[5].short);
  await expect(cardRoom).toBeFocused();
  await stage.focus();await page.keyboard.press("PageUp");await page.clock.runFor(500);
  await expect(current()).toHaveText(C.chapters[4].short);
  await stage.focus();await page.keyboard.press("PageDown");await page.clock.runFor(500);
  await expect(current()).toHaveText(C.chapters[5].short);
});
