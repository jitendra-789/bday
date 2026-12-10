import sharp from "sharp";
import { readdir, mkdir } from "node:fs/promises";
import path from "node:path";

// npm run photos -- "/path/to/my photos" [output folder]
const input = process.argv[2] || "raw-photos";
const output = process.argv[3] || "public/photos";
await mkdir(output, { recursive: true });
const names = (await readdir(input)).filter(n => /\.(jpe?g|png|webp|tiff?|avif)$/i.test(n))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
for (const [i, name] of names.entries()) {
  const dst = path.join(output, `photo-${i + 1}.webp`);
  await sharp(path.join(input, name)).rotate().resize(1000, 1280, {
    fit: "inside", withoutEnlargement: true,
  }).webp({ quality: 86, effort: 6 }).toFile(dst);
  console.log(`${name} → ${dst}`);
}
console.log(`Prepared ${names.length} photographs. Set captions and notes in src/data/keepsakeContent.js.`);
