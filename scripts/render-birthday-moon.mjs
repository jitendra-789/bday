// Optional, offline artwork regeneration:
// node scripts/render-birthday-moon.mjs /path/to/2k_moon.jpg
// The equirectangular albedo map and Horizons record are credited in CREDITS.md.
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import C from "../src/data/keepsakeContent.js";

if(!process.argv[2])throw new Error("Pass the path to the 2K lunar surface map (see CREDITS.md).");
const {data:map,info}=await sharp(process.argv[2]).removeAlpha().greyscale().raw().toBuffer({resolveWithObject:true});
if(info.width!==2*info.height)throw new Error("Expected a 2:1 equirectangular map with longitude zero at the center.");
const m=C.birthMoon,rad=Math.PI/180,n=1400,radius=n*.47;
const pixels=Buffer.alloc(n*n*4);
const lon0=m.subObserverLon*rad,lat0=m.subObserverLat*rad,pole=m.northPoleAngle*rad,pa=m.subSolarAngle*rad;
const cp=Math.cos(pole),sp=Math.sin(pole),cl=Math.cos(lat0),sl=Math.sin(lat0);
// For a projected sphere, illuminated fraction k = (1 + cos(phase angle))/2.
// East on the celestial sky is LEFT in this north-up, unreversed view.
const sz=2*m.illuminatedPercent/100-1,side=Math.sqrt(1-sz*sz);
const sx=-side*Math.sin(pa),sy=side*Math.cos(pa);
let disc=0,lit=0;
for(let row=0;row<n;row++){
  const y=(n/2-row-.5)/radius;
  for(let col=0;col<n;col++){
    const x=(col+.5-n/2)/radius,rr=x*x+y*y;
    if(rr>=1)continue;
    const z=Math.sqrt(1-rr),east=x*cp+y*sp,north=-x*sp+y*cp;
    const lon=lon0+Math.atan2(east,z*cl-north*sl),lat=Math.asin(Math.max(-1,Math.min(1,north*cl+z*sl)));
    const u=((Math.floor((.5+lon/(2*Math.PI))*info.width)%info.width)+info.width)%info.width;
    const v=Math.min(info.height-1,Math.floor((.5-lat/Math.PI)*info.height));
    const albedo=Math.max(.41,Math.min(1.13,(map[v*info.width+u]/255-.27)*1.2+.81));
    const incident=x*sx+y*sy+z*sz,light=Math.max(0,incident)**.35;
    disc++;if(incident>0)lit++;
    const i=4*(row*n+col);
    pixels[i]=Math.min(255,(20+265*light)*albedo);
    pixels[i+1]=Math.min(255,(20+225*light)*albedo);
    pixels[i+2]=Math.min(255,(27+154*light)*albedo);
    pixels[i+3]=255;
  }
}
const coverage=100*lit/disc;
if(Math.abs(coverage-m.illuminatedPercent)>.04)throw new Error(`Unexpected illuminated area: ${coverage}%`);
const out=fileURLToPath(new URL(`../public${m.image}`,import.meta.url));
await sharp(pixels,{raw:{width:n,height:n,channels:4}}).resize(768,768).webp({quality:94,alphaQuality:100,effort:6}).toFile(out);
console.log(`${m.utc}: ${coverage.toFixed(2)}% of the disc sunlit → ${m.image}`);
