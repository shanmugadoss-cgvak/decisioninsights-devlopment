// Render SVG files to PNG for review. usage: node svg2png.mjs <file.svg>...
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { launch } from "./cdp.mjs";

const b = await launch({ width: 1240, height: 1000 });
for (const f of process.argv.slice(2)) {
  const svg = readFileSync(f, "utf8");
  const w = Number(/width="(\d+)"/.exec(svg)[1]), h = Number(/height="(\d+)"/.exec(svg)[1]);
  await b.resize(w, h);
  await b.goto(pathToFileURL(f).href);
  writeFileSync(f.replace(/\.svg$/, ".png"), await b.screenshot({ x: 0, y: 0, width: w, height: h }));
  console.log("png", f);
}
await b.close();
