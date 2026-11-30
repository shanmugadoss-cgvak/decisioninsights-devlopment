// Print the Decision Insight Reading Guide to PDF from its HTML (print layout: every proposed design open).
// usage: node build-guide-pdf.mjs <guide.html> <out.pdf>
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { launch } from "./cdp.mjs";

const [html, outPdf] = process.argv.slice(2);
const b = await launch({ width: 816, height: 1056 });
await b.send("Emulation.setEmulatedMedia", { media: "print", features: [{ name: "prefers-color-scheme", value: "light" }] });
await b.goto(pathToFileURL(html).href + "#print");
await b.eval(`(async () => {
  const wait = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);
  await wait(document.fonts.ready, 8000);
  document.querySelectorAll("img").forEach((i) => { i.loading = "eager"; });
  await wait(Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))), 8000);
})()`);
const pdf = await b.pdf({ printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false }); // the page sets size, margins and footer in @page
writeFileSync(outPdf, pdf);
await b.close();
console.log("pdf written", outPdf, Math.round(pdf.length / 1024) + " KB");
