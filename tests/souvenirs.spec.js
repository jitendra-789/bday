import {test,expect} from "./silent.js";
import sharp from "sharp";
import {createServer as webServer} from "node:http";
import {createServer as viteServer} from "vite";
import C from "../src/data/keepsakeContent.js";
import {setControls} from "./controls";

const btn=(page,name)=>page.getByRole("button",{name,exact:true});
async function card(page){
  await setControls(page);
  await page.getByRole("switch",{name:C.journeyBar.auto}).uncheck();
  await btn(page,`${C.journeyBar.jump}: ${C.chapters[4].label}`).click();
  await page.clock.install();
  await btn(page,C.finale.blow).click();
  await page.clock.runFor(44000);
  const article=page.getByRole("article",{name:C.finale.openCard});
  await expect(article.getByRole("heading",{name:C.finale.birthday})).toBeVisible();
  return article;
}
test("an offline birthday card downloads as a portrait PNG and can be reopened after relaunch",async({page,context})=>{
  await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)
    await new Promise(r=>navigator.serviceWorker.addEventListener("controllerchange",r,{once:true}));});
  await context.setOffline(true);await page.reload();await btn(page,C.prologue.skip).click();
  const article=await card(page);await btn(article,C.postcard.open).click();
  await expect(page.getByAltText(C.postcard.alt)).toBeVisible();
  const [file]=await Promise.all([page.waitForEvent("download"),page.getByRole("link",{name:C.postcard.download}).click()]);
  const im=sharp(await file.path());expect(await im.metadata()).toMatchObject({format:"png",width:1080,height:2340});
  // The centre of the print is the painted bouquet, not an empty background.
  const blooms=await im.extract({left:240,top:900,width:600,height:410}).stats();
  expect(blooms.channels[0].max).toBeGreaterThan(190);
  await page.reload();
  await expect(btn(page,C.savedPlace.card)).toHaveCount(0);
  await btn(page,C.prologue.skip).click();
  await expect(btn(page,C.theatre.moonAction)).toBeVisible();
});

async function cameraFixture(page,mode){
  await page.addInitScript(mode=>{
    window.cameraTest={mode,requests:[],frames:0,tracks:[]};
    Object.defineProperty(navigator,"mediaDevices",{configurable:true,value:{getUserMedia:async constraints=>{
      cameraTest.requests.push(constraints);
      if(cameraTest.mode==="denied")throw new DOMException("Denied","NotAllowedError");
      const canvas=document.createElement("canvas");canvas.width=160;canvas.height=120;
      const ctx=canvas.getContext("2d");ctx.fillRect(0,0,160,120);const stream=canvas.captureStream(10);
      cameraTest.tracks=stream.getTracks();
      const paint=setInterval(()=>{
        if(cameraTest.tracks.every(t=>t.readyState==="ended")){clearInterval(paint);return;}
        ctx.fillStyle=cameraTest.frames++%2?"#513552":"#bc9c70";ctx.fillRect(0,0,160,120);
      },80);
      if(cameraTest.mode==="pending")await new Promise(r=>cameraTest.allow=r);
      return stream;
    }}});
  },mode);
}

