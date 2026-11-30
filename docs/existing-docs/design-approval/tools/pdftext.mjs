// print the first words of every page of a PDF (served over http)
import { launch } from "./cdp.mjs";
const [url, len = "110"] = process.argv.slice(2);
const b = await launch();
await b.goto(new URL("./viewer.html", import.meta.url).href);
await b.eval(`new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s);})`);
const pages = await b.eval(`pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; (async()=>{const d=await pdfjsLib.getDocument(${JSON.stringify(url)}).promise; const o=[]; for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i); const t=await p.getTextContent(); o.push(t.items.map(x=>x.str).join(' '));} return o;})()`);
pages.forEach((t, i) => console.log(i + 1 + ": " + t.replace(/\s+/g, " ").replace(/^Page \d+ of \d+ /, "").replace(/^DecisionInsights · Adjudicator Claim File Design Document · v1\.\d\s*/, "").slice(0, Number(len))));
await b.close();
