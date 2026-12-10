import C from "../../data/keepsakeContent";

// The last stop doesn't enter the native scroll range until the show ends.
// The garden occupies a run of snap points ending at the wrapping table.
export const stemCount=C.garden.pickingOrder.length;
export const skyAct=C.chapters.findIndex(c=>c.id==="full-moon");
export const cardAct=C.chapters.findIndex(c=>c.id==="birthday-card");
export const chapterCount=cardUnlocked=>cardUnlocked?C.chapters.length:cardAct;
export const gardenOffset=page=>Math.max(0,Math.min(stemCount,page-1));
export const pageFor=(act,step=0)=>act===1?1+step:act>1?act+stemCount:0;
export const placeAt=page=>page<1?page:page<=1+stemCount?1:page-stemCount;
