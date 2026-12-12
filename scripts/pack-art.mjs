import sharp from "sharp";
import { mkdir, readdir, stat } from "node:fs/promises";

// Keep the original pixel dimensions. The scene uses measured frame and foot positions.
await mkdir("public/art", { recursive: true });
const sources = await readdir("assets/art");
for (const name of sources.filter((name) => name.endsWith(".png"))) {
  const input = "assets/art/" + name;
  const output = "public/art/" + name.replace(/\.png$/, ".webp");
  const last = await stat(output).catch(() => null);
  if (
    last &&
    last.mtimeMs > (await stat(input)).mtimeMs &&
    last.mtimeMs > (await stat(import.meta.filename)).mtimeMs
  )
    continue;
  await sharp(input)
    .webp({
      quality: /street|plaza/.test(name) ? 88 : 83,
      alphaQuality: 90,
      effort: 5,
    })
    .toFile(output);
}
