import {test,expect} from "./silent.js";
import {createServer} from "vite";
import {copyFile,mkdir,mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import C from "../src/data/keepsakeContent.js";
import {setControls} from "./controls";

test("the compact controls leave the photograph in focus and the viewer keeps its original proportions",async({page,isMobile})=>{
  await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
  const btn=name=>page.getByRole("button",{name,exact:true});
  await btn(C.prologue.skip).click();
  await expect(btn(C.journeyBar.controls)).toHaveAttribute("aria-expanded","false");
  await expect(btn(C.theatre.map)).toHaveCount(0);
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow","1");
  await setControls(page);
  await page.getByRole("switch",{name:C.journeyBar.auto}).uncheck();
  if(!isMobile){
    const frame=page.getByRole("switch",{name:C.journeyBar.phonePreview});
    await frame.check();await expect(page.locator(".device-status")).toBeVisible();
    await frame.uncheck();await expect(page.locator(".device-status")).toBeHidden();
  }
  await btn(`${C.journeyBar.jump}: ${C.chapters[2].label}`).click();
  await setControls(page,false);
  const front=page.locator(".polaroid-face.front");
  await expect.poll(async()=>(await front.locator(".photograph-window").boundingBox())?.height||0).toBeGreaterThan(page.viewportSize().height*.5);
  await expect(page.locator(".polaroid-face.back")).toBeHidden();
  await btn(C.memories.fullPhoto).click();
  const viewer=page.getByRole("dialog"),im=viewer.getByAltText(C.memories.photos[0].alt);
  await expect(im).toBeVisible();await expect(im).toHaveCSS("object-fit","contain");
  await viewer.getByRole("button",{name:`${C.ui.next} ${C.memories.photoLabel}`,exact:true}).click();
  await expect(viewer.getByAltText(C.memories.photos[1].alt)).toBeVisible();
  await page.keyboard.press("Escape");await expect(viewer).toHaveCount(0);
  await expect(front.getByAltText(C.memories.photos[1].alt)).toBeVisible();
  await expect(btn(C.memories.fullPhoto)).toBeFocused();
});

test.describe("gallery navigation",()=>{
  test.use({serviceWorkers:"block"});
  test("the ordered gallery stops at both ends and lets you swipe back",async({page})=>{
    await page.route("**/photos/*",route=>route.fulfill({path:"public/art/lake-night.webp",contentType:"image/webp"}));
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.clock.install();await page.goto("/");
    const btn=(name,scope=page)=>scope.getByRole("button",{name,exact:true});
    const previous=`${C.ui.previous} ${C.memories.photoLabel}`,next=`${C.ui.next} ${C.memories.photoLabel}`;
    await btn(C.prologue.skip).click();
    await setControls(page);
    await btn(`${C.journeyBar.jump}: ${C.chapters[2].label}`).click();
    await setControls(page,false);
    const photos=C.memories.photos,last=photos.length-1,print=page.locator(".photograph-button");
    const show=i=>expect(print.locator("img")).toHaveAttribute("src",photos[i].src);
    async function swipe(forward){
      const {x,y,width,height}=await print.boundingBox();
      await page.mouse.move(x+width*(forward ? .8 : .2),y+height*.5);
      await page.mouse.down();
      await page.mouse.move(x+width*(forward ? .2 : .8),y+height*.5,{steps:8});
      await page.mouse.up();
      await page.clock.runFor(350);
    }
    await show(0);await expect(btn(previous)).toBeDisabled();
    await swipe(false);await show(0);
    for(let i=1;i<photos.length;i++){await swipe(true);await show(i);}
    await expect(btn(next)).toBeDisabled();
    await swipe(true);await show(last);
    await page.clock.runFor(30000);
    await show(last);
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow","3");
    await swipe(false);await show(last-1);

    await btn(C.memories.fullPhoto).click();
    const viewer=page.getByRole("dialog"),image=viewer.locator(".lightbox-mat img");
    await page.keyboard.press("ArrowRight");
    await expect(image).toHaveAttribute("src",photos[last].src);
    await expect(btn(next,viewer)).toBeDisabled();
    await page.keyboard.press("ArrowRight");
    await expect(image).toHaveAttribute("src",photos[last].src);
    for(let i=last-1;i>=0;i--)await page.keyboard.press("ArrowLeft");
    await expect(btn(previous,viewer)).toBeDisabled();
    await page.keyboard.press("ArrowLeft");
    await expect(image).toHaveAttribute("src",photos[0].src);
  });
});

test("matching photo songs drive Auto-glide, while swipes still switch clips immediately",async({page})=>{
  const publicDir=await mkdtemp(path.join(tmpdir(),"keepsake-photo-clips-"));
  let server;
  try{
    const opener=C.audio.tracks.find(t=>t.id===C.audio.initialTrack).src;
    const pair=["/audio/songs/photo-1.mp3","/audio/songs/photo-2.mp3"];
    await mkdir(path.join(publicDir,"audio","songs"),{recursive:true});
    await Promise.all([[opener,opener],["/audio/moonlit-prelude.mp3",pair[0]],["/audio/by-candlelight.mp3",pair[1]]]
      .map(([from,to])=>copyFile(`public${from}`,`${publicDir}${to}`)));
    server=await createServer({publicDir,logLevel:"error",server:{host:"127.0.0.1",port:0,hmr:false}});
    await server.listen();
    await page.route("**/photos/*",route=>route.fulfill({path:"public/art/lake-night.webp",contentType:"image/webp"}));
    await page.addInitScript(()=>{
      window.musicDecks=[];
      window.Audio=new Proxy(Audio,{construct(ctor,args){const el=Reflect.construct(ctor,args);musicDecks.push(el);return el;}});
    });
    const playing=src=>page.waitForFunction(src=>musicDecks.some(el=>el.currentSrc.endsWith(src)&&!el.paused&&el.currentTime>.1),src,{timeout:8000});
    const finish=src=>page.evaluate(src=>{
      const el=musicDecks.find(el=>el.currentSrc.endsWith(src)&&!el.paused);
      el.currentTime=el.duration-.15;
    },src);
    const btn=name=>page.getByRole("button",{name,exact:true});
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.clock.install();
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
    await btn(C.prologue.skip).click();
    const openingSong=C.audio.tracks.find(t=>t.id===C.audio.initialTrack);
    await playing(opener);
    await btn(`${C.ui.pause} ${openingSong.title}`).click();
    await setControls(page);
    await btn(`${C.journeyBar.jump}: ${C.chapters[2].label}`).click();
    await setControls(page,false);
    await playing(pair[0]);
    await btn(`${C.ui.pause} ${C.memories.photoLabel} 1`).click();
    await btn(C.memories.fullPhoto).click();
    await playing(pair[0]);
    await page.keyboard.press("Escape");
    await page.clock.runFor(24000);
    await expect(page.locator(".gallery-count strong")).toHaveText("01");
    await expect(page.locator(".photo-note")).toBeVisible();

    await finish(pair[0]);
    await expect(page.locator(".gallery-count strong")).toHaveText("02");
    await playing(pair[1]);
    await setControls(page);
    await page.getByRole("switch",{name:C.journeyBar.auto}).uncheck();
    await setControls(page,false);
    const print=page.locator(".photograph-button");
    const {x,y,width,height}=await print.boundingBox();
    await page.mouse.move(x+width*.2,y+height*.5);
    await page.mouse.down();
    await page.mouse.move(x+width*.8,y+height*.5,{steps:8});
    await page.mouse.up();
    await expect(page.locator(".gallery-count strong")).toHaveText("01");
    await playing(pair[0]);
    await finish(pair[0]);
    await page.waitForFunction(src=>musicDecks.some(el=>el.currentSrc.endsWith(src)&&el.ended),pair[0]);
    await expect(page.locator(".gallery-count strong")).toHaveText("01");
    await btn(`${C.ui.next} ${C.memories.photoLabel}`).click();
    await playing(pair[1]);
    await page.getByRole("button",{name:new RegExp(`^${C.audio.open}:`)}).click();
    const list=page.getByRole("dialog");
    const reminders=C.audio.categories.find(category=>category.id==="reminders");
    await expect(list.getByRole("button",{name:reminders.label,exact:true})).toHaveAttribute("aria-pressed","true");
    const clip1=list.getByRole("button",{name:`${C.memories.photoLabel} 1`,exact:true});
    await expect(list.getByRole("button",{name:`${C.memories.photoLabel} 2`,exact:true})).toBeVisible();
    await clip1.click();
    await playing(pair[0]);
    await expect(list.getByRole("switch",{name:C.audio.soundtrack})).not.toBeChecked();
  }finally{
    await server?.close();
    await rm(publicDir,{recursive:true,force:true});
  }
});

test("a long personal letter keeps its paragraphs and reading position",async({page})=>{
  // Serve the same components with a much longer editorial file, without
  // editing the gift, relying on its starter length, or changing production.
  const paragraph="There is room here to pause, to look back, and to read another page. ";
  const body=Array.from({length:80},(_,i)=>`Memory ${i+1}. ${paragraph.repeat(5)}`);
  const server=await createServer({logLevel:"error",server:{host:"127.0.0.1",port:0,hmr:false},
    plugins:[{name:"long-reading-fixture",enforce:"pre",transform(code,id){
      if(id.endsWith("/src/data/keepsakeContent.js"))return code.replace("export default keepsakeContent;",
        `keepsakeContent.letter.paragraphs=${JSON.stringify(body)}; export default keepsakeContent;`);
    }}]});
  try{
    await server.listen();
    await page.emulateMedia({reducedMotion:"reduce"});await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
    const btn=name=>page.getByRole("button",{name,exact:true});
    await btn(C.prologue.skip).click();await setControls(page);
    await btn(`${C.journeyBar.jump}: ${C.chapters[3].label}`).click();await setControls(page,false);
    const opener=btn(C.letter.readFull);
    await opener.click();
    const reader=page.getByRole("dialog"),paper=reader.locator(".folio-scroll");
    await expect(reader.locator(".folio-ink p")).toHaveCount(body.length+2);
    const ink=await page.locator(".letter-writing").textContent();
    const passage=()=>paper.evaluate(el=>{
      const y=el.getBoundingClientRect().top;
      return [...el.querySelectorAll("[data-passage]")].find(p=>p.getBoundingClientRect().bottom>y+1)?.dataset.passage;
    });
    await paper.evaluate(el=>el.scrollTop=el.scrollHeight*.53);
    const place=await passage();expect(Number(place)).toBeGreaterThan(25);
    await reader.getByRole("switch",{name:C.letter.textSize}).check();
    await expect.poll(passage).toBe(place);
    await expect(page.locator(".letter-writing")).toHaveText(ink);
    await btn(C.ui.close).click();await expect(opener).toBeFocused();
    await opener.click();await expect.poll(passage).toBe(place);
    await paper.evaluate(el=>el.scrollTop=el.scrollHeight);
    await expect(reader.locator(".letter-signature")).toBeInViewport();
    await page.keyboard.press("Escape");await expect(opener).toBeVisible();
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow","4");
    await page.reload();
    await expect(btn(C.savedPlace.letter)).toHaveCount(0);
    await expect(btn(C.prologue.skip)).toBeVisible();
  }finally{await server.close();}
});

test("landscape keeps the garden, gallery, letter and finale actions inside the scene",async({page})=>{
  await page.setViewportSize({width:734,height:375});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  const btn=name=>page.getByRole("button",{name,exact:true});
  await btn(C.prologue.skip).click();
  await setControls(page);await page.getByRole("switch",{name:C.journeyBar.auto}).uncheck();
  const stage=page.getByRole("region",{name:C.theatre.label});
  for(const [i,action] of [[1,`${C.garden.picking.pick}: ${C.garden.flowers[C.garden.pickingOrder[0]].name}`],
    [2,C.memories.fullPhoto],[3,C.letter.readFull],[4,C.finale.blow]]){
    await setControls(page);
    await btn(`${C.journeyBar.jump}: ${C.chapters[i].label}`).click();
    await setControls(page,false);
    await expect(btn(action)).toBeVisible();
    await expect.poll(async()=>{
      const [scene,target]=await Promise.all([stage.boundingBox(),btn(action).boundingBox()]);
      return !!(scene&&target&&target.y>=scene.y-2&&target.y+target.height<=scene.y+scene.height+2);
    },{message:`${action} should fit without scrolling the scene`}).toBe(true);
  }
  await page.clock.install();
  await btn(C.finale.blow).click();
  // Pick the first light before more lanterns fill the short landscape sky.
  await page.clock.runFor(11200);
  await btn(C.celebration.phrases[0].text).click();
  const [panel,continuation]=await Promise.all([page.locator(".lantern-translation").boundingBox(),btn(C.celebration.sendOn).boundingBox()]);
  expect(continuation.y).toBeGreaterThanOrEqual(panel.y);
  expect(continuation.y+continuation.height).toBeLessThanOrEqual(panel.y+panel.height);
});
