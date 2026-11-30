// Retake the DecisionInsights design-document screenshots that changed in v1.3 (needs the prototype served on :5501).
// usage: node shots.mjs <outdir> [group,group]   groups: overview, elig, rq, decision, history
import { writeFileSync, mkdirSync } from "node:fs";
import { launch } from "./cdp.mjs";

const [out, only] = process.argv.slice(2);
const groups = only ? only.split(",") : ["overview", "elig", "rq", "decision", "history"];
mkdirSync(out, { recursive: true });
const URL = "http://localhost:5501/pages/claim-file-process-new.html";
const W = 1536, H = 960;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let b;
async function fresh() {
  if (b) await b.close();
  b = await launch({ width: W, height: H });
  await b.goto(URL);
  await sleep(900);
  await b.eval(`document.documentElement.style.scrollBehavior='auto'; document.body.style.scrollBehavior='auto'; 1`);
}
const js = (code) => b.eval(`(async()=>{${code}})()`);
async function full(name) { await sleep(450); const o = await js(`return [scrollX, scrollY];`); writeFileSync(`${out}/${name}.png`, await b.screenshot({ x: o[0], y: o[1], width: W, height: H })); console.log("shot", name); }
// crop around an element; pad left/top 9/8 like the originals, fixed width/height when given
async function crop(name, selectorExpr, { w, h, padX = 9, padY = 8 } = {}) {
  await sleep(450);
  const r = await js(`const e=${selectorExpr}; const r=e.getBoundingClientRect(); return {x:r.x+scrollX,y:r.y+scrollY,w:r.width,h:r.height};`);
  const clip = { x: Math.round(r.x - padX), y: Math.round(r.y - padY), width: w || Math.round(r.w + padX * 2), height: h || Math.round(r.h + padY * 2) };
  writeFileSync(`${out}/${name}.png`, await b.screenshot(clip));
  console.log("crop", name, JSON.stringify(clip));
}
// scroll the window so an element sits at a given y
const scrollTo = (selectorExpr, y = 0) => js(`const e=${selectorExpr}; window.scrollTo(0, e.getBoundingClientRect().top + scrollY - ${y}); return 1;`);
const click = (selectorExpr) => js(`const e=${selectorExpr}; e.click(); return 1;`);
const section = (name, open) => js(`const t=document.querySelector('[data-section-toggle="${name}"]'); if ((t.getAttribute('aria-expanded')==='true') !== ${open}) t.click(); return 1;`);
const ELIG_ABLE = `document.querySelectorAll('.eligibility-section .issue-card')[0]`;
const DEC = `document.querySelector('[data-decision-card]')`;
const DEC_ABLE = `document.querySelectorAll('.decision-issues .issue-card')[0]`;
// Confirm popovers: the visible Confirm button
const confirm = () => js(`const c=[...document.querySelectorAll('button')].find(x=>x.offsetParent && x.textContent.trim()==='Confirm'); c.click(); return 1;`);

if (groups.includes("overview")) {
  await fresh();
  await full("01-overview-default");
  await hover(`document.querySelector('[data-readiness-info]')`);
  await sleep(400);
  await full("01a-readiness-breakdown");
  await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 700, y: 950 });
  await click(`document.querySelector('[data-attn-resolve]')`);
  await sleep(300);
  await js(`const t=[...document.querySelectorAll('textarea')].find(x=>x.offsetParent && x.closest('[role=dialog], .ds-resolve-pop, .ds-attn, .popover, [class*=resolve]')) || [...document.querySelectorAll('textarea')].find(x=>x.offsetParent && /resolution/i.test(x.placeholder+x.getAttribute('aria-label'))); t.value='Called claimant 08/10 — childcare covered by spouse during the claim week.'; t.dispatchEvent(new Event('input',{bubbles:true})); return 1;`);
  await full("02-attention-resolve-form");
  await fresh();
  await click(`document.querySelector('[data-ov-tab="conversation"]')`);
  await js(`const c=[...document.querySelectorAll('button')].find(x=>x.offsetParent && /^Able/.test(x.textContent.trim()) && !x.closest('.issue-card') && !x.closest('.eligibility-section')); c && c.click(); return 1;`);
  await full("04-overview-conversation");
  await fresh();
  await click(`document.querySelector('[data-ov-tab="documents"]')`);
  await full("05-overview-documents");
  await click(`document.querySelector('[data-ov-tab="conclusion"]')`);
  await full("06-overview-conclusion");
}

