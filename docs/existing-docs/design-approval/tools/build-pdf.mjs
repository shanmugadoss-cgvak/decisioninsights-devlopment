// Build the DecisionInsights Claim File design document PDF from the Markdown sources, in the layout of v1.2:
// cover, contents, the claim file document, then the D1 development-environment page; footer with page numbers.
// usage: node build-pdf.mjs <decisioninsight docs dir> <out.pdf> <version> <date>
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { launch } from "./cdp.mjs";

const [dir, outPdf, version, date] = process.argv.slice(2);
const main = readFileSync(join(dir, "adjudicator-claim-file.md"), "utf8");
const d1 = readFileSync(join(dir, "D1-adjudicator-dashboard.md"), "utf8");
const footerTitle = `DecisionInsights · Adjudicator Claim File Design Document · v${version}`;

const css = `
@page { size: Letter; margin: 0.62in 0.6in 0.72in 0.6in; }
:root { --navy:#13294b; --ink:#1e293b; --text:#334155; --muted:#64748b; --line:#e2e8f0; --head:#f1f5f9; --link:#2457d6;
  --amber:#f59e0b; --amber-bg:#fef3c7; --amber-ink:#92400e; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: "Segoe UI", system-ui, sans-serif; font-size: 10.6pt; line-height: 1.55; color: var(--ink); }
a { color: var(--link); text-decoration: none; }
h1, h2, h3, h4 { color: var(--navy); line-height: 1.25; break-after: avoid; }
h1 { font-size: 22pt; margin: 0 0 4pt; }
h2 { font-size: 15pt; margin: 22pt 0 10pt; padding-bottom: 5pt; border-bottom: 1px solid var(--line); }
h3 { font-size: 12.5pt; margin: 18pt 0 8pt; color: var(--ink); }
p { margin: 0 0 8pt; }
ul, ol { margin: 0 0 8pt; padding-left: 18pt; }
li { margin: 2pt 0; }
hr { border: 0; border-top: 1px solid var(--line); margin: 14pt 0; }
strong { font-weight: 700; }
code { font-family: Consolas, monospace; font-size: 9.5pt; }
table { width: 100%; border-collapse: collapse; margin: 6pt 0 12pt; font-size: 9.6pt; line-height: 1.45; }
th, td { border: 1px solid var(--line); padding: 5pt 7pt; text-align: left; vertical-align: top; }
th { background: var(--head); font-weight: 600; color: var(--ink); }
thead { display: table-header-group; }
tr { break-inside: avoid; }
table.kv thead { display: none; }
table.kv td:first-child { width: 1%; white-space: nowrap; color: var(--text); }
blockquote { margin: 8pt 0 12pt; padding: 9pt 12pt; border: 1px solid var(--amber); border-radius: 8px; background: var(--amber-bg); color: var(--amber-ink); }
blockquote p { margin: 0; }
blockquote strong { color: var(--amber-ink); }
.dev { display: inline-block; margin-left: 4pt; padding: 0 8pt; border: 1px solid var(--amber); border-radius: 999px; background: var(--amber-bg); color: var(--amber-ink); font-size: 7.5pt; font-weight: 700; letter-spacing: .08em; line-height: 1.7; vertical-align: middle; }
img { max-width: 100%; }
p.img { margin: 4pt 0 12pt; text-align: center; break-inside: avoid; }
p.img img.wire { width: 86%; border: 1px solid var(--line); border-radius: 8px; padding: 4pt; background: #fff; }
p.img img.shot { width: 86%; border: 1px solid #cbd5e1; border-radius: 6px; box-shadow: 0 2px 6px rgba(15,23,42,.10); }
p.img img.crop { width: 76%; }
p.img img.tall { width: auto; max-height: 7.2in; }
.shotset { break-inside: avoid; }
.shotset p:first-child { margin-bottom: 4pt; }
.page-break { break-before: page; }
article > h1 + p { color: var(--muted); }
article > h1 + p strong { color: var(--muted); }
/* cover */
.cover { height: 9.6in; display: flex; flex-direction: column; break-after: page; }
.brand { display: flex; align-items: center; gap: 10pt; font-size: 16pt; font-weight: 700; color: var(--navy); }
.brand i { display: inline-grid; place-items: center; width: 28pt; height: 28pt; border-radius: 7pt; background: var(--navy); color: #fff; font-style: normal; font-size: 11pt; }
.cover .mid { margin-top: auto; margin-bottom: auto; padding-top: 1.4in; }
.eyebrow { font-size: 8.5pt; letter-spacing: .25em; color: var(--muted); font-weight: 600; }
.cover h1 { font-size: 30pt; margin: 8pt 0 8pt; }
.lede { font-size: 13pt; color: var(--muted); max-width: 5.2in; line-height: 1.45; }
.rule { width: 1in; height: 3px; border-radius: 2px; background: linear-gradient(90deg, #2445a8, #13a08a); margin: 16pt 0 14pt; }
.meta { width: 4.6in; font-size: 10pt; }
.meta td { border: 0; border-bottom: 1px solid var(--line); padding: 6pt 0; }
.meta td:first-child { width: 1.3in; color: var(--muted); }
.cover .note { margin-top: auto; font-size: 9pt; color: var(--muted); }
/* contents */
.toc { break-after: page; }
.toc h2 { border: 0; margin-top: 0; }
.toc .row { display: flex; gap: 20pt; padding: 6pt 0; border-bottom: 1px solid var(--line); font-size: 11pt; }
.toc .row b { width: 22pt; color: var(--muted); font-weight: 600; }
.toc .sub { padding: 3pt 0 3pt 66pt; font-size: 10pt; }
.toc h3 { margin-top: 16pt; }
.toc .devnote { color: var(--amber-ink); font-size: 9.5pt; margin: -4pt 0 6pt; }
/* D1 */
.d1 { break-before: page; }
.d1 > h1:first-child { border-top: 5px solid var(--amber); padding-top: 12pt; }
.d1 p.img img.shot { border: 2px solid var(--amber); }
`;

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><base href="${pathToFileURL(dir).href}/">
<title>DecisionInsights · Adjudicator Claim File Design Document</title><style>${css}</style>
<script src="https://cdnjs.cloudflare.com/ajax/libs/marked/4.3.0/marked.min.js"></script></head><body>
<section class="cover">
  <div class="brand"><i>DI</i>DecisionInsights</div>
  <div class="mid">
    <div class="eyebrow">DESIGN DOCUMENT</div>
    <h1>Adjudicator Claim File</h1>
    <div class="lede">How an adjudicator reviews a flagged weekly Unemployment Insurance claim, checks eligibility per issue, resolves reflection questions, and accepts or changes the AI subtype and decision for each issue before completing the decision.</div>
    <div class="rule"></div>
    <table class="meta"><tr><td>Product</td><td>DecisionInsights</td></tr><tr><td>Audience</td><td>Adjudicators</td></tr>
    <tr><td>Reference</td><td>Development environment page (D1), marked DEV</td></tr><tr><td>Version</td><td>${version} · ${date}</td></tr></table>
  </div>
  <div class="note">Screenshots are from the working prototype and use sample data.</div>
