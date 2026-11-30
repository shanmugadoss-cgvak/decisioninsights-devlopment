// Regenerate the eligibility (03) and decision (05) wireframes in the style of the existing ones, and patch 06 (history).
// usage: node gen-wireframes.mjs <wireframes dir> <out dir>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const [srcDir, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const FONT = "Segoe UI, Helvetica, Arial, sans-serif";
const INK = "#334155", MUTED = "#64748B", LINE = "#CBD5E1", DARK = "#475569", MARK = "#EA580C";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const T = (x, y, s, { fs = 11, fw = 400, fill = INK, a = "start", ls } = {}) =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${fs}" font-weight="${fw}" fill="${fill}" text-anchor="${a}"${ls ? ` letter-spacing="${ls}"` : ""}>${esc(s)}</text>`;
const R = (x, y, w, h, { rx = 0, fill = "#FFFFFF", stroke = LINE, sw = 1, dash } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const L = (x1, y1, x2, y2, { stroke = LINE, dash } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="1"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const pill = (x, y, w, h, s, { fs = 11, fw = 600, stroke = LINE, fill = "#FFFFFF", dash, color = INK } = {}) =>
  R(x, y, w, h, { rx: h / 2, stroke, fill, dash }) + T(x + w / 2, y + h / 2 + 4, s, { fs, fw, a: "middle", fill: color });
const btn = (x, y, w, h, s, { dark = false, fs = 12 } = {}) =>
  R(x, y, w, h, { rx: 6, fill: dark ? DARK : "#FFFFFF", stroke: dark ? DARK : LINE }) + T(x + w / 2, y + h / 2 + 4, s, { fs, fw: 600, a: "middle", fill: dark ? "#FFFFFF" : INK });
const marker = (cx, cy, n) => `<circle cx="${cx}" cy="${cy}" r="12" fill="${MARK}"/>` + T(cx, cy + 4, n, { fs: 12, fw: 700, fill: "#FFFFFF", a: "middle" });
const bars = (x, y, widths) => widths.map((w, i) => R(x, y + i * 14, w, 6, { rx: 3, fill: "#E2E8F0", stroke: "#E2E8F0" })).join("");
// "Label:" pill holding inner chips, like Claimant Answer / AI Recommendation
function combo(x, y, label, chips, { h = 26 } = {}) {
  const labelW = Math.round(label.length * 5.6) + 14;
  let cx = x + 12 + labelW, inner = "";
  for (const c of chips) { inner += pill(cx, y + 4, c.w, h - 8, c.s, { fs: 10, stroke: c.stroke || LINE, dash: c.dash }); cx += c.w + 6; }
  const w = cx - x + 4;
  return { w, svg: R(x, y, w, h, { rx: h / 2 }) + T(x + 12, y + h / 2 + 4, label + ":", { fs: 10, fw: 600, fill: MUTED }) + inner, centers: chips.map((_, i) => 0) };
}
function frame(title, note, H, body) {
  const W = 1240, FH = H - 68;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">\n<rect width="${W}" height="${H}" fill="#FFFFFF"/>\n` +
    T(20, 30, title, { fs: 16, fw: 700 }) + T(1220, 30, note, { fs: 12, fill: MUTED, a: "end" }) + "\n" +
    `<g transform="translate(20,48)">${R(0, 0, 1200, FH, { rx: 10, fill: "#F8FAFC" })}<g clip-path="url(#clip)">${body}</g></g>\n` +
    `<defs><clipPath id="clip"><rect x="0" y="0" width="1200" height="${FH}" rx="10"/></clipPath></defs>\n</svg>\n`;
}

// ---------- 03 · Eligibility issue card ----------
{
  let s = "", m = "";
  s += R(16, 16, 1168, 728, { rx: 12 });
  s += R(32, 30, 32, 32, { rx: 8, fill: DARK, stroke: DARK });
  s += T(76, 44, "Eligibility Recommendation", { fs: 15, fw: 700 }) + T(76, 60, "Review per-issue evidence before determination", { fill: MUTED });
  s += pill(1100, 36, 72, 28, "Collapse", { fs: 10 });
  s += L(16, 76, 1184, 76);
  // Able, open
  s += R(32, 88, 1136, 424, { rx: 12 });
  s += T(52, 117, "∿", { fs: 14, fw: 700 }) + T(72, 117, "Able", { fs: 14, fw: 700 });
  const ca = combo(180, 100, "Claimant Answer", [{ s: "Yes", w: 40 }]);
  s += ca.svg;
  const recX = 180 + ca.w + 10;
  const rec = combo(recX, 100, "AI Recommendation", [{ s: "Deny", w: 50 }, { s: "Illness or Injury", w: 116 }, { s: "98%", w: 44 }]);
  s += rec.svg;
  const chip0 = recX + 12 + Math.round("AI Recommendation".length * 5.6) + 14;
  s += pill(1060, 100, 96, 26, "Show Less  ⌃");
  s += L(32, 136, 1168, 136);
  const tabs = [["Facts", 84], ["Conversation", 118], ["Documents", 110], ["Analysis", 96], ["Conclusion", 108]];
  let tx = 48;
  tabs.forEach(([t, w], i) => { s += R(tx, 146, w, 32, { rx: 16, stroke: i === 0 ? DARK : LINE, sw: i === 0 ? 2 : 1 }) + T(tx + w / 2, 166, t, { fw: 600, a: "middle" }); tx += w + 8; });
  s += pill(1060, 146, 96, 32, "Notes");
  s += R(48, 196, 1104, 300, { rx: 10 }) + R(49, 197, 1102, 30, { fill: "#F1F5F9", stroke: "#F1F5F9" });
  const hdr = [["CLAIMINSIGHTS QUESTION", 64], ["CLAIMANT ANSWER", 330], ["REMARK", 620], ["EVIDENCE", 760]];
  hdr.forEach(([t, x]) => { s += T(x, 216, t, { fs: 9.5, fw: 700, fill: MUTED }); });
  s += T(1088, 216, "CONFIDENCE", { fs: 9.5, fw: 700, fill: MUTED, a: "middle" });
  const rows = [
    ["What made claimant unable to work", "Slipped on ice, broke right wrist, ER", "ESTABLISHED", "Hospital Discharge Summary", "88%"],
    ["Date incapacity began", "2026-08-03", "ESTABLISHED", "Hospital Discharge Summary", "90%"],
    ["Dates unable to work", "Entire week (limited 2 days)", "ESTABLISHED", "Hospital Discharge Summary", "90%"],
    ["Medical work restrictions", "No lifting >10 lbs, no typing", "ESTABLISHED", "Claimant + hospital record", "88%"],
    ["Supporting medical documentation", "-", "NOT_PROVIDED", "N/A", "50%"],
    ["Able to work now", "Not yet; cast off Sept 3", "ESTABLISHED", "Claimant statement", "88%"],
  ];
  rows.forEach((r, i) => {
    const y = 254 + i * 44;
    s += T(64, y, r[0], { fs: 11.5 }) + T(330, y, r[1], { fs: 11.5 });
    s += pill(620, y - 15, 104, 22, r[2], { fs: 9.5 });
    s += T(760, y, r[3], { fs: 11.5 });
    s += pill(1060, y - 15, 56, 22, r[4], { fs: 10 });
    if (i < rows.length - 1) s += L(48, y + 17, 1152, y + 17);
  });
  // closed issues
  [["Available", "Yes", "94%", 524], ["Work Refusal", "No", "88%", 584]].forEach(([n, ans, conf, y]) => {
    s += R(32, y, 1136, 48, { rx: 12 }) + T(52, y + 29, n, { fs: 13, fw: 700 });
    const c1 = combo(180, y + 11, "Claimant Answer", [{ s: ans, w: 40 }], { h: 26 });
    s += c1.svg;
    s += combo(180 + c1.w + 10, y + 11, "AI Recommendation", [{ s: "No issue", w: 70, stroke: "#94A3B8", dash: "3 2" }, { s: conf, w: 44 }], { h: 26 }).svg;
    s += pill(1060, y + 12, 96, 24, "Show More  ⌄");
  });
  m += marker(92, 90, 1) + marker(180 + ca.w / 2, 90, 2);
  m += marker(chip0 + 25, 90, 3) + marker(chip0 + 56 + 58, 90, 4) + marker(chip0 + 56 + 122 + 22, 90, 5);
  m += marker(1108, 90, 6) + marker(612, 162, 7) + marker(1046, 162, 8) + marker(1178, 240, 9) + marker(1178, 548, 10);
  writeFileSync(`${out}/03-eligibility-issue.svg`, frame("Wireframe · Eligibility Recommendation issue card", "Facts tab open", 828, s + m));
}

// ---------- 05 · Decision for one issue ----------
{
  let s = "", m = "";
  const FH = 928;
  s += R(16, 16, 1168, FH - 32, { rx: 12 });
  // Decision header with View Responses (shown once reflection answers are in)
  s += R(32, 28, 32, 32, { rx: 8, fill: DARK, stroke: DARK });
  s += T(76, 42, "Decision", { fs: 15, fw: 700 }) + T(76, 58, "Review each issue determination, edit text if needed, then Allow or Deny", { fill: MUTED });
  s += R(910, 32, 168, 28, { rx: 14, stroke: DARK, sw: 2 }) + T(930, 50, "View Responses", { fs: 11, fw: 600 }) + pill(1034, 38, 38, 16, "NEW", { fs: 8.5, fill: DARK, stroke: DARK, color: "#FFFFFF" });
  s += pill(1088, 32, 84, 28, "Collapse  ⌃", { fs: 10 });
  s += L(16, 72, 1184, 72);
  const o = 52; // offset of the issue card below the header
  s += R(32, 32 + o, 1136, 448, { rx: 12 });
  s += T(52, 61 + o, "∿", { fs: 14, fw: 700 }) + T(72, 61 + o, "Able", { fs: 14, fw: 700 });
  s += pill(180, 44 + o, 130, 26, "Illness or Injury") + pill(320, 44 + o, 60, 26, "Deny") + pill(390, 44 + o, 120, 26, "✦ AI Reasoning");
  s += pill(946, 44 + o, 80, 26, "Pending", { dash: "3 2" }) + pill(1060, 44 + o, 96, 26, "Show Less  ⌃");
  s += L(32, 82 + o, 1168, 82 + o);
  // hint
  s += T(48, 104 + o, "ⓘ  Ticked means you agree with the AI. Select the edit icon ✎ to choose a different subtype or decision.", { fs: 10.5, fill: MUTED });
  // Accept Subtype: ticked, with the edit button
  const cy = 114 + o;
  s += R(48, cy, 540, 48, { rx: 10, sw: 1.5 });
  s += R(64, cy + 17, 14, 14, { rx: 3, fill: DARK, stroke: DARK }) + T(71, cy + 28, "✓", { fs: 10, fw: 700, fill: "#FFFFFF", a: "middle" });
  s += T(88, cy + 29, "Accept Subtype", { fs: 13, fw: 700 }) + pill(196, cy + 14, 120, 22, "Illness or Injury", { fs: 10 });
  s += `<circle cx="560" cy="${cy + 24}" r="14" fill="#FFFFFF" stroke="${LINE}" stroke-width="1"/>` + T(560, cy + 29, "✎", { fs: 13, fw: 600, a: "middle" });
  // Accept Decision: unticked (changed), dropdown on the same row, no button
  s += R(604, cy, 548, 48, { rx: 10, sw: 1.5 });
  s += R(620, cy + 17, 14, 14, { rx: 3, stroke: "#94A3B8" });
  s += T(644, cy + 29, "Accept Decision", { fs: 13, fw: 700 }) + pill(756, cy + 14, 52, 22, "Deny", { fs: 10 }) + L(764, cy + 25, 800, cy + 25, { stroke: INK });
  s += R(940, cy + 10, 200, 28, { rx: 8 }) + T(952, cy + 28, "Allow", { fs: 11.5 }) + T(1128, cy + 28, "⌄", { fs: 12, a: "end" });
  s += L(48, 176 + o, 1152, 176 + o, { dash: "4 3" });
  // Your reasoning (replaces the AI REASONING heading when either box is unticked)
  s += T(48, 198 + o, "✎  YOUR REASONING", { fs: 10, fw: 700, fill: MUTED, ls: 1 });
  s += R(48, 208 + o, 1104, 60, { rx: 10 }) + T(62, 230 + o, "Clearance on 08/05 covers the rest of the week; the hospital stay alone does not make the claimant unable to work.", { fs: 11.5 });
  s += T(48, 296 + o, "DETERMINATION TEXT", { fs: 10, fw: 700, fill: MUTED, ls: 1 });
  s += T(206, 296 + o, "ⓘ AI generated · Please review and edit as appropriate because this text will be included in the determination text.", { fs: 10.5, fill: MUTED });
  s += pill(1080, 282 + o, 72, 24, "↺ Reset");
  s += R(48, 312 + o, 1104, 76, { rx: 10 }) + bars(64, 330 + o, [1040, 1000, 420]);
  s += L(48, 402 + o, 1152, 402 + o, { dash: "4 3" });
  s += T(48, 438 + o, "Saves the decision for this issue only.", { fill: MUTED });
  // summary next to Submit
  s += R(800, 418 + o, 214, 28, { rx: 14 }) + T(814, 436 + o, "Able", { fs: 11, fw: 700 }) + T(846, 436 + o, "·  Illness or Injury  ·", { fs: 11, fill: MUTED }) + pill(962, 422 + o, 46, 20, "Allow", { fs: 10 });
  s += btn(1022, 415 + o, 130, 34, "➤  Submit Able", { dark: true });
  // both boxes ticked: the AI reasoning with Accept / Add below it
  const by = 512 + o;
  s += T(48, by, "BOTH BOXES TICKED (AI SUGGESTION ACCEPTED)", { fs: 9.5, fw: 700, fill: MUTED, ls: 0.5 });
  s += R(32, by + 10, 1136, 118, { rx: 10, fill: "#F8FAFC" });
  s += T(52, by + 34, "✦  AI REASONING", { fs: 10.5, fw: 700, fill: MUTED });
  s += R(52, by + 44, 1096, 40, { rx: 8 }) + bars(66, by + 56, [1020, 640]);
  s += btn(52, by + 92, 150, 26, "👍  Accept Reasoning") + btn(210, by + 92, 150, 26, "＋  Add to Reasoning");
  // other issues
  const ry = by + 140;
  [["Available", "Cleared", ry], ["Work Refusal", "Pending", ry + 52]].forEach(([n, st, y]) => {
    s += R(32, y, 1136, 44, { rx: 12 }) + T(52, y + 27, n, { fs: 13, fw: 700 });
    s += pill(180, y + 10, 80, 24, "No issue", { stroke: "#94A3B8", dash: "3 2" }) + pill(372, y + 10, 110, 24, "✦ AI Reasoning");
    s += pill(946, y + 10, 80, 24, st, st === "Pending" ? { dash: "3 2" } : {}) + pill(1060, y + 10, 96, 24, "Show More  ⌄");
  });
  const ny = ry + 106;
  s += R(32, ny, 1136, 78, { rx: 12 });
  s += T(48, ny + 22, "ADJUDICATOR NOTES", { fs: 10, fw: 700, fill: MUTED, ls: 1 }) + T(186, ny + 22, "Optional", { fs: 10, fill: MUTED });
  s += pill(1010, ny + 10, 142, 20, "0 / 2000 characters", { fs: 9.5 });
  s += R(48, ny + 32, 960, 36, { rx: 8 }) + T(62, ny + 54, "Add note...", { fs: 11.5, fill: MUTED });
  s += btn(1030, ny + 32, 122, 36, "✓  Complete", { dark: true });
  m += marker(994, 30, 1) + marker(450, 28 + o, 2) + marker(986, 28 + o, 3) + marker(36, 100 + o, 4) + marker(36, 138 + o, 5) + marker(1162, 116 + o, 6);
  m += marker(36, 194 + o, 7) + marker(1066, 294 + o, 8) + marker(786, 432 + o, 9) + marker(1162, 432 + o, 10) + marker(1162, by + 24, 11);
  m += marker(932, ry + 22, 12) + marker(240, ny + 18, 13) + marker(1162, ny + 50, 14);
  writeFileSync(`${out}/05-decision-issue.svg`, frame("Wireframe · Decision for one issue", "Accept Decision changed with the edit icon", FH + 68, s + m));
}

// ---------- 06 · Claimant History (text patch) ----------
{
  let s = readFileSync(`${srcDir}/06-claimant-history.svg`, "utf8");
  const swaps = [
    ["▦  BY: December 31, 2026", "▦  BYE: December 31, 2026"],
    ["BY: December 31, 2026 · newest first", "BYE: December 31, 2026 · newest first"],
    ["(BY: 12/31/2026)", "(BYE: 12/31/2026)"],
    ["Able Cleared · Available Childcare Denied · Wor…", "Able Not Applicable · Available Childcare Deny · …"],
    ["Able Cleared · Available Cleared · Work Refusal…", "Able Not Applicable · Available Not Applicable · …"],
    ["☺ Priya Raman  ·  ⇄ Decision Changed", "☺ Priya Raman  ·  ⚒ Decision Changed"],
    ["☺ Sarah Johnson  ·  ⇄ Same as AI Recommendation", "☺ Sarah Johnson  ·  ⚒ Same as AI Recommendation"],
  ];
  for (const [a, b] of swaps) {
    if (s.includes(b)) continue; // already applied (v1.3)
    if (!s.includes(a)) throw new Error("06: not found: " + a);
    s = s.split(a).join(b);
  }
  writeFileSync(`${out}/06-claimant-history.svg`, s);
}
console.log("wireframes written");
