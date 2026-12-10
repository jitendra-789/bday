// Optional: restore the bundled sample photographs and self-hosted typefaces.
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
const photos = [
  "1470770841072-f978cf4d019e", "1442512595331-e89e73853f31",
  "1490750967868-88aa4486c946", "1464822759023-fed622ff2c3b",
  "1441974231531-c6227db76b6e", "1507842217343-583bb7270b66",
  "1506905925346-21bda4d32df4", "1475274047050-1d0c0975c63e",
];
const fonts = {
  "cormorant.woff2": "cormorantgaramond/v21/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYqXtKky2F7g.woff2",
  "cormorant-italic.woff2": "cormorantgaramond/v21/co3ZmX5slCNuHLi8bLeY9MK7whWMhyjYrEtImSqn7B6D.woff2",
  "inter.woff2": "inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2",
};
await Promise.all(["public/photos", "public/fonts"].map(p => mkdir(p, { recursive: true })));
async function download(url) {
  const result = await fetch(url);
  if (!result.ok) throw new Error(`${result.status}: ${url}`);
  return Buffer.from(await result.arrayBuffer());
}
await Promise.all([
  ...photos.map(async (id, i) => {
    const image = await download(`https://images.unsplash.com/photo-${id}?w=900&q=88&fit=crop`);
    await sharp(image).rotate().resize(900, 1100, { fit: "inside" }).webp({ quality: 85 })
      .toFile(`public/photos/photo-${i + 1}.webp`);
  }),
  ...Object.entries(fonts).map(async ([file, url]) =>
    writeFile(`public/fonts/${file}`, await download("https://fonts.gstatic.com/s/" + url))),
]);
console.log("Starter photographs and typefaces are ready.");