if (groups.includes("elig")) {
  await fresh();
  await section("overview", false);
  await js(`window.scrollTo(0,0); return 1;`);
  await full("07-eligibility-section");
  await click(`${ELIG_ABLE}.querySelector('[data-issue-toggle]')`);
  await scrollTo(ELIG_ABLE, 120);
  await crop("08-eligibility-facts", ELIG_ABLE, { w: 880, h: 464 });
  await click(`${ELIG_ABLE}.querySelector('[data-issue-tab="conversation"]')`);
  await crop("09-eligibility-conversation", ELIG_ABLE, { w: 880, h: 464 });
  await click(`${ELIG_ABLE}.querySelector('[data-issue-tab="ai"]')`);
  await crop("10-eligibility-analysis", ELIG_ABLE, { w: 880, h: 464 });
  await js(`const a=${ELIG_ABLE}; const f=[...a.querySelectorAll('*')].find(e=>e.offsetParent && e.textContent.trim()==='Findings and Evidence'); let p=f.parentElement; while (p && !(p.scrollHeight>p.clientHeight+4 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p=p.parentElement; p.scrollTop += f.getBoundingClientRect().top - p.getBoundingClientRect().top - 140; return 1;`);
  await crop("10-eligibility-analysis-findings", ELIG_ABLE, { w: 880, h: 464 });
  // finding trace (A4 selected) and fact grounding (A3), with the page at the top like the originals
  await js(`window.scrollTo(0,0); return 1;`);
  await click(`document.querySelector('[data-aib-trace="able|finding:AB-1"]')`);
  await sleep(500);
  await js(`const t=[...document.querySelectorAll('button')].find(x=>x.offsetParent && x.textContent.trim()==='A4' && !x.closest('.issue-card')); t && t.click(); return 1;`);
  await full("10a-analysis-finding-trace");
  await js(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); return 1;`);
  await sleep(400);
  await click(`document.querySelector('[data-aib-trace="able|fact:A3"]')`);
  await full("10b-analysis-fact-grounding");
  await js(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); return 1;`);
  await sleep(400);
  await scrollTo(ELIG_ABLE, 120);
  await click(`${ELIG_ABLE}.querySelector('[data-issue-tab="overview"]')`);
  await crop("11-eligibility-conclusion", ELIG_ABLE, { w: 880, h: 464 });
  await click(`${ELIG_ABLE}.querySelector('[data-issue-tab="notes"]')`);
  await js(`const a=${ELIG_ABLE}; const t=a.querySelector('.issue-tab-panel.active textarea, .issue-tab-panel.active input[type=text]'); t.value='Discharge summary confirms clearance on 08/05. No further medical evidence needed.'; t.dispatchEvent(new Event('input',{bubbles:true})); a.querySelector('[data-add-issue-note]').click(); return 1;`);
  await crop("12-eligibility-notes", ELIG_ABLE);
}

// Decision section open, Overview and Eligibility collapsed, Decision header just under the top bar (like the originals)
async function decisionView() {
  await section("overview", false);
  await section("eligibility", false);
  await section("adjudicator", true);
  await scrollTo(DEC, 85);
}
const tickQuestions = () => js(`document.querySelectorAll('[data-decision-card] input[data-rq-question]').forEach(c=>{ if(!c.checked) c.click(); }); return 1;`);
async function hover(selectorExpr) {
  const p = await js(`const e=${selectorExpr}; const r=e.getBoundingClientRect(); return [r.x+r.width/2, r.y+r.height/2];`);
  await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p[0], y: p[1] });
}

