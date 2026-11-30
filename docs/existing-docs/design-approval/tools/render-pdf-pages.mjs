// Render chosen pages of a PDF (served over http) to PNGs with pdf.js, for visual reference.
// usage: node render-pdf-pages.mjs <pdf url> <outdir> <page,page,...> [scale]
import { writeFileSync, mkdirSync } from "node:fs";
import { launch } from "./cdp.mjs";

const [url, out, list, scale = "1.4"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await launch({ width: 1300, height: 1200 });
await b.goto(new URL("./viewer.html", import.meta.url).href);
await b.eval(`new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s);})`);
await b.eval(`pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; pdfjsLib.getDocument(${JSON.stringify(url)}).promise.then(d=>{window.__d=d; document.body.innerHTML=''; document.body.style.cssText='margin:0;background:#fff'; return d.numPages;})`);
for (const n of list.split(",").map(Number)) {
  const dim = await b.eval(`(async()=>{const p=await __d.getPage(${n});const vp=p.getViewport({scale:${scale}});document.body.innerHTML='';const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;c.style.display='block';document.body.appendChild(c);await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;return [vp.width,vp.height];})()`);
  writeFileSync(`${out}/p${String(n).padStart(2, "0")}.png`, await b.screenshot({ x: 0, y: 0, width: dim[0], height: dim[1] }));
}
await b.close();
console.log("done");
