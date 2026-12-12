import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const files = ["index.html", "favicon.svg", "manifest.webmanifest"];
for (const directory of ["assets", "art", "fonts"]) {
  for (const file of await readdir(`dist/${directory}`)) {
    if (/\.(js|css|webp|woff2?|ttf)$/.test(file))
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

// A file:// edition for rooms with no connection at all. No server, SW, unpacking
// or command line required. Keep it out of the site's precache to avoid two downloads.
const types = {
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".svg": "image/svg+xml",
};
const inlined = {};
for (const file of files) {
  const mime = types[path.extname(file)];
  if (mime)
    inlined["/" + file] =
      "data:" +
      mime +
      ";base64," +
      (await readFile(path.join("dist", file))).toString("base64");
}
const scriptFiles = files.filter((f) => f.endsWith(".js"));
if (scriptFiles.length !== 1)
  throw new Error("The downloadable edition requires one script.");
const js = await readFile("dist/" + scriptFiles[0], "utf8");
const css = await readFile(
  "dist/" + files.find((file) => file.endsWith(".css")),
  "utf8",
);
const styles = css.replace(/url\((["']?)(\/[^)"']+)\1\)/g, (_, quote, url) => {
  if (!inlined[url]) throw new Error("Missing inline asset " + url);
  return 'url("' + inlined[url] + '")';
});
const html = (await readFile("dist/index.html", "utf8"))
  .replace(/<link [^>]+>/g, "")
  .replace(/<script[^>]+src="[^"]+"[^>]*><\/script>/g, "")
  .replace(
    "</head>",
    () =>
      '<link rel="icon" href="' +
      inlined["/favicon.svg"] +
      '"><style>' +
      styles +
      "</style></head>",
  )
  .replace(
    "</body>",
    () =>
      "<script>window.__boothFiles=" +
      JSON.stringify(
        Object.fromEntries(
          Object.entries(inlined).filter(([path]) => path.startsWith("/art/")),
        ),
      ) +
      ';</script><script type="module">' +
      js.replace(/<\/script/gi, "<\\/script") +
      "</script></body>",
  );
await writeFile("dist/play-offline.html", html);
console.log(
  "Mac download " + (Buffer.byteLength(html) / 1e6).toFixed(2) + " MB",
);