if (groups.includes("rq")) {
  // Send to Claimant → awaiting → claimant replies → View Responses
  await fresh();
  await decisionView();
  await click(`document.querySelector('[data-rq-head-mode="send"]')`);
  await tickQuestions();
  await click(`document.querySelector('[data-send-rq]')`);
  await sleep(500);
  await scrollTo(DEC, 85);
  // the demo-only "Simulate claimant response" control is not part of the design
  await js(`const t=document.querySelector('[data-test-answer]'); t.style.visibility='hidden'; return 1;`);
  await full("15-rq-sent-awaiting");
  await js(`document.querySelector('[data-test-answer]').style.visibility=''; return 1;`);
  await click(`document.querySelector('[data-test-answer]')`);
  await sleep(700);
  await scrollTo(DEC, 85);
  await full("17-rq-answered");
  await hover(`[...document.querySelectorAll('[data-widget-question] *')].filter(e=>e.offsetParent && e.textContent.trim()==='Answered')[0]`);
  await sleep(500);
  await full("17a-rq-answer-popover");
  await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 700, y: 900 });
  await js(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); return 1;`);
  await click(`document.querySelector('[data-view-responses]')`);
  await sleep(700);
  await scrollTo(DEC, 85);
  await full("17b-rq-view-responses");

  // Call Claimant → call answered → responses saved
  await fresh();
  await decisionView();
  await click(`document.querySelector('[data-rq-head-mode="handle"]')`);
  await tickQuestions();
  await js(`const a=['Yes, I was available for all my scheduled shifts from 08/05.','No, I did not refuse any work offered.']; document.querySelectorAll('[data-decision-card] textarea[data-handle-answer]').forEach((t,i)=>{ t.value=a[i]||a[0]; t.dispatchEvent(new Event('input',{bubbles:true})); }); return 1;`);
  await click(`document.querySelector('[data-send-rq]')`);
  await sleep(700);
  await scrollTo(DEC, 85);
  await full("19-rq-call-saved");
}

if (groups.includes("decision")) {
  await fresh();
  await decisionView();
  await click(`document.querySelector('[data-rq-head-mode="proceed"]')`);
  await confirm();
  await sleep(500);
  await click(`${DEC_ABLE}.querySelector('[data-issue-toggle]')`);
  await scrollTo(DEC_ABLE, 120);
  await crop("22-decision-issue", DEC_ABLE);
  // Add to Reasoning
  await click(`${DEC_ABLE}.querySelector('[data-reasoning-mode="add"]')`);
  await js(`const t=[...${DEC_ABLE}.querySelectorAll('textarea')].find(x=>x.offsetParent && !x.matches('[data-determination-text]')); t.value='Claimant confirmed by phone that the cast does not prevent light-duty work.'; t.dispatchEvent(new Event('input',{bubbles:true})); return 1;`);
  await crop("23-decision-add-reasoning", DEC_ABLE);
  // back out of Add to Reasoning, then change the AI decision
  await js(`const c=[...${DEC_ABLE}.querySelectorAll('button')].find(x=>x.offsetParent && x.textContent.trim()==='Cancel'); c && c.click(); return 1;`);
  await sleep(300);
  await js(`const y=[...document.querySelectorAll('button')].find(x=>x.offsetParent && x.textContent.trim()==='Confirm'); y && y.click(); return 1;`);
  await click(`${DEC_ABLE}.querySelector('[data-ai-change="decision"]')`);
  await js(`const s=${DEC_ABLE}.querySelector('[data-override-decision]'); const o=[...s.options].find(o=>/^allow/i.test(o.value)||/^allow/i.test(o.text)); s.value=o.value; s.dispatchEvent(new Event('change',{bubbles:true})); const t=${DEC_ABLE}.querySelector('[data-override-reasoning]'); t.value='Clearance on 08/05 covers the rest of the week; the hospital stay alone does not make the claimant unable to work for the week.'; t.dispatchEvent(new Event('input',{bubbles:true})); document.activeElement && document.activeElement.blur(); return 1;`);
  await crop("24-decision-override", DEC_ABLE);
  await click(`${DEC_ABLE}.querySelector('[data-issue-submit]')`);
  await sleep(600);
  await scrollTo(DEC, 85);
  await full("25-decision-issue-submitted");
}

if (groups.includes("history")) {
  const hb = (l) => `document.querySelector('[data-hc-ms-toggle][aria-label="${l}"]')`;
  const opt = (k, v) => `document.querySelector('[data-hc-ms-opt="${k}"][data-value="${v}"]')`;
  const closeMenus = () => js(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); return 1;`);
  await fresh();
  await click(`document.querySelector('.history-btn')`);
  await sleep(600);
  await full("29-history-drawer");
  await click(hb("Week Ending"));
  await full("30-history-week-ending");
  await js(`const c=[...document.querySelectorAll('button')].find(x=>x.offsetParent && x.textContent.trim()==='Clear' && x.closest('[role=listbox], .hc-ms-menu, .hc-ms-pop, .hc-ms')); c.click(); return 1;`);
  await click(hb("Final Decision"));
  await click(opt("final", "decision"));
  await click(hb("Final Decision"));
  await sleep(300);
  await full("30a-history-final-decision");
  // Sub-issue has no values until an issue type is picked
  await click(`document.querySelector('[data-hc-clear]')`);
  await click(hb("Sub-issue"));
  await full("30c-history-sub-issue-empty");
  await click(hb("Sub-issue"));
  await click(hb("Adjudicator"));
  await js(`const o=[...document.querySelectorAll('[data-hc-ms-opt="adj"]')].find(x=>/Priya Raman/.test(x.textContent)); o.click(); return 1;`);
  await click(hb("Adjudicator"));
  await click(hb("Week Ending"));
  await js(`const c=[...document.querySelectorAll('button')].find(x=>x.offsetParent && x.textContent.trim()==='Clear' && x.closest('[role=listbox], .hc-ms-menu, .hc-ms-pop, .hc-ms')); c.click(); return 1;`);
  await click(hb("Week Ending"));
  await click(`[...document.querySelectorAll('[data-hw-more]')].find(x=>x.offsetParent)`);
  await sleep(300);
  await full("30b-history-adjudicator");
}

await b?.close();
console.log("all done");
