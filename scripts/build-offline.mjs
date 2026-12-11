import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const files = ["index.html", "favicon.svg", "manifest.webmanifest"];
for (const directory of ["assets", "art", "fonts"]) {
  for (const file of await readdir(`dist/${directory}`)) {
    if (/\.(js|css|png|woff2?|ttf)$/.test(file))
      files.push(`${directory}/${file}`);
  }
}
files.sort();
const hash = createHash("sha256");
const template = await readFile("scripts/sw-template.js", "utf8");
hash.update(template);
for (const file of files) hash.update(await readFile(path.join("dist", file)));
const revision = hash.digest("hex").slice(0, 12);
const urls = files.map((file) => (file === "index.html" ? "/" : `/${file}`));
await writeFile(
  "dist/sw.js",
  template
    .replace("__CACHE_NAME__", `shade-shift-${revision}`)
    .replace("__PRECACHE_ASSETS__", JSON.stringify(urls)),
);
console.log(`Offline release ${revision}: ${urls.length} complete assets`);
