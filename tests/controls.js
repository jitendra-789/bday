import C from "../src/data/keepsakeContent.js";

export async function setControls(page,open=true){
  const toggle=page.getByRole("button",{name:C.journeyBar.controls,exact:true});
  await toggle.waitFor();
  if(await toggle.getAttribute("aria-expanded")!==String(open))await toggle.click();
}
