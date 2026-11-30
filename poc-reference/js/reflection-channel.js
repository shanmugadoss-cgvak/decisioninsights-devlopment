/*
 * Reflection questions: link between the adjudicator page and the claimant pages (prototype, no backend).
 *
 * The adjudicator page publishes a request here when "Send to Claimant" is used; the claimant pages read it from the same
 * browser storage, and the claimant's answers are written back so the adjudicator page can flip Sent -> Answered.
 *
 * Storage key: ci_reflection_request
 * Payload: { id, round, claimLabel, claimPeriod, claimType, weekEnding, sentAt, dueAt, sentBy, status: "sent" | "answered",
 *            questions: [{ id, text, origin: "ai" | "adjudicator", answer, answeredAt }], answeredAt }
 *
 * Claimant pages (this file wires them by page name):
 *   claims.html               banner + "Response needed" row (filing a new claim is NOT blocked, user 2026-10-23)
 *   claimant-reflection.html  previous conversation first, then the questions one by one, then Submit answers
 */
(function () {
  "use strict";

  const KEY = "ci_reflection_request";
  const DRAFT_PREFIX = "ci_reflection_draft_";
  const RESPONSE_PAGE = "claimant-reflection.html";
  const MAX_ANSWER = 500;

  const storage = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* storage unavailable */ } },
  };
  const read = () => { try { const raw = storage.get(KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } };
  const write = (request) => storage.set(KEY, JSON.stringify(request));
  const clear = () => storage.del(KEY);
  const pending = () => { const r = read(); return r && r.status === "sent" ? r : null; };
  window.ciReflection = { KEY, read, write, clear, pending };

  const page = (location.pathname.split("/").pop() || "").toLowerCase();
  const icons = () => { try { window.lucide?.createIcons(); } catch (e) { /* icons are decorative */ } };
  const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const fmt = (iso) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("en-US", { month: "2-digit", day: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true }); // US format, same as the rest of the prototype: 10/13/2026, 12:40 PM
  };
  // claim period shown as MM/DD/YYYY–MM/DD/YYYY (the claims list row is still matched on its own label)
  const period = (request) => request.claimPeriod || request.claimLabel;
  const el = (tag, className, html) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (html !== undefined) node.innerHTML = html;
    return node;
  };
  // Answering additional questions and filing a new claim are separate (user, 2026-10-23): no redirect, no blocked links.

  // ---- claims list: banner and row marker
  function initClaimsPage() {
    const request = pending();
    const content = document.querySelector("main.content");
    if (!content) return;
    document.querySelector("[data-rq-claims-banner]")?.remove();
    document.querySelectorAll(".table-row.is-attention").forEach((row) => row.classList.remove("is-attention"));
    if (!request) return;
    const count = request.questions.length;
    const due = request.dueAt ? ` Please reply by ${fmt(request.dueAt)}.` : "";
    const banner = el("section", "rq-claims-banner",
      '<span class="rq-claims-banner-icon" aria-hidden="true"><i data-lucide="message-circle-question"></i></span>' +
      '<div class="rq-claims-banner-copy"><strong></strong><span></span></div>' +
      `<a class="button" href="${RESPONSE_PAGE}">Answer questions <i data-lucide="arrow-right"></i></a>`);
    banner.setAttribute("data-rq-claims-banner", "");
    banner.setAttribute("role", "status");
    banner.querySelector("strong").textContent = `Your claim reviewer needs more information (${count} question${count === 1 ? "" : "s"})`;
    banner.querySelector(".rq-claims-banner-copy span").textContent = `We have additional questions about your claim for the period ${period(request)}.${due}`;
    content.prepend(banner);

    document.querySelectorAll(".claims-table .table-row:not(.table-head)").forEach((row) => {
      const label = row.querySelector("span")?.textContent.trim();
      if (label !== request.claimLabel) return;
      row.classList.add("is-attention");
      const statusCell = row.querySelector("span:nth-of-type(4)");
      if (statusCell && !statusCell.querySelector(".pill.attention")) {
        const pill = el("span", "pill attention", "Response needed");
        statusCell.appendChild(pill);
      }
      const action = row.querySelector("a.action");
      if (action) {
        action.setAttribute("href", RESPONSE_PAGE);
        action.className = "button small action";
        action.innerHTML = 'Respond <i data-lucide="arrow-right"></i>';
      }
    });

    icons();
  }

  // ---- response page
  const CONVERSATION = [
    ["ClaimInsights Assistant", "Were you physically able to work during the week ending August 8?"],
    ["You", "I was hospitalized Monday and Tuesday. My doctor cleared me Wednesday morning, and I was available after that."],
    ["ClaimInsights Assistant", "What caused you to be unable to work?"],
    ["You", "I slipped on ice outside my apartment, broke my right wrist, and went to the ER on 08/03."],
    ["ClaimInsights Assistant", "Do you have medical documentation to support this?"],
    ["You", "I can't find it right now, but I have the discharge summary. The cast comes off September 3."],
    ["ClaimInsights Assistant", "Did you have transportation available for all scheduled shifts?"],
    ["You", "Yes, I had transportation and I was ready for all shifts. No missed days after 08/05."],
    ["ClaimInsights Assistant", "Did you refuse any work or miss a scheduled interview after your discharge?"],
    ["You", "No. I completed both required job contacts and did not turn down any work."],
    ["ClaimInsights Assistant", "Fact-finding is complete. Your answers were sent for review."],
  ];

  function renderConversation(request) {
    const box = document.querySelector("[data-rq-convo]");
    if (!box || box.dataset.ready) return;
    box.dataset.ready = "1";
    CONVERSATION.forEach(([who, text], i) => {
      const mine = who === "You";
      const line = el("div", `transcript-line${mine ? " user" : ""}`);
      const avatar = mine
        ? el("span", "message-avatar", '<i data-lucide="user"></i>')
        : el("span", "message-avatar ci-avatar", "CI");
      const body = el("div");
      const name = el("strong");
      name.textContent = who;
      const time = el("span");
      time.textContent = `08/09/2026 10:${String(14 + Math.floor(i / 2)).padStart(2, "0")} AM`;
      const p = el("p");
      p.textContent = text;
      body.append(name, time, p);
      if (mine) line.append(body, avatar); else line.append(avatar, body);
      box.appendChild(line);
    });
    icons();
  }

  const setState = (name) => {
    document.querySelectorAll("[data-rq-state]").forEach((node) => { node.hidden = node.dataset.rqState !== name; });
  };

  function renderResponsePage() {
    const request = read();
    const claimLabel = request ? period(request) : "your previous claim";
    document.querySelectorAll("[data-rq-claim-label]").forEach((n) => { n.textContent = claimLabel; });
    document.querySelectorAll("[data-rq-claim-type]").forEach((n) => { n.textContent = request?.claimType || "Weekly Eligibility"; });

    if (!request) { setState("empty"); return; }
    renderConversation(request);
    if (request.status === "answered") { renderDone(request); setState("done"); return; }
    renderForm(request);
    setState("form");
  }

  // Reply deadline (user, 2026-10-21: "very important for the claimant"). A strong badge "REPLY BY <date>" with the time
  // left, ticking every second. In the last 10 minutes it turns red, counts mm:ss and a red alert with a big countdown
  // appears at the top of the form. Once the deadline passes the badge reads "Past due".
  const URGENT_MS = 10 * 60 * 1000;
  let dueTimer = null;
  const two = (n) => String(n).padStart(2, "0");
  const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${two(Math.floor(s / 60))}:${two(s % 60)}`; };
  const leftText = (ms) => {
    if (ms <= URGENT_MS) return `${mmss(ms)} left`;
    const min = Math.floor(ms / 60000), h = Math.floor(min / 60), d = Math.floor(h / 24);
    if (d >= 1) return `${d} day${d === 1 ? "" : "s"}${h % 24 ? ` ${h % 24} h` : ""} left`;
    if (h >= 1) return `${h} h${min % 60 ? ` ${min % 60} min` : ""} left`;
    return `${min} min left`;
  };
  function startDueClock(request, due) {
    const urgent = document.querySelector("[data-rq-urgent]");
    window.clearInterval(dueTimer);
    if (!due) return;
    if (!request.dueAt) { due.hidden = true; if (urgent) urgent.hidden = true; return; }
    const end = new Date(request.dueAt).getTime();
    let mode = "";
    const tick = () => {
      const left = end - Date.now();
      const next = left <= 0 ? "late" : left <= URGENT_MS ? "urgent" : "normal";
      if (next !== mode) { // rebuild the badge only when the state changes
        mode = next;
        due.className = `rq-due is-${mode}`;
        due.innerHTML = mode === "late"
          ? '<i data-lucide="alarm-clock-off"></i><span class="rq-due-main"><small>Past due</small><b>Please reply as soon as you can</b></span>'
          : `<i data-lucide="${mode === "urgent" ? "timer" : "clock"}"></i><span class="rq-due-main"><small>Reply by</small><b>${fmt(request.dueAt)}</b></span><span class="rq-due-left" data-rq-due-left></span>`;
        due.hidden = false;
        if (urgent) urgent.hidden = mode !== "urgent";
        const at = document.querySelector("[data-rq-urgent-at]");
        if (at) at.textContent = fmt(request.dueAt);
        icons();
      }
      const leftEl = due.querySelector("[data-rq-due-left]");
      if (leftEl) leftEl.textContent = leftText(left);
      const clock = document.querySelector("[data-rq-urgent-clock]");
      if (clock && mode === "urgent") clock.textContent = mmss(left);
      if (mode === "late") window.clearInterval(dueTimer);
    };
    tick();
    dueTimer = window.setInterval(tick, 1000);
  }

  const MAX_FILE_BYTES = 10 * 1024 * 1024;
  const attached = {}; // question id -> [{ name, size, type }] (kept while the page is open)
  const readableSize = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`);
  // Confirmation popover anchored to the clicked button: the same card as the DecisionInsights side (.ci-popover:
  // eyebrow "PLEASE CONFIRM", question, Cancel / OK in a slate strip). Opens above the button (below when there is no room).
  function confirmPopover(anchor, { message, note = "", icon = "circle-help", ok = "Confirm" }) {
    return new Promise((resolve) => {
      document.querySelector("[data-rq-confirm]")?.__cancel?.();
      const pop = el("div", "ci-popover rq-confirm-pop");
      pop.dataset.rqConfirm = "";
      pop.setAttribute("role", "alertdialog");
      pop.setAttribute("aria-label", message);
      pop.innerHTML = '<span class="ci-pop-arrow" aria-hidden="true"></span>' +
        `<div class="ci-pop-body"><span class="ci-pop-icon"><i data-lucide="${icon}"></i></span><div class="ci-pop-copy"><span class="ci-pop-eyebrow">Please confirm</span><p class="ci-pop-msg"></p>${note ? '<span class="rq-confirm-note"></span>' : ""}</div></div>` +
        '<div class="ci-pop-actions"><button type="button" class="ci-pop-btn cancel" data-pop-no>Cancel</button><button type="button" class="ci-pop-btn ok" data-pop-ok></button></div>';
      pop.querySelector(".ci-pop-msg").textContent = message;
      if (note) pop.querySelector(".rq-confirm-note").textContent = note;
      pop.querySelector("[data-pop-ok]").textContent = ok;
      document.body.appendChild(pop);
      icons();
      anchor.classList.add("is-confirming");
      const place = () => {
        const r = anchor.getBoundingClientRect();
        const vw = document.documentElement.clientWidth, w = pop.offsetWidth, h = pop.offsetHeight, gap = 10;
        const below = r.top - h - gap < 100; // under the sticky top bar: open below
        const left = Math.min(Math.max(8, r.right - w), vw - w - 8); // right-aligned to the button
        pop.style.top = `${Math.round(below ? r.bottom + gap : r.top - h - gap)}px`;
        pop.style.left = `${Math.round(left)}px`;
        pop.classList.toggle("is-below", below);
        pop.style.setProperty("--arrow-x", `${Math.round(Math.min(Math.max(16, r.left + r.width / 2 - left), w - 16))}px`);
      };
      const onKey = (e) => { if (e.key === "Escape") { e.preventDefault(); finish(false); } };
      const onOutside = (e) => { if (!pop.contains(e.target) && !anchor.contains(e.target)) finish(false); };
      let done = false;
      function finish(result) {
        if (done) return;
        done = true;
        pop.remove();
        anchor.classList.remove("is-confirming");
        document.removeEventListener("keydown", onKey, true);
        document.removeEventListener("pointerdown", onOutside, true);
        window.removeEventListener("scroll", place, true);
        window.removeEventListener("resize", place);
        resolve(result);
      }
      pop.__cancel = () => finish(false);
      pop.querySelector("[data-pop-ok]").addEventListener("click", () => finish(true));
      pop.querySelector("[data-pop-no]").addEventListener("click", () => finish(false));
      place();
      document.addEventListener("keydown", onKey, true);
      document.addEventListener("pointerdown", onOutside, true);
      window.addEventListener("scroll", place, true);
      window.addEventListener("resize", place);
      pop.querySelector("[data-pop-ok]").focus();
    });
  }

  function renderForm(request) {
    const list = document.querySelector("[data-rq-questions]");
    const submit = document.querySelector("[data-rq-submit]");
    const progress = document.querySelector("[data-rq-progress]");
    const due = document.querySelector("[data-rq-due]");
    if (!list || !submit) return;
    const total = request.questions.length;
    startDueClock(request, due);
    // keep what the claimant already typed when the page re-renders (storage event)
    const typed = {};
    list.querySelectorAll("textarea[data-rq-answer]").forEach((t) => { typed[t.dataset.rqAnswer] = t.value; });
    list.innerHTML = "";
    request.questions.forEach((question, index) => {
      const card = el("article", "rq-answer-card");
      card.dataset.rqCard = question.id;
      const head = el("header", "rq-answer-head");
      const num = el("span", "rq-q-num", String(index + 1));
      const title = el("h3", "rq-q-text");
      title.textContent = question.text;
      const state = el("span", "rq-q-state", "Needs an answer");
      head.append(num, title, state);
      const label = el("label", "visually-hidden", "Your answer");
      label.setAttribute("for", `rq-ans-${question.id}`);
      const area = document.createElement("textarea");
      area.id = `rq-ans-${question.id}`;
      area.rows = 3;
      area.maxLength = MAX_ANSWER;
      area.placeholder = "Type your answer here…";
      area.dataset.rqAnswer = question.id;
      area.value = typed[question.id] ?? storage.get(DRAFT_PREFIX + question.id) ?? "";
      // Optional supporting documents for this answer (user, 2026-10-21): "Upload document" + chips with remove.
      // One file at a time, named first in the same upload dialog as the claimant chat (askDocumentName, prototype-new.js).
      const files = el("ul", "rq-files");
      files.setAttribute("aria-label", "Documents attached to this answer");
      const picker = document.createElement("input");
      picker.type = "file";
      picker.accept = ".pdf,.jpg,.jpeg,.png";
      picker.hidden = true;
      const attach = el("button", "rq-attach", '<i data-lucide="paperclip"></i><span>Upload document</span><em>Optional</em>');
      attach.type = "button";
      attach.title = "Attach a PDF, JPG or PNG (up to 10 MB) that supports this answer";
      const fileError = el("span", "rq-file-error");
      fileError.hidden = true;
      const foot = el("div", "rq-q-foot");
      const count = el("span", "rq-q-count", `0 / ${MAX_ANSWER}`);
      foot.append(attach, picker, fileError, count);
      card.append(head, label, area, files, foot);
      list.appendChild(card);
      const renderFiles = () => {
        const mine = attached[question.id] || [];
        files.hidden = !mine.length;
        files.innerHTML = mine.map((f, i) => { const n = esc(f.name); return `<li class="rq-file"><i data-lucide="file-text"></i><span class="rq-file-name" title="${n}">${n}</span><small>${readableSize(f.size)}</small><button type="button" class="rq-file-remove" data-rq-file-remove="${i}" aria-label="Remove ${n}" title="Remove"><i data-lucide="x"></i></button></li>`; }).join("");
        attach.querySelector("span").textContent = mine.length ? "Upload another document" : "Upload document";
        icons();
      };
      attach.addEventListener("click", () => picker.click());
      picker.addEventListener("change", async () => {
        const file = (picker.files || [])[0];
        picker.value = "";
        fileError.hidden = true;
        if (!file) return;
        if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) {
          fileError.hidden = false;
          fileError.textContent = `${file.name}: use a PDF, JPG or PNG up to 10 MB.`;
          return;
        }
        // name = what the claimant called the document; the dialog also blocks files over 10 MB
        const name = typeof askDocumentName === "function" ? await askDocumentName(file) : file.size > MAX_FILE_BYTES ? null : file.name;
        if (!name) return;
        (attached[question.id] = attached[question.id] || []).push({ name, fileName: file.name, size: file.size, type: file.type || "" });
        renderFiles();
      });
      files.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-rq-file-remove]");
        if (!btn) return;
        attached[question.id].splice(Number(btn.dataset.rqFileRemove), 1);
        renderFiles();
      });
      renderFiles();

      const sync = () => {
        const filled = area.value.trim().length > 0;
        count.textContent = `${area.value.length} / ${MAX_ANSWER}`;
        state.textContent = filled ? "Answered" : "Needs an answer";
        state.classList.toggle("is-done", filled);
        card.classList.toggle("is-done", filled);
      };
      area.addEventListener("input", () => {
        storage.set(DRAFT_PREFIX + question.id, area.value);
        sync();
        updateProgress();
      });
      sync();
    });

    function updateProgress() {
      const answers = Array.from(list.querySelectorAll("textarea[data-rq-answer]"));
      const done = answers.filter((a) => a.value.trim()).length;
      if (progress) progress.textContent = `${done} of ${total} answered`;
      submit.disabled = done < total;
      const hint = document.querySelector("[data-rq-submit-hint]");
      if (hint) hint.textContent = done < total ? `Answer all ${total} question${total === 1 ? "" : "s"} to submit.` : "Everything is answered. You can submit now.";
    }
    updateProgress();

    submit.onclick = () => {
      if (submit.disabled) return;
      confirmPopover(submit, { message: "Submit your answers?", note: "You can't change them after you submit.", icon: "send", ok: "Confirm" }).then((ok) => { if (ok) sendAnswers(); });
    };
    const sendAnswers = () => {
      const current = read();
      if (!current || current.status !== "sent") return;
      const stamp = new Date().toISOString();
      const answers = {};
      list.querySelectorAll("textarea[data-rq-answer]").forEach((a) => { answers[a.dataset.rqAnswer] = a.value.trim(); });
      current.questions.forEach((q) => { q.answer = answers[q.id] || ""; q.answeredAt = stamp; q.attachments = (attached[q.id] || []).map((f) => f.name); });
      current.status = "answered";
      current.answeredAt = stamp;
      write(current);
      current.questions.forEach((q) => storage.del(DRAFT_PREFIX + q.id));
      renderResponsePage();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
  }

  function renderDone(request) {
    const list = document.querySelector("[data-rq-answered]");
    const when = document.querySelector("[data-rq-answered-at]");
    if (when) when.textContent = request.answeredAt ? fmt(request.answeredAt) : "";
    if (!list) return;
    list.innerHTML = "";
    request.questions.forEach((q, i) => {
      const item = el("article", "rq-answer-card is-done is-readonly");
      const head = el("header", "rq-answer-head");
      const num = el("span", "rq-q-num", String(i + 1));
      const title = el("h3", "rq-q-text");
      title.textContent = q.text;
      head.append(num, title, el("span", "rq-q-state is-done", "Sent"));
      const answer = el("p", "rq-answer-text");
      answer.textContent = q.answer || "";
      item.append(head, answer);
      if (q.attachments?.length) {
        const docs = el("ul", "rq-files is-readonly");
        docs.innerHTML = q.attachments.map((name) => `<li class="rq-file"><i data-lucide="paperclip"></i><span class="rq-file-name" title="${name}">${name}</span></li>`).join("");
        item.appendChild(docs);
      }
      list.appendChild(item);
    });
  }

  // "Certified conversation": Collapse / Expand
  function initConversationToggle() {
    const btn = document.querySelector("[data-rq-collapse]");
    const body = document.querySelector("[data-rq-convo]");
    if (!btn || !body) return;
    btn.addEventListener("click", () => {
      const collapse = btn.getAttribute("aria-expanded") === "true";
      body.hidden = collapse;
      btn.setAttribute("aria-expanded", String(!collapse));
      btn.setAttribute("aria-label", `${collapse ? "Expand" : "Collapse"} claim conversation`);
      btn.innerHTML = `<span>${collapse ? "Expand" : "Collapse"}</span><i data-lucide="${collapse ? "chevron-down" : "chevron-up"}"></i>`;
      body.closest(".rq-section")?.classList.toggle("is-collapsed", collapse);
      icons();
    });
  }

  function init() {
    if (page === "claims.html") initClaimsPage();
    if (page === RESPONSE_PAGE) { renderResponsePage(); initConversationToggle(); }
    icons();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  // The adjudicator page (another tab) changes the request: keep this page in step
  window.addEventListener("storage", (event) => {
    if (event.key !== KEY) return;
    if (page === "claims.html") initClaimsPage();
    if (page === RESPONSE_PAGE) renderResponsePage();
  });
})();
