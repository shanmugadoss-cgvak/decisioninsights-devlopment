/* =========================================================
   AI Analysis — Briefing layout for the issue-card "Analysis" tab.
   Ported from pages/ai-analysis-lab.html (layout A · Briefing, compact,
   sections: facts + trace & grounding).
   Mounts into [data-issue-card][data-issue] [data-issue-panel="ai"] [data-aib].
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Shared sources, conversation, evidence, policy ---------- */
  const SOURCES = {
    conv:  { name: 'Claim conversation', short: 'Conversation', icon: 'messages-square' },
    hosp:  { name: 'Hospital Discharge Summary', short: 'Discharge', icon: 'file-text' },
    doc:   { name: "Doctor's Note", short: 'Dr. note', icon: 'stethoscope' },
    ws:    { name: 'Work Search Record', short: 'Work search', icon: 'clipboard-list' },
    emp:   { name: 'Employer records', short: 'Employer', icon: 'building-2' },
    sched: { name: 'Schedule Confirmation', short: 'Schedule', icon: 'calendar-check' },
    empr:  { name: 'Employer Response', short: 'Employer', icon: 'building-2' }
  };
  const SRC_EV = { hosp: 'E-001', doc: 'E-002', ws: 'E-003', emp: 'E-004', sched: 'E-005', empr: 'E-006' };

  const WHO = 'Paul Nader';
  const CONV = {
    'M-0042': { t: '08/09/2026 10:15 AM', ask: 'Were you physically able to work during the week ending August 8?', text: 'I was hospitalized Monday and Tuesday. My doctor cleared me Wednesday morning, and I was available after that.', hl: ['hospitalized Monday and Tuesday', 'I was available after that'] },
    'M-0044': { t: '08/09/2026 10:15 AM', ask: 'What caused you to be unable to work?', text: 'I slipped on ice outside my apartment, broke my right wrist, and went to the ER on 08/03.', hl: ['broke my right wrist', 'ER on 08/03'] },
    'M-0046': { t: '08/09/2026 10:16 AM', ask: 'Do you have medical documentation to support this?', text: "I can't find it right now, but I have the discharge summary. The cast comes off September 3.", hl: ["I can't find it right now", 'cast comes off September 3'] },
    'M-0048': { t: '08/09/2026 10:17 AM', ask: 'Are you currently able to work with any restrictions?', text: 'Doctor said no lifting over 10 pounds and no typing with that hand, but cleared me for light duty on 08/05.', hl: ['no lifting over 10 pounds and no typing', 'cleared me for light duty on 08/05'] },
    'M-0050': { t: '08/09/2026 10:18 AM', ask: 'Is there anything else about your ability to work this week?', text: "Honestly I wasn't able to work the entire week — not until the cast comes off.", hl: ['the entire week'] },
    'M-0052': { t: '08/09/2026 10:15 AM', ask: 'Were you available for work after your discharge?', text: 'Yes, I was available after discharge on 08/05 with no restrictions. I confirmed my schedule.', hl: ['available after discharge on 08/05 with no restrictions', 'I confirmed my schedule'] },
    'M-0054': { t: '08/09/2026 10:15 AM', ask: 'Did you have transportation available for all scheduled shifts?', text: 'Yes, I had transportation and I was ready for all shifts. No missed days after 08/05.', hl: ['I had transportation and I was ready for all shifts', 'No missed days after 08/05'] },
    'M-0056': { t: '08/09/2026 10:16 AM', ask: 'Did you refuse any work or miss a scheduled interview after your discharge?', text: 'No. I completed both required job contacts and did not turn down any work.', hl: ['completed both required job contacts', 'did not turn down any work'] },
    'M-0058': { t: '08/09/2026 10:16 AM', ask: 'Did you miss any scheduled interviews or trainings?', text: 'No, I attended everything required and was on time.', hl: ['attended everything required and was on time'] },
    'M-0060': { t: '08/09/2026 10:17 AM', ask: 'Can you confirm your availability for the entire week?', text: 'For 08/03-08/04 I was in hospital, but from 08/05 onward I was fully available.', hl: ['from 08/05 onward I was fully available'] },
    'M-0062': { t: '08/09/2026 10:16 AM', ask: 'Did any employer offer you suitable work this week?', text: "No offers were made. I applied to two places but haven't heard back yet.", hl: ['No offers were made', 'I applied to two places'] },
    'M-0064': { t: '08/09/2026 10:17 AM', ask: 'Have you been searching for work as required?', text: 'Yes, I did my two work searches and logged them in the Work Search Record.', hl: ['I did my two work searches'] },
    'M-0066': { t: '08/09/2026 10:18 AM', ask: 'Did your employer report any refusal?', text: "No, employer confirmed I didn't refuse anything.", hl: ["employer confirmed I didn't refuse anything"] }
  };
  const EVIDENCE = {
    'E-001': { src: 'hosp', file: 'Hospital Discharge Summary.pdf', loc: 'Page 1 · Discharge details', dated: '05/20/2026', datedNote: 'earlier than the 08/03 injury', text: 'Patient presented to ED on 08/03/2026 following a fall on ice. X-ray confirms distal radius fracture, right wrist. Admitted for observation; discharged 08/04/2026 in stable condition. Cast applied.', hl: ['08/03/2026', 'distal radius fracture, right wrist', 'discharged 08/04/2026'] },
    'E-002': { src: 'doc', file: "Doctor's Note.pdf", loc: 'Page 1 · Work status', dated: '05/20/2026', datedNote: 'earlier than the 08/03 injury', text: 'Patient may return to work on light duty effective 08/05/2026. Follow-up for cast removal scheduled 09/03/2026.', hl: ['light duty effective 08/05/2026'] },
    'E-003': { src: 'ws', file: 'Work Search Record', loc: 'Week ending 08/08/2026', dated: '08/09/2026', text: '08/06/2026 — Applied: Retail associate, Hartley Stores (no offer). 08/07/2026 — Inquiry: Front desk, Bayview Clinic (no offer).', hl: ['08/06/2026', '08/07/2026'] },
    'E-004': { src: 'emp', file: 'Employer records', loc: '—', missing: true, text: 'No employer response received for this claim week.' },
    'E-005': { src: 'sched', file: 'Schedule Confirmation.pdf', loc: 'Page 1 · Shift schedule', dated: '05/09/2026', text: 'Scheduled shifts for week ending 08/08/2026: Wed 08/05, Thu 08/06, Fri 08/07. Claimant confirmed all shifts; no shifts missed.', hl: ['Claimant confirmed all shifts', 'no shifts missed'] },
    'E-006': { src: 'empr', file: 'Employer Response.pdf', loc: 'Page 1 · Employer statement', dated: '05/20/2026', text: 'No offer of work was made to the claimant during the week ending 08/08/2026. The claimant did not refuse any work. Availability after 08/05 was not addressed.', hl: ['No offer of work was made', 'did not refuse any work'] }
  };
  // Sample policy text for the prototype — replace with the real policy library chunks.
  const POLICIES = {
    'POL-AB-001': { title: 'Able to Work', chunk: 'POLICY-CHUNK-AB-001-03', sec: '§ 3.1 General standard', text: 'A claimant is able to work for a week when they are physically and mentally capable of performing suitable work for the majority of the working days in that week. A temporary incapacity that ends during the week does not by itself make the claimant ineligible.', hl: ['majority of the working days', 'does not by itself make the claimant ineligible'] },
    'POL-AB-002': { title: 'Illness or Injury — Partial Week', chunk: 'POLICY-CHUNK-AB-002-01', sec: '§ 3.4 Partial-week incapacity', text: 'When illness or injury prevents work for part of a week, ability to work is measured from the date the claimant is medically released to work, including release to light or restricted duty.', hl: ['including release to light or restricted duty'] },
    'POL-AB-003': { title: 'Medical Restrictions & Suitable Work', chunk: 'POLICY-CHUNK-AB-003-02', sec: '§ 3.6 Restrictions', text: "Where a claimant has medical restrictions, the adjudicator must determine whether suitable work exists within those restrictions in the claimant's usual occupation or labor market.", hl: ['whether suitable work exists within those restrictions'] },
    'POL-AB-004': { title: 'Medical Documentation', chunk: 'POLICY-CHUNK-AB-004-01', sec: '§ 3.9 Evidence standard', text: 'Medical statements should be dated, signed by the treating provider, and cover the period in question.', hl: ['dated', 'cover the period in question'] },
    'POL-AV-001': { title: 'Available for Work', chunk: 'POLICY-CHUNK-AV-001-02', sec: '§ 4.1 General standard', text: 'A claimant is available for work when they are ready, willing and able to accept suitable work for the majority of the working days in the week, with no personal circumstances that would prevent them from accepting it.', hl: ['ready, willing and able to accept suitable work'] },
    'POL-AV-002': { title: 'Barriers to Availability', chunk: 'POLICY-CHUNK-AV-002-01', sec: '§ 4.3 Transportation and scheduling', text: 'Lack of transportation, childcare or other personal barriers that would prevent the claimant from reporting to suitable work must be considered when deciding availability.', hl: ['prevent the claimant from reporting to suitable work'] },
    'POL-AV-003': { title: 'Availability with Restrictions', chunk: 'POLICY-CHUNK-AV-003-01', sec: '§ 4.6 Restricted availability', text: 'Where a claimant limits the hours, duties or type of work they will accept, the adjudicator must determine whether a reasonable labor market exists for work within those limits.', hl: ['whether a reasonable labor market exists'] },
    'POL-WR-001': { title: 'Refusal of Suitable Work', chunk: 'POLICY-CHUNK-WR-001-02', sec: '§ 5.1 General standard', text: 'A refusal issue exists only when a bona fide offer of suitable work was made to the claimant and the claimant declined it without good cause.', hl: ['bona fide offer of suitable work', 'declined it without good cause'] },
    'POL-WR-002': { title: 'Work Search Requirement', chunk: 'POLICY-CHUNK-WR-002-01', sec: '§ 5.4 Weekly contacts', text: 'Claimants must make at least two work search contacts each week and record them in the Work Search Record.', hl: ['at least two work search contacts'] },
    'POL-WR-003': { title: 'Scheduled Appointments', chunk: 'POLICY-CHUNK-WR-003-01', sec: '§ 5.7 Interviews and trainings', text: 'Failure to attend a scheduled job interview, referral or required training without good cause may be treated as a refusal of suitable work.', hl: ['Failure to attend a scheduled job interview'] }
  };

  /* ---------- Per-issue datasets ---------- */
  // mx: per-source stance — s supports, c contradicts, p partial, m missing, n not applicable
  const DATA = {
    able: {
      confidence: 97.75,
      facts: [
        { ref: 'A1', q: 'What made claimant unable to work', v: 'Slipped on ice, broke right wrist, ER visit', status: 'established', conf: 88, src: ['hosp', 'conv'], mx: { conv: 's', hosp: 's', doc: 's' }, conv: ['M-0044'], ev: ['E-001'], pol: ['POL-AB-002'] },
        { ref: 'A2', q: 'Date incapacity began', v: '08/03/2026', status: 'established', conf: 90, src: ['hosp'], mx: { conv: 's', hosp: 's' }, conv: ['M-0044'], ev: ['E-001'], pol: ['POL-AB-002'] },
        { ref: 'A3', q: 'Dates unable to work', v: 'Hospitalized 08/03–08/04 (2 days)', status: 'disputed', conf: 72, src: ['hosp', 'conv'], mx: { conv: 'c', hosp: 's', doc: 's', emp: 'm' }, note: 'Claimant also said "entire week"', conv: ['M-0042', 'M-0050'], ev: ['E-001', 'E-002'], pol: ['POL-AB-002'] },
        { ref: 'A4', q: 'Medical clearance', v: 'Cleared for light duty on 08/05', status: 'established', conf: 88, src: ['doc', 'conv'], mx: { conv: 's', doc: 's' }, conv: ['M-0048'], ev: ['E-002'], pol: ['POL-AB-002'] },
        { ref: 'A5', q: 'Medical work restrictions', v: 'No lifting >10 lbs, no typing (right hand)', status: 'partial', conf: 74, src: ['conv', 'hosp'], mx: { conv: 's', hosp: 'p', doc: 'c', emp: 'm' }, note: "Doctor's note lists no restrictions", conv: ['M-0048'], ev: ['E-002'], pol: ['POL-AB-003'] },
        { ref: 'A6', q: 'Supporting medical documentation', v: 'Treating physician certification not provided', status: 'missing', conf: 50, src: [], mx: { conv: 'c', doc: 'p' }, conv: ['M-0046'], ev: [], pol: ['POL-AB-004'] },
        { ref: 'A7', q: 'Available for work after discharge', v: 'Yes — all scheduled shifts from 08/05', status: 'established', conf: 85, src: ['conv', 'ws'], mx: { conv: 's', ws: 's', emp: 'm' }, conv: ['M-0042'], ev: ['E-003'], pol: ['POL-AB-001'] }
      ],
      findings: [
        { n: '1', id: 'AB-1', title: 'Claimant was able to work for most of the claim week', facts: ['A3', 'A4', 'A7'], pol: 'POL-AB-001', ev: ['E-002', 'E-003'], conf: 92,
          reasoning: 'Hospitalization covered only 08/03–08/04. The doctor released the claimant to light duty on 08/05, leaving 3 of 5 working days where the claimant could work, and the claimant made 2 work search contacts in that time. The policy treats a claimant as able to work when they are capable for the majority of working days.',
          chain: [['fact', 'A4'], ['conv', 'M-0048'], ['ev', 'E-002'], ['pol', 'POL-AB-001']] },
        { n: '2', id: 'AB-2', title: 'Incapacity limited to 08/03 – 08/04', facts: ['A1', 'A2', 'A3'], pol: 'POL-AB-002', ev: ['E-001'], conf: 90,
          reasoning: 'The discharge summary records admission on 08/03 and discharge on 08/04. The claimant\'s first answer matches this. A later answer ("entire week") conflicts with it and is given less weight because no document supports it.',
          chain: [['fact', 'A3'], ['conv', 'M-0042'], ['ev', 'E-001'], ['pol', 'POL-AB-002']] },
        { n: '3', id: 'AB-3', title: 'Released to light duty from 08/05', facts: ['A4'], pol: 'POL-AB-002', ev: ['E-002'], conf: 88,
          reasoning: 'The doctor\'s note gives a light-duty release effective 08/05, and the claimant said the same thing in the conversation. Under partial-week policy, ability to work is measured from this release date.',
          chain: [['fact', 'A4'], ['conv', 'M-0048'], ['ev', 'E-002'], ['pol', 'POL-AB-002']] },
        { n: '4', id: 'AB-4', title: 'Restrictions may limit suitable work', facts: ['A5', 'A6'], pol: 'POL-AB-003', ev: ['E-002'], conf: 74,
          reasoning: 'The claimant reports no lifting over 10 lbs and no typing, but the doctor\'s note lists no restrictions. The policy requires checking whether suitable work exists within any restrictions, so this finding needs the adjudicator\'s review.',
          chain: [['fact', 'A5'], ['conv', 'M-0048'], ['ev', 'E-002', 'contradicts'], ['pol', 'POL-AB-003']] }
      ]
    },
    available: {
      confidence: 94,
      facts: [
        { ref: 'V1', q: 'Available for work after discharge', v: 'Yes — from 08/05', status: 'established', conf: 92, src: ['conv', 'sched'], mx: { conv: 's', sched: 's' }, conv: ['M-0052', 'M-0060'], ev: ['E-005'], pol: ['POL-AV-001'] },
        { ref: 'V2', q: 'Schedule confirmed', v: 'All shifts confirmed, none missed after 08/05', status: 'established', conf: 90, src: ['sched', 'conv'], mx: { conv: 's', sched: 's' }, conv: ['M-0052', 'M-0054'], ev: ['E-005'], pol: ['POL-AV-001'] },
        { ref: 'V3', q: 'Transportation', v: 'Available for all scheduled shifts', status: 'partial', conf: 70, src: ['conv'], mx: { conv: 's' }, note: 'Conversation only — no document', conv: ['M-0054'], ev: [], pol: ['POL-AV-002'] },
        { ref: 'V4', q: 'Restrictions affecting availability', v: 'None reported', status: 'disputed', conf: 68, src: ['conv', 'doc'], mx: { conv: 'c', doc: 's' }, note: 'Claimant also reported lifting and typing restrictions', conv: ['M-0052', 'M-0048'], ev: ['E-002'], pol: ['POL-AV-003'] },
        { ref: 'V5', q: 'Employer confirmation of availability', v: 'Employer response does not address availability', status: 'missing', conf: 50, src: [], mx: { empr: 'p' }, conv: [], ev: [], pol: ['POL-AV-001'] }
      ],
      findings: [
        { n: '1', id: 'AV-1', title: 'Claimant was available for work from 08/05', facts: ['V1', 'V2'], pol: 'POL-AV-001', ev: ['E-005'], conf: 91,
          reasoning: 'The claimant said they were available immediately after discharge on 08/05, and the schedule confirmation shows all remaining shifts were confirmed with none missed. That covers the majority of working days in the week.',
          chain: [['fact', 'V1'], ['conv', 'M-0052'], ['ev', 'E-005'], ['pol', 'POL-AV-001']] },
        { n: '2', id: 'AV-2', title: 'No barriers to reporting for work', facts: ['V2', 'V3'], pol: 'POL-AV-002', ev: ['E-005'], conf: 82,
          reasoning: 'The claimant reported having transportation and being ready for all shifts, and no shifts were missed after 08/05. Transportation is supported only by the claimant\'s statement.',
          chain: [['fact', 'V3'], ['conv', 'M-0054'], ['ev', 'E-005'], ['pol', 'POL-AV-002']] },
        { n: '3', id: 'AV-3', title: 'Restrictions need review against availability', facts: ['V4', 'V5'], pol: 'POL-AV-003', ev: ['E-002'], conf: 68,
          reasoning: 'The claimant said they were available "with no restrictions", but in another answer described lifting and typing restrictions. If those limits apply, the adjudicator must check whether a labor market exists for work within them.',
          chain: [['fact', 'V4'], ['conv', 'M-0048'], ['ev', 'E-002', 'contradicts'], ['pol', 'POL-AV-003']] }
      ]
    },
    refusal: {
      confidence: 88,
      facts: [
        { ref: 'R1', q: 'Offers of suitable work', v: 'None made during the claim week', status: 'established', conf: 94, src: ['conv', 'empr'], mx: { conv: 's', empr: 's' }, conv: ['M-0062'], ev: ['E-006'], pol: ['POL-WR-001'] },
        { ref: 'R2', q: 'Work refused', v: 'None reported', status: 'established', conf: 92, src: ['conv', 'empr'], mx: { conv: 's', empr: 's' }, conv: ['M-0056', 'M-0066'], ev: ['E-006'], pol: ['POL-WR-001'] },
        { ref: 'R3', q: 'Work search contacts', v: '2 completed (08/06, 08/07)', status: 'established', conf: 95, src: ['ws', 'conv'], mx: { conv: 's', ws: 's' }, conv: ['M-0064', 'M-0056'], ev: ['E-003'], pol: ['POL-WR-002'] },
        { ref: 'R4', q: 'Required interviews and trainings', v: 'All attended, on time', status: 'partial', conf: 72, src: ['conv'], mx: { conv: 's' }, note: 'Conversation only — no attendance record', conv: ['M-0058'], ev: [], pol: ['POL-WR-003'] }
      ],
      findings: [
        { n: '1', id: 'WR-1', title: 'No suitable work was refused', facts: ['R1', 'R2'], pol: 'POL-WR-001', ev: ['E-006'], conf: 94,
          reasoning: 'No offer of work was made during the week, so no refusal issue can arise. The employer response matches the claimant\'s statement that no work was turned down.',
          chain: [['fact', 'R2'], ['conv', 'M-0066'], ['ev', 'E-006'], ['pol', 'POL-WR-001']] },
        { n: '2', id: 'WR-2', title: 'Work search requirement met', facts: ['R3'], pol: 'POL-WR-002', ev: ['E-003'], conf: 95,
          reasoning: 'The Work Search Record lists two contacts on 08/06 and 08/07, which meets the weekly requirement. The claimant described the same two contacts.',
          chain: [['fact', 'R3'], ['conv', 'M-0064'], ['ev', 'E-003'], ['pol', 'POL-WR-002']] },
        { n: '3', id: 'WR-3', title: 'Attendance relies on claimant statement', facts: ['R4'], pol: 'POL-WR-003', ev: [], conf: 72,
          reasoning: 'The claimant said they attended every required interview and training on time. No attendance record is on file, so this rests on the claimant\'s statement alone.',
          chain: [['fact', 'R4'], ['conv', 'M-0058'], ['pol', 'POL-WR-003']] }
      ]
    }
  };

  /* ---------- Helpers (ported from the lab, fixed to: pct confidence, sources on, trace on) ---------- */
  let K = 'able'; // dataset currently being rendered / traced
  const D = () => DATA[K];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const icon = n => `<i data-lucide="${n}"></i>`;
  const lvl = c => (c >= 80 ? 'high' : c >= 60 ? 'mid' : 'low');
  const conf = c => (c == null ? '<span class="cf none">—</span>' : `<span class="cf ${lvl(c)}">${Math.round(c)}%</span>`); // whole percent
  const ST = { established: ['Established', 'check'], partial: ['Partial', 'circle-dashed'], disputed: ['Disputed', 'git-compare'], missing: ['Missing', 'circle-off'] };
  const st = s => `<span class="st ${s}">${icon(ST[s][1])}${ST[s][0]}</span>`;
  const tr = (ref, label, cls = '') => `<button type="button" class="tr ${cls}" data-aib-trace="${K}|${ref}">${label}</button>`;
  const srcRef = (k, f) => (k === 'conv' ? `conv:${(f && f.conv && f.conv[0]) || 'M-0042'}` : `ev:${SRC_EV[k]}`);
  const src = (k, f) => `<button type="button" class="src" data-aib-trace="${K}|${srcRef(k, f)}" title="Open grounding">${icon(SOURCES[k].icon)}${SOURCES[k].short}</button>`;
  const srcs = (arr, f) => arr.map(k => src(k, f)).join('');
  const factLink = r => tr(`fact:${r}`, r, 'id');
  const polLink = (id, name) => `${tr(`pol:${id}`, id, 'id')}${name ? `<span class="pol-name">${esc(POLICIES[id].title)}</span>` : ''}`;
  const evName = id => (EVIDENCE[id].src ? SOURCES[EVIDENCE[id].src].name : EVIDENCE[id].file);
  const isMissing = id => !!EVIDENCE[id].missing;
  const evLink = id => (isMissing(id) ? `<span class="caveat">${icon('circle-off')}${esc(evName(id))} — not on file</span>` : tr(`ev:${id}`, esc(evName(id)), 'plain'));
  const markup = (text, hls) => (hls || []).reduce((t, h) => t.replace(esc(h), `<mark>${esc(h)}</mark>`), esc(text));
  const STEP = { fact: 'scan-text', conv: 'messages-square', ev: 'file-text', pol: 'scale' };
  const none = txt => `<span class="muted">${txt}</span>`;

  // Finding drawer links stay on the same page: a "jump" scrolls to that step of the trace path below (switching the fact tab if needed) and highlights it
  const jump = (ref, label, cls = '') => `<button type="button" class="tr jump ${cls}" data-aib-jump="${ref}" title="Show in the trace path">${label}</button>`;
  const idTag = id => `<span class="fact-id">${id}</span>`; // an id shown as plain text (inside the finding's trace)
  const reasonCard = f => `<div class="reason"><b>${icon('sparkles')}AI Reasoning</b><div class="reason-p">${esc(f.reasoning)}</div>${jump(`pol:${f.pol}`, 'View policy in context', 'plain')}</div>`;
  const convCard = (id, linked = false) => { const m = CONV[id];
    return `<div class="gcard conv"><header>${icon('messages-square')}Conversation ${linked ? tr(`conv:${id}`, id, 'id plain') : idTag(id)}<span class="right">${m.t}</span></header>${m.ask ? `<div class="q"><b>Q:</b> ${esc(m.ask)}</div>` : ''}<blockquote>${markup(m.text, m.hl)}</blockquote><div class="rel">— ${WHO}, verbatim</div></div>`; };
  const evCard = (id, how, linked = false) => { const e = EVIDENCE[id];
    if (isMissing(id)) return `<div class="gcard bad"><header>${icon('circle-off')}Evidence ${id}</header><b>${esc(evName(id))}</b> is not on file. ${esc(e.text)}</div>`;
    return `<div class="gcard ev"><header>${icon('file-text')}Evidence ${linked ? tr(`ev:${id}`, id, 'id plain') : idTag(id)}<span class="right">${esc(e.loc)}</span></header><div class="gtitle">${esc(e.file)}${how ? ` <span class="st disputed">${how}</span>` : ''}</div><div class="snip">${markup(e.text, e.hl)}</div>${e.dated ? `<div class="rel">Document dated ${e.dated}${e.datedNote ? ` <span class="caveat">· ${e.datedNote}</span>` : ''}</div>` : ''}</div>`; };
  const polCard = (id, linked = false) => { const p = POLICIES[id];
    return `<div class="gcard pol"><header>${icon('scale')}${linked ? tr(`pol:${id}`, id, 'id plain') : idTag(id)}<span class="right">${esc(p.chunk)}</span></header><div class="gtitle">${esc(p.title)} <span class="muted">${esc(p.sec)}</span></div><div class="snip">${markup(p.text, p.hl)}</div></div>`; };
  const factCard = (ref, linked = false) => { const f = D().facts.find(x => x.ref === ref);
    return `<div class="gcard"><header>${icon('scan-text')}Fact ${linked ? tr(`fact:${ref}`, ref, 'id plain') : idTag(ref)}<span class="right">${st(f.status)}</span></header><div class="gtitle">${esc(f.q)}</div><div>${esc(f.v)}</div><div class="rel">Confidence ${conf(f.conf)}</div></div>`; };
  // Every id inside the drawer is plain text (cards default to linked = false, user 2026-10-16): nothing in the drawer opens another drawer page
  const chainView = chain => `<div class="chain">${chain.map(([t, id, how]) => `<div class="step ${t}${t === 'ev' && (how || isMissing(id)) ? ' bad' : ''}" data-step="${t}:${id}"><span class="rail"><span>${icon(STEP[t])}</span></span><div>${
    t === 'fact' ? factCard(id, false) : t === 'conv' ? convCard(id, false) : t === 'ev' ? evCard(id, how, false) : polCard(id, false)}</div></div>`).join('')}</div>`;
  // Trace path for one related fact of a finding: fact → its conversation answers → its documents → the finding's policy
  const factChain = (f, ref) => { const x = D().facts.find(y => y.ref === ref);
    return [['fact', ref], ...x.conv.map(id => ['conv', id]), ...x.ev.map(id => ['ev', id, x.mx[EVIDENCE[id].src] === 'c' ? 'contradicts' : '']), ['pol', f.pol]]; };
  // Trace path heading with the related facts as small pill tabs on the right (ref only; the question is the hover title).
  // The AI's lead fact (first step of the finding's chain) opens first.
  const factTabs = f => { const lead = f.chain[0][1], sel = f.facts.includes(lead) ? lead : f.facts[0];
    return `<section class="aib-sec"><h3>${icon('route')}Trace path<div class="fact-tabs" role="tablist" aria-label="Related facts"><span class="fact-tabs-label">Related facts</span>${f.facts.map(r => { const x = D().facts.find(y => y.ref === r);
      return `<button type="button" role="tab" class="fact-tab${r === sel ? ' is-active' : ''}" aria-selected="${r === sel}" data-aib-fact-tab="${r}" title="${esc(`${r} · ${x.q}`)}">${r}</button>`; }).join('')}</div></h3>
      <div class="aib-sec-body">${f.facts.map(r => `<div class="fact-panel" role="tabpanel" data-aib-fact-panel="${r}"${r === sel ? '' : ' hidden'}>${chainView(factChain(f, r))}</div>`).join('')}</div></section>`; };
  const secHead = (title, count, ico) => `<header><span class="ico ${ico}">${icon({ facts: 'scan-text', trace: 'route' }[ico])}</span><h4>${title}</h4><span class="count">${count}</span></header>`;

  /* ---------- Briefing ---------- */
  const findingsTable = d => `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Finding / conclusion</th><th>Related facts</th><th>Applicable policy</th><th>Confidence</th><th>Trace</th></tr></thead><tbody>${d.findings.map(f => `<tr>
      <td class="muted n">${f.n}</td>
      <td class="q">${esc(f.title)}</td>
      <td>${f.facts.map(factLink).join(', ')}</td>
      <td>${polLink(f.pol)}</td>
      <td>${conf(f.conf)}</td>
      <td>${tr(`finding:${f.id}`, 'Full trace')}</td></tr>`).join('')}</tbody></table></div>`;

  const factsTable = d => `<div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>ID</th><th>Fact</th><th>Finding</th><th>Status</th><th>Evidence</th><th>Policy</th><th>Confidence</th></tr></thead>
      <tbody>${d.facts.map(f => `<tr><td>${factLink(f.ref)}</td><td class="q">${esc(f.q)}</td><td>${esc(f.v)}${f.note ? `<div class="muted note">${icon('info')} ${esc(f.note)}</div>` : ''}</td><td>${st(f.status)}</td><td>${f.src.length ? srcs(f.src, f) : none('None')}</td><td>${f.pol.map(x => polLink(x)).join('<br>')}</td><td>${conf(f.conf)}</td></tr>`).join('')}</tbody>
    </table></div>`;

  function briefing(key) {
    K = key;
    const d = D();
    const est = d.facts.filter(f => f.status === 'established').length;
    const confChip = d.confidence == null
      ? `<span class="kchip">${icon('sparkles')}AI confidence ${conf(null)}</span>`
      : `<span class="kchip ${lvl(d.confidence) === 'high' ? 'ok' : 'warn'}">${icon('sparkles')}AI confidence ${conf(d.confidence)}</span>`;
    return `<div class="an">
        <div class="brief-kpis">
          ${confChip}
          <span class="kchip ok">${icon('check')}<b>${est}/${d.facts.length}</b> facts established</span>
          <span class="kchip trace">${icon('route')}<b>${d.findings.length}</b> findings · <b>${new Set(d.findings.map(f => f.pol)).size}</b> policies cited</span>
        </div>
        <section class="sec">${secHead('Facts', d.facts.length, 'facts')}<div class="body flush">${factsTable(d)}</div></section>
        <section class="sec">${secHead('Findings and Evidence', d.findings.length, 'trace')}<div class="body flush">${findingsTable(d)}</div></section>
      </div>`;
  }

  /* ---------- Trace drawer ---------- */
  const traceStack = [];
  function traceBody(t, id) {
    const d = D();
    if (t === 'finding') {
      const f = d.findings.find(x => x.id === id);
      return { title: `Finding ${f.n}`, sub: f.title, html: `
        <section class="aib-sec"><h3>${icon('file-search')}Summary</h3><div class="aib-sec-body">
        <dl class="kv"><dt>Confidence</dt><dd>${conf(f.conf)}</dd><dt>Policy</dt><dd class="jumps">${jump(`pol:${f.pol}`, `${icon('scale')}${f.pol}`, 'chip')}<span class="jump-name">${esc(POLICIES[f.pol].title)}</span></dd><dt>Evidence</dt><dd class="jumps">${f.ev.length ? f.ev.map(id => (isMissing(id) ? evLink(id) : jump(`ev:${id}`, `${icon('file-text')}${esc(evName(id))}`, 'chip'))).join('') : none('None on file')}</dd></dl>
        ${reasonCard(f)}</div></section>
        ${factTabs(f)}` };
    }
    if (t === 'fact') {
      const f = d.facts.find(x => x.ref === id);
      return { title: `Fact ${id}`, sub: f.q, html: `
        ${factCard(id)}
        ${f.note ? `<div class="caveat">${icon('git-compare')}${esc(f.note)}</div>` : ''}
        <h5>Claimant said</h5>${f.conv.length ? f.conv.map(convCard).join('') : none('Not discussed in the conversation.')}
        <h5>Documents</h5>${f.ev.length ? f.ev.map(e => evCard(e, f.mx[EVIDENCE[e].src] === 'c' ? 'contradicts' : '')).join('') : none('No document supports this fact.')}
        <h5>Policy</h5>${f.pol.map(polCard).join('')}` }; // no "Used in findings" list (user, 2026-10-16)
    }
    if (t === 'conv') {
      const facts = d.facts.filter(f => f.conv.includes(id));
      return { title: `Conversation ${id}`, sub: 'Verbatim claimant statement', html: `${convCard(id)}<h5>Supports facts</h5><div>${facts.map(f => `<div>${idTag(f.ref)} ${esc(f.q)}</div>`).join('') || none('None')}</div>` };
    }
    if (t === 'ev') {
      const e = EVIDENCE[id], k = e.src;
      const facts = d.facts.filter(f => f.ev.includes(id) || (k && ['s', 'c', 'p'].includes(f.mx[k])));
      const lab = { s: 'supports', c: 'contradicts', p: 'partly supports' };
      const cls = { s: 'established', c: 'disputed', p: 'partial' };
      return { title: `Evidence ${id}`, sub: e.file, html: `${evCard(id)}<h5>Facts this evidence touches</h5><div class="stack">${facts.map(f => `<div>${idTag(f.ref)} ${esc(f.q)} ${lab[f.mx[k]] ? `<span class="st ${cls[f.mx[k]]}">${lab[f.mx[k]]}</span>` : ''}</div>`).join('') || none('None')}</div>` };
    }
    const p = POLICIES[id];
    return { title: id, sub: p.title, html: `${polCard(id)}<div class="ground-note">${icon('info')}Highlighted text is the clause the AI relied on.</div>` }; // no "Applied in findings" list (user, 2026-10-16)
  }

  let drawer, backdrop;
  function openTrace(full, push = true) {
    const [key, ref] = full.split('|');
    const [t, id] = ref.split(':');
    K = key;
    if (push) traceStack.push(full);
    const b = traceBody(t, id);
    // Same header / body / slide-in as the Claimant History drawer (app-new.css .history-*)
    const headIcon = { finding: 'route', fact: 'scan-text', conv: 'messages-square', ev: 'file-text', pol: 'scale' }[t] || 'route';
    drawer.innerHTML = `<header class="aib-head"><span class="aib-head-icon">${icon(headIcon)}</span><div><h2>${esc(b.title)}</h2><p>${esc(b.sub)}</p></div><button type="button" class="x" data-aib-close aria-label="Close" title="Close">${icon('x')}</button></header>
      ${traceStack.length > 1 ? `<div class="nav"><button type="button" class="btn" data-aib-back>${icon('arrow-left')}Back</button></div>` : ''}
      <div class="dbody">${b.html}</div>`;
    if (window.lucide) lucide.createIcons();
    if (!drawer.classList.contains('is-open')) {
      clearTimeout(drawer._hide);
      drawer.hidden = false; backdrop.hidden = false;
      void drawer.offsetWidth; // let the closed position paint, then slide in
      drawer.classList.add('is-open'); backdrop.classList.add('is-open');
    }
  }
  // Finding drawer: switch the trace path to one related fact, in place
  function showFactTab(ref) {
    clearTarget();
    drawer.querySelectorAll('[data-aib-fact-tab]').forEach(b => { const on = b.dataset.aibFactTab === ref; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    drawer.querySelectorAll('[data-aib-fact-panel]').forEach(p => { p.hidden = p.dataset.aibFactPanel !== ref; });
  }
  // Scroll to a step of the trace path ("pol:POL-AB-001", "ev:E-003") and keep it SELECTED: blue card with a "Selected" tag,
  // the other steps dimmed, the clicked chip filled. The open fact is kept when it has that step. Clicking the same chip again,
  // or a fact tab, clears the selection.
  function clearTarget() {
    drawer.querySelectorAll('[data-aib-clear-target]').forEach(b => b.remove());
    drawer.querySelectorAll('.step.is-target').forEach(s => s.classList.remove('is-target'));
    drawer.querySelectorAll('.fact-panel.has-target').forEach(p => p.classList.remove('has-target'));
    drawer.querySelectorAll('[data-aib-jump].is-active').forEach(b => b.classList.remove('is-active'));
  }
  function jumpTo(ref) {
    const wasOn = !!drawer.querySelector(`[data-aib-jump="${ref}"].is-active`);
    clearTarget();
    if (wasOn) return;
    const panels = [...drawer.querySelectorAll('[data-aib-fact-panel]')];
    const has = p => p.querySelector(`[data-step="${ref}"]`);
    const panel = panels.find(p => !p.hidden && has(p)) || panels.find(has);
    if (!panel) return;
    if (panel.hidden) showFactTab(panel.dataset.aibFactPanel);
    const step = has(panel);
    step.classList.add('is-target');
    // "Selected ✕" tag on the card itself clears the highlight right where the reader is (Esc does too)
    step.querySelector('.gcard').insertAdjacentHTML('afterbegin', `<button type="button" class="sel-clear" data-aib-clear-target title="Clear highlight (Esc)" aria-label="Clear highlight">Selected${icon('x')}</button>`);
    if (window.lucide) lucide.createIcons();
    panel.classList.add('has-target');
    drawer.querySelectorAll(`[data-aib-jump="${ref}"]`).forEach(b => b.classList.add('is-active'));
    step.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function closeTrace() {
    if (!drawer || drawer.hidden) return;
    traceStack.length = 0;
    drawer.classList.remove('is-open'); backdrop.classList.remove('is-open');
    drawer._hide = setTimeout(() => { drawer.hidden = true; backdrop.hidden = true; }, 250);
  }

  /* ---------- Init ---------- */
  function init() {
    let mounted = 0;
    document.querySelectorAll('[data-issue-card][data-issue]').forEach(card => {
      const key = card.dataset.issue;
      const mount = card.querySelector('[data-issue-panel="ai"] [data-aib]');
      if (!mount || !DATA[key]) return;
      mount.innerHTML = briefing(key);
      mounted++;
    });
    if (!mounted) return;

    backdrop = document.createElement('div');
    backdrop.className = 'aib-drawer-bk';
    backdrop.hidden = true;
    backdrop.setAttribute('data-aib-bk', '');
    drawer = document.createElement('aside');
    drawer.className = 'aib-drawer';
    drawer.hidden = true;
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', 'Trace and grounding');
    document.body.append(backdrop, drawer);

    document.addEventListener('click', e => {
      if (e.target.closest('[data-aib-bk]') || e.target.closest('[data-aib-close]')) return closeTrace();
      if (e.target.closest('[data-aib-back]')) { traceStack.pop(); return openTrace(traceStack[traceStack.length - 1], false); }
      if (e.target.closest('[data-aib-clear-target]')) return clearTarget();
      const tab = e.target.closest('[data-aib-fact-tab]');
      if (tab) return showFactTab(tab.dataset.aibFactTab);
      const jumpBtn = e.target.closest('[data-aib-jump]');
      if (jumpBtn) { e.preventDefault(); e.stopPropagation(); return jumpTo(jumpBtn.dataset.aibJump); }
      const t = e.target.closest('[data-aib-trace]');
      if (t) { e.preventDefault(); e.stopPropagation(); openTrace(t.dataset.aibTrace); }
    }, true);
    // Esc first clears a highlighted trace step, then closes the drawer
    document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!drawer.hidden && drawer.querySelector('.step.is-target')) clearTarget(); else closeTrace(); });
    if (window.lucide) lucide.createIcons();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
