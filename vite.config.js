import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import content from "./src/data/keepsakeContent.js";

const escape = s => s.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;");
function photoSoundtracks(){
  const moduleId="virtual:photo-soundtracks";
  let publicDir;
  return {
    name:"photo-soundtracks",
    configResolved(config){publicDir=config.publicDir;},
    resolveId(id){if(id===moduleId)return "\0"+id;},
    async load(id){
      if(id!=="\0"+moduleId)return;
      const urls={};
      if(publicDir)for(const directory of ["audio","audio/songs"]){
        const files=await fs.readdir(path.join(publicDir,directory),{withFileTypes:true}).catch(error=>{
          if(error.code==="ENOENT")return [];
          throw error;
        });
        for(const file of files)if(file.isFile()&&/^photo-[1-9]\d*\.mp3$/.test(file.name)){
          urls[file.name.slice(0,-4)]=`/${directory}/${file.name}`;
        }
      }
      return `export default ${JSON.stringify(urls)};`;
    },
  };
}
let isProductionBuild = false,out="dist";
export default defineConfig({
  plugins: [react(), tailwindcss(), photoSoundtracks(), {
    name: "nocturne-keepsake",
    configResolved(config) { isProductionBuild = config.command === "build";out=path.resolve(config.root,config.build.outDir); },
    transformIndexHtml(html) {
      return html.replace(/<title>.*?<\/title>/,`<title>${escape(content.meta.title)}</title>`)
        .replace(/(<meta name="description" content=")[^"]*/,`$1${escape(content.meta.description)}`)
        .replace(/(<meta name="apple-mobile-web-app-title" content=")[^"]*/,`$1${escape(content.meta.shortName)}`);
    },
    async closeBundle() {
      if (!isProductionBuild) return;
      const manifest=JSON.parse(await fs.readFile("public/manifest.json","utf8"));
      Object.assign(manifest,{name:content.meta.title,short_name:content.meta.shortName,description:content.meta.description});
      await fs.writeFile(path.join(out,"manifest.json"),JSON.stringify(manifest,null,2));
      const files=[];
      async function walk(dir){for(const e of await fs.readdir(dir,{withFileTypes:true})){
        const f=path.join(dir,e.name);if(e.isDirectory())await walk(f);
        else if(e.name!=="sw.js"&&!e.name.startsWith("."))files.push("/"+path.relative(out,f).split(path.sep).join("/"));
      }}
      await walk(out);files.sort();
      const hash=createHash("sha256");
      for(const f of files)hash.update(await fs.readFile(path.join(out,f)));
      // The online-only storage SDK has no place in the offline install.
      const offline=files.filter(f=>!f.startsWith("/assets/private-cloud-"));
      const sw=(await fs.readFile("scripts/service-worker.template.js","utf8")).replace("__CACHE_NAME__",`nocturne-${hash.digest("hex").slice(0,12)}`).replace("__PRECACHE_FILES__",JSON.stringify(offline));
      await fs.writeFile(path.join(out,"sw.js"),sw);
      console.log(`Offline keepsake: ${offline.length} locally cached assets.`);
    },
  }],
  build: { rollupOptions: { output: { chunkFileNames:chunk=>chunk.moduleIds.some(id=>id.includes("/node_modules/@supabase/"))?"assets/private-cloud-[hash].js":"assets/[name]-[hash].js",
    manualChunks: { motion: ["framer-motion"], react: ["react", "react-dom"] } } } },
});