</section>
<section class="toc" id="toc"></section>
<article id="main"></article>
<article class="d1" id="d1"></article>
<script>
const MAIN = ${JSON.stringify(main)};
const D1 = ${JSON.stringify(d1)};
marked.setOptions({ gfm: true, headerIds: true, mangle: false });
const main = document.getElementById("main"), d1 = document.getElementById("d1");
main.innerHTML = marked.parse(MAIN);
d1.innerHTML = marked.parse(D1);
// links between the two documents become in-page links
document.querySelectorAll('a[href$="D1-adjudicator-dashboard.md"]').forEach((a) => a.setAttribute("href", "#d1"));
document.querySelectorAll('a[href$="adjudicator-claim-file.md"]').forEach((a) => a.setAttribute("href", "#main"));
// **DEV** markers become the amber DEV badge
document.querySelectorAll("strong").forEach((s) => { if (s.textContent.trim() === "DEV") { const b = document.createElement("span"); b.className = "dev"; b.textContent = "DEV"; s.replaceWith(b); } });
const h = d1.querySelector("h1"); if (h) { const b = document.createElement("span"); b.className = "dev"; b.textContent = "DEVELOPMENT ENVIRONMENT ONLY"; b.style.fontSize = "8pt"; h.appendChild(b); }
// key/value tables (empty header row)
document.querySelectorAll("table").forEach((t) => { const ths = [...t.querySelectorAll("thead th")]; if (ths.length && ths.every((th) => !th.textContent.trim())) t.classList.add("kv"); });
// images: wireframes vs screenshots; keep each caption with its screenshot
document.querySelectorAll("p > img").forEach((img) => {
  const p = img.parentElement; if (p.childElementCount !== 1) return;
  p.classList.add("img");
  const src = img.getAttribute("src");
  img.classList.add(src.startsWith("wireframes/") ? "wire" : "shot");
  const prev = p.previousElementSibling;
  if (prev && prev.tagName === "P" && prev.firstElementChild && prev.firstElementChild.tagName === "STRONG" && /^\\d+\\./.test(prev.textContent)) {
    const set = document.createElement("div"); set.className = "shotset"; prev.before(set); set.append(prev, p);
  }
});
// tall/narrow screenshots (right rail) and element crops get their own sizing once loaded
const ready = Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))).then(() => {
  document.querySelectorAll("img.shot").forEach((i) => { const r = i.naturalWidth / i.naturalHeight; if (r < 1.2) i.classList.add("tall"); else if (i.naturalWidth < 1200) i.classList.add("crop"); });
});
// major sections start a new page
main.querySelectorAll("h2").forEach((h2) => { if (/^(4|5|6|7|8)\\. /.test(h2.textContent)) h2.classList.add("page-break"); });
// contents: numbered sections, with the 4x / 5x subsections; then the DEV page
const toc = document.getElementById("toc");
let t = "<h2>Contents</h2>";
const whatsNew = [...main.querySelectorAll("h3")].find((x) => /^What's new/.test(x.textContent));
if (whatsNew) t += '<div class="row"><b></b><a href="#' + whatsNew.id + '">' + whatsNew.textContent + "</a></div>";
main.querySelectorAll("h2, h3").forEach((x) => {
  const m = /^(\\d+)\\. (.*)$/.exec(x.textContent);
  if (x.tagName === "H2" && m) t += '<div class="row"><b>' + m[1] + '</b><a href="#' + x.id + '">' + m[2] + "</a></div>";
  else if (x.tagName === "H3" && /^\\d[a-z]\\. /.test(x.textContent)) t += '<div class="sub"><a href="#' + x.id + '">' + x.textContent + "</a></div>";
});
t += '<h3>Development environment pages</h3><p class="devnote">Not part of the client adjudicator workflow. Included for reference only.</p>';
t += '<div class="row"><b>D1</b><a href="#d1">Adjudicator Dashboard</a><span class="dev">DEV</span></div>';
toc.innerHTML = t;
d1.id = "d1";
window.__ready = ready.then(() => document.fonts.ready).then(() => true);
</script></body></html>`;

const htmlPath = join(process.cwd(), "design-doc.html");
writeFileSync(htmlPath, html);
const b = await launch({ width: 816, height: 1056 });
await b.goto(pathToFileURL(htmlPath).href);
await b.eval("window.__ready");
const footer = `<div style="width:100%; padding:0 0.6in; font-family:'Segoe UI',sans-serif; font-size:8px; color:#64748b; display:flex; justify-content:space-between;"><span>${footerTitle}</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`;
const pdf = await b.pdf({
  paperWidth: 8.5, paperHeight: 11, marginTop: 0.62, marginBottom: 0.72, marginLeft: 0.6, marginRight: 0.6,
  printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true,
  headerTemplate: "<span></span>", footerTemplate: footer,
});
writeFileSync(outPdf, pdf);
await b.close();
console.log("pdf written", outPdf, Math.round(pdf.length / 1024) + " KB");