test("recording starts from the single prelude button and stops at the finale without showing recording UI",async({page})=>{
  await cameraFixture(page,"record");await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
  const opening=page.getByRole("region",{name:C.prologue.noteTitle});
  await expect(opening.locator("button")).toHaveCount(1);
  const start=btn(opening,C.prologue.skip);
  await expect(start).toHaveClass("gold-button");
  await expect(page.getByText(/camera|recording|\bREC\b/i)).toHaveCount(0);
  expect(await page.evaluate(()=>cameraTest.requests.length)).toBe(0);
  await start.click();
  await page.waitForFunction(()=>cameraTest.frames>=15);
  expect(await page.evaluate(()=>cameraTest.requests.map(r=>r.audio))).toEqual([false]);
  await expect(page.getByText(/recording|\bREC\b/i)).toHaveCount(0);
  const article=await card(page);
  await expect.poll(()=>page.evaluate(()=>cameraTest.tracks.every(t=>t.readyState==="ended"))).toBe(true);
  await expect(article.getByText(/video|film|recording/i)).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("denying camera or using a non-secure context enters normally without camera UI",async({page})=>{
  await cameraFixture(page,"denied");await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
  await btn(page,C.prologue.skip).click();
  await expect(btn(page,C.theatre.moonAction)).toBeVisible();
  await expect(page.getByText(/camera|recording/i)).toHaveCount(0);
  await page.addInitScript(()=>Object.defineProperty(window,"isSecureContext",{value:false}));
  await page.goto("/");
  await expect(page.getByText(/camera|recording/i)).toHaveCount(0);
  await btn(page,C.prologue.skip).click();
  await expect(btn(page,C.theatre.moonAction)).toBeVisible();
  expect(await page.evaluate(()=>cameraTest.requests.length)).toBe(0);
});

async function withCloudFixture(run){
  const uid="1e81a04e-128a-467d-aaf8-b1e7ec7bc111",now=Math.floor(Date.now()/1000);
  const token=[{alg:"HS256",typ:"JWT"},{sub:uid,exp:now+3600,iat:now,role:"authenticated"}].map(x=>Buffer.from(JSON.stringify(x)).toString("base64url")).join(".")+".Zml4dHVyZQ";
  const folder=`/storage/v1/object/nocturne-birthday-films/${uid}/`,calls=[],files=new Set();
  const server=webServer(async(req,res)=>{
    const chunks=[];for await(const c of req)chunks.push(c);
    const body=Buffer.concat(chunks);
    calls.push({method:req.method,url:req.url,size:body.length,type:req.headers["content-type"]});
    res.setHeader("access-control-allow-origin","*");res.setHeader("access-control-allow-headers","*");
    if(req.method==="OPTIONS"){res.writeHead(204);res.end();return;}
    if(req.url==="/auth/v1/signup"){
      res.writeHead(200,{"content-type":"application/json"});
      res.end(JSON.stringify({access_token:token,token_type:"bearer",expires_in:3600,refresh_token:"refresh-1",user:{id:uid,aud:"authenticated",role:"authenticated",is_anonymous:true}}));
      return;
    }
    if(req.url?.startsWith(folder)&&req.method==="POST"){
      if(req.headers.authorization!==`Bearer ${token}`||files.has(req.url)){
        res.writeHead(400,{"content-type":"application/json"});res.end(JSON.stringify({message:"Invalid session or duplicate video"}));return;
      }
      files.add(req.url);
      res.writeHead(200,{"content-type":"application/json"});
      res.end(JSON.stringify({Key:req.url.slice("/storage/v1/object/".length),Id:`obj-${files.size}`}));
      return;
    }
    res.writeHead(404);res.end();
  });
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const port=server.address().port;
  const dev=await viteServer({
    server:{port:0,host:"127.0.0.1",hmr:false},
    define:{"import.meta.env.VITE_SUPABASE_URL":JSON.stringify(`http://127.0.0.1:${port}`),"import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY":JSON.stringify("sb_publishable_test_key")},
  });
  await dev.listen();
  try{
    await run({address:dev.resolvedUrls.local[0],folder,calls,files});
  }finally{
    await dev.close();
    server.closeAllConnections();
    await new Promise(r=>server.close(r));
  }
}

test("a second visit can record and upload a distinct video with the same guest account",async({page,context})=>{
  await withCloudFixture(async({address,folder,calls,files})=>{
    const visit=async tab=>{
      await cameraFixture(tab,"record");await tab.emulateMedia({reducedMotion:"reduce"});
      await tab.goto(address);
      await expect(tab.getByText(/camera|recording|\bREC\b|birthday video/i)).toHaveCount(0);
      expect(await tab.evaluate(()=>cameraTest.requests.length)).toBe(0);
      await btn(tab,C.prologue.skip).click();
      await tab.waitForFunction(()=>cameraTest.frames>=15);
      await card(tab);
      await expect.poll(()=>tab.evaluate(()=>cameraTest.tracks.every(t=>t.readyState==="ended"))).toBe(true);
      await expect(tab.getByRole("dialog")).toHaveCount(0);
    };
    await visit(page);
    await expect.poll(()=>calls.filter(c=>c.url?.startsWith(folder)&&c.method==="POST").length).toBe(1);
    await page.close();
    const second=await context.newPage();
    await visit(second);
    expect(calls.filter(c=>c.url==="/auth/v1/signup"&&c.method==="POST")).toHaveLength(1);
    const uploads=()=>calls.filter(c=>c.url?.startsWith(folder)&&c.method==="POST");
    await expect.poll(()=>uploads().length).toBe(2);expect(files.size).toBe(2);
    for(const call of uploads()){
      expect(call.url.slice(folder.length)).toMatch(/^birthday-[0-9a-f-]{36}\.(webm|mp4)$/);
      expect(call.size).toBeGreaterThan(100);
    }
  });
});

test("mid-way stops upload immediately and offline recordings upload on reopen",async({page,context})=>{
  await withCloudFixture(async({address,folder,calls,files})=>{
    const uploads=()=>calls.filter(c=>c.url?.startsWith(folder)&&c.method==="POST");
    await cameraFixture(page,"record");await page.emulateMedia({reducedMotion:"reduce"});
    await page.goto(address);
    await btn(page,C.prologue.skip).click();
    await page.waitForFunction(()=>cameraTest.frames>=15);
    await setControls(page);
    await btn(page,C.theatre.map).click();
    await btn(page,C.prologue.replay).click();
    await expect.poll(()=>uploads().length).toBe(1);

    await page.evaluate(()=>{cameraTest.frames=0;});
    await btn(page,C.prologue.skip).click();
    await page.waitForFunction(()=>cameraTest.frames>=15);
    await context.setOffline(true);
    await setControls(page);
    await btn(page,C.theatre.map).click();
    await btn(page,C.prologue.replay).click();
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem("nocturne:pending-film"))).toBe("true");
    await expect.poll(()=>uploads().length).toBe(1);

    await page.close();
    await context.setOffline(false);
    const reopened=await context.newPage();
    await reopened.emulateMedia({reducedMotion:"reduce"});
    await reopened.goto(address);
    await expect.poll(()=>uploads().length).toBe(2);
    expect(files.size).toBe(2);
  });
});
