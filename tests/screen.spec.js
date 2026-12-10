import {test,expect} from "./silent.js";
import C from "../src/data/keepsakeContent.js";
import {setControls} from "./controls";

const btn=(page,name)=>page.getByRole("button",{name,exact:true});

test("when the browser cannot enter full screen the options explain how and return to the same scene",async({page,isMobile})=>{
  await page.addInitScript(()=>Object.defineProperty(document,"fullscreenEnabled",{get:()=>false}));
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await btn(page,C.prologue.skip).click();
  await setControls(page);
  const trigger=btn(page,C.journeyBar.fullscreen);
  await trigger.click();
  const help=page.getByRole("dialog",{name:C.fullView.title});
  await expect(help.getByText(isMobile?C.fullView.safari:C.fullView.browser)).toBeVisible();
  await expect(help.getByText(/Open as Web App/)).toBeVisible();
  await btn(help,C.finale.installDone).click();
  await expect(trigger).toBeFocused();
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow","1");
});

test("changing the available screen height fills the viewport without losing the garden stop",async({page})=>{
  await page.setViewportSize({width:430,height:810});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await btn(page,C.prologue.skip).click();
  await setControls(page);
  await page.getByRole("switch",{name:C.journeyBar.auto}).uncheck();
  await btn(page,`${C.journeyBar.jump}: ${C.chapters[1].label}`).click();
  await setControls(page,false);
  const [first,second,third]=C.garden.pickingOrder.map(id=>C.garden.flowers[id].name);
  for(const name of [first,second])await btn(page,`${C.garden.picking.pick}: ${name}`).click();
  const current=btn(page,`${C.garden.picking.pick}: ${third}`);
  for(const height of [932,785,932]){
    await page.setViewportSize({width:430,height});
    await expect(current).toBeInViewport();
    await expect.poll(async()=>Math.round((await page.locator(".phone-screen").boundingBox())?.height||0)).toBe(height);
    await expect(page.locator(".garden-run .flower-garden")).toHaveAttribute("data-garden-step","2");
  }
});
