function go(path) {
  window.location.href = path;
}

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

function openModal(element) {
  if (!element) return;
  element.classList.add("open");
  element.querySelector("[data-close-modal], button, a")?.focus();
}

function closeModal(element) {
  if (!element) return;
  element.classList.remove("open");
}

function escapeHtml(value) {
  return value.replace(
    /[&<>"]/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
      })[character],
  );
}

function readableSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function updateUploadCount() {
  const count = document.querySelectorAll("[data-file-list] .file-row").length;
  document.querySelectorAll("[data-upload-count]").forEach((element) => {
    if (element.hasAttribute("data-count-short"))
      element.textContent = `${count} ${count === 1 ? "file" : "files"}`;
    else if (element.hasAttribute("data-count-label"))
      element.textContent = `${count} uploaded ${count === 1 ? "file" : "files"}`;
    else element.textContent = String(count);
  });
  document
    .querySelectorAll("[data-submitted-document-count]")
    .forEach((element) => {
      element.textContent = String(count);
    });
}

function bindDocumentActions(scope = document) {
  const documentModal = document.querySelector("[data-document-modal]");
  scope.querySelectorAll("[data-view-document]").forEach((button) => {
    if (button.dataset.bound) return;
    button.dataset.bound = "true";
    button.addEventListener("click", () => {
      const title = document.querySelector("[data-document-title]");
      if (title) title.textContent = button.dataset.filename || "Document";
      openModal(documentModal);
    });
  });

  scope.querySelectorAll("[data-remove-document]").forEach((button) => {
    if (button.dataset.bound) return;
    button.dataset.bound = "true";
    button.addEventListener("click", async () => {
      const row = button.closest(".file-row");
      if (!(await confirmDocumentDelete(button, row))) return;
      row?.classList.add("is-removing");
      window.setTimeout(() => {
        row?.remove();
        updateUploadCount();
      }, 140);
    });
  });
}

// Delete confirmation for an uploaded document (user, 2026-10-21): the same popover card as the DecisionInsights
// confirmations (.ci-popover, danger tone: "This can't be undone", Cancel / Delete), anchored to the trash button.
function confirmDocumentDelete(anchor, row) {
  const name = row?.querySelector("strong")?.textContent.trim() || "this document";
  return confirmAt(anchor, { message: `Delete ${name}?`, eyebrow: "This can't be undone", icon: "trash-2", ok: "Delete", danger: true });
}

// Claimant-side confirmation popover (same card as the DecisionInsights confirmations), anchored to the clicked button.
function confirmAt(anchor, { message, note = "", eyebrow = "Please confirm", icon = "circle-help", ok = "Confirm", danger = false }) {
  return new Promise((resolve) => {
    document.querySelector("[data-doc-confirm]")?.__cancel?.();
    const pop = document.createElement("div");
    pop.className = `ci-popover${danger ? " is-danger" : ""}`;
    pop.dataset.docConfirm = "";
    pop.setAttribute("role", "alertdialog");
    pop.setAttribute("aria-label", message);
    pop.innerHTML = '<span class="ci-pop-arrow" aria-hidden="true"></span>' +
      `<div class="ci-pop-body"><span class="ci-pop-icon"><i data-lucide="${icon}"></i></span><div class="ci-pop-copy"><span class="ci-pop-eyebrow"></span><p class="ci-pop-msg"></p>${note ? '<span class="rq-confirm-note"></span>' : ""}</div></div>` +
      '<div class="ci-pop-actions"><button type="button" class="ci-pop-btn cancel" data-pop-no>Cancel</button><button type="button" class="ci-pop-btn ok" data-pop-ok></button></div>';
    pop.querySelector(".ci-pop-eyebrow").textContent = eyebrow;
    pop.querySelector(".ci-pop-msg").textContent = message;
    if (note) pop.querySelector(".rq-confirm-note").textContent = note;
    pop.querySelector("[data-pop-ok]").textContent = ok;
    document.body.appendChild(pop);
    refreshIcons();
    anchor.classList.add("is-confirming");
    const place = () => {
      if (!anchor.isConnected || anchor.offsetParent === null) { finish(false); return; }
      const r = anchor.getBoundingClientRect();
      const vw = document.documentElement.clientWidth, w = pop.offsetWidth, h = pop.offsetHeight, gap = 10;
      const below = r.top - h - gap < 70;
      const left = Math.min(Math.max(8, r.right - w + 8), vw - w - 8); // right-aligned to the trash button
      pop.style.top = `${Math.round(below ? r.bottom + gap : r.top - h - gap)}px`;
      pop.style.left = `${Math.round(left)}px`;
      pop.classList.toggle("is-below", below);
      pop.style.setProperty("--arrow-x", `${Math.round(Math.min(Math.max(16, r.left + r.width / 2 - left), w - 16))}px`);
    };
    const onKey = (event) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); finish(false); } };
    const onOutside = (event) => { if (!pop.contains(event.target)) finish(false); };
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
    pop.querySelector("[data-pop-ok]").addEventListener("click", (event) => { event.stopPropagation(); finish(true); });
    pop.querySelector("[data-pop-no]").addEventListener("click", (event) => { event.stopPropagation(); finish(false); });
    document.addEventListener("keydown", onKey, true);
    window.setTimeout(() => document.addEventListener("pointerdown", onOutside, true));
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    place();
    pop.querySelector(danger ? "[data-pop-no]" : "[data-pop-ok]").focus({ preventScroll: true });
  });
}

// docName = the name the claimant gave the document (the title; the file name moves to the second line).
// One generic document icon for every file type (user, 2026-10-21: future types can't all have their own badge).
const FILE_ICON = '<span class="file-icon is-generic" aria-hidden="true"><i data-lucide="file-text"></i></span>';
function createFileRow(file, docName = "") {
  const safeFile = escapeHtml(file.name);
  const safeName = docName ? escapeHtml(docName) : safeFile;
  const row = document.createElement("div");
  row.className = "file-row";
  row.dataset.uploadedAt = String(Date.now());
  const meta = `Uploaded just now · ${readableSize(file.size)}`; // name on top, time + size below (user, 2026-10-21)
  row.innerHTML = `${FILE_ICON}<div><strong>${safeName}</strong><span>${meta}</span></div><div class="file-actions"><button type="button" data-view-document data-filename="${safeName}" aria-label="View ${safeName}" title="View document"><i data-lucide="eye"></i></button><button type="button" data-remove-document aria-label="Remove ${safeName}" title="Remove document"><i data-lucide="trash-2"></i></button></div>`;
  return row;
}

// Upload dialog (user, 2026-10-21): ONE document at a time, named before it is uploaded. Shared by the claimant chat
// (drop zone / Add Evidence) and the additional questions page (per-answer "Upload document"); the markup is created
// on first use. Shows the chosen file, then a required "Document name" field with a hint and a counter; files over
// 10 MB can't be uploaded. Resolves with the name, or null when cancelled (Cancel, the X or Esc).
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_DOC_NAME_LENGTH = 60;
function ensureNameDocsModal() {
  let modal = document.querySelector("[data-name-docs-modal]");
  if (modal) return modal;
  modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.setAttribute("data-name-docs-modal", "");
  modal.setAttribute("data-close-button-only", "");
  modal.innerHTML =
    '<section class="modal name-docs-modal ct-modal" role="dialog" aria-modal="true" aria-labelledby="name-docs-title">' +
    '<header class="ct-modal-head"><span class="rail-widget-icon ct-icon" aria-hidden="true"><i data-lucide="file-up"></i></span>' +
    '<div class="ct-title"><h2 id="name-docs-title">Upload document</h2><p>Give this file a name so it is easy to find when your claim is reviewed.</p></div>' +
    '<button class="close-button" type="button" data-name-docs-cancel aria-label="Cancel upload"><i data-lucide="x"></i></button></header>' +
    '<div class="ct-modal-body name-docs-body" data-name-docs-list></div>' +
    '<footer class="ct-modal-foot name-docs-foot"><div class="name-docs-actions">' +
    '<button class="button secondary small" type="button" data-name-docs-cancel>Cancel</button>' +
    '<button class="button small" type="button" data-name-docs-upload disabled><i data-lucide="upload"></i><span>Upload document</span></button>' +
    "</div></footer></section>";
  document.body.appendChild(modal);
  return modal;
}
// Checkpoint restore confirm for the chat's Change Conversation mode: index = the claimant message's position among the
// chat messages. beforeRestore runs after Confirm.
async function confirmChatRestore(anchor, index, beforeRestore) {
  const messages = Array.from(document.querySelectorAll("[data-transcript] .message"));
  const target = messages[index];
  if (!target) return false;
  const stamps = messages.slice(index).map((m) => Number(m.dataset.ts)).filter(Boolean);
  const cutoff = Number(target.dataset.ts) || (stamps.length ? Math.min(...stamps) : Infinity);
  const ok = await confirmAt(anchor, {
    message: "Modify the conversation from here?",
    note: "This answer and the rest of the conversation after it will be removed, along with any documents uploaded after it. You can then type a new answer.",
    eyebrow: "This can't be undone",
    icon: "pencil-line",
    ok: "Confirm",
    danger: true,
  });
  if (!ok) return false;
  beforeRestore?.();
  document.dispatchEvent(new CustomEvent("chat:restore", { detail: { index, cutoff } }));
  return true;
}

// Claimant chat status pill (top right, the "Saved" pill; user, 2026-10-23): it now also tells the claimant what is going
// on — Modify Conversation, conversation restored, saving, document uploaded, claim submitted. tone = saved | saving |
// modify | restored | info. `until` = "action": hidden again on the next key press or click; a number = hidden after n ms
// (or `then` = the next status to show). Hidden when the page opens and between statuses (user, 2026-10-23: no "Saved"
// pill on open); claimantStatus() with no text hides it.
let claimantStatusTimer = null;
let claimantStatusUndo = null;
function claimantStatus(text = "", { tone = "saved", icon = "cloud-check", tip = "", until = 0, then = null } = {}) {
  const pill = document.querySelector("[data-autosave-trigger]");
  if (!pill) return;
  window.clearTimeout(claimantStatusTimer);
  claimantStatusUndo?.();
  claimantStatusUndo = null;
  pill.hidden = !text;
  if (!text) return;
  ["is-saving", "is-modify", "is-restored", "is-info"].forEach((c) => pill.classList.remove(c));
  if (tone !== "saved") pill.classList.add(`is-${tone}`);
  const old = pill.querySelector("[data-autosave-icon]");
  if (old) {
    const fresh = document.createElement("i");
    fresh.setAttribute("data-lucide", icon);
    fresh.setAttribute("data-autosave-icon", "");
    old.replaceWith(fresh);
  }
  const label = pill.querySelector("[data-autosave-text]");
  if (label) label.textContent = text;
  pill.title = tip || text;
  pill.setAttribute("aria-label", tip || text);
  refreshIcons();
  if (until === "action") {
    const back = () => claimantStatus();
    window.setTimeout(() => {
      ["keydown", "pointerdown"].forEach((type) => document.addEventListener(type, back, { capture: true, once: true }));
      claimantStatusUndo = () => ["keydown", "pointerdown"].forEach((type) => document.removeEventListener(type, back, { capture: true }));
    }, 400);
  } else if (until) claimantStatusTimer = window.setTimeout(() => (then ? claimantStatus(...then) : claimantStatus()), until);
}

// Avatar tooltips on the claimant chat (user, 2026-10-21): hovering CI / JL shows the full name. Set on hover, so it also
// covers messages added later, conversations restored from storage and the Claim Transcript dialog.
document.addEventListener("mouseover", (event) => {
  const avatar = event.target.closest?.(".chat-transcript .message-avatar, .ct-dialog .message-avatar");
  if (!avatar || avatar.title) return;
  avatar.title = avatar.classList.contains("ci-avatar") ? "ClaimInsights Assistant" : avatar.getAttribute("aria-label") || "Jordan Lee";
});

function askDocumentName(file, { droppedCount = 1 } = {}) {
  const modal = ensureNameDocsModal();
  const body = modal.querySelector("[data-name-docs-list]");
  const upload = modal.querySelector("[data-name-docs-upload]");
  const cancels = Array.from(modal.querySelectorAll("[data-name-docs-cancel]"));
  modal.__cancel?.(); // a previous request still open counts as cancelled
  return new Promise((resolve) => {
    const tooBig = file.size > MAX_UPLOAD_BYTES;
    const extension = file.name.includes(".") ? file.name.split(".").pop().toUpperCase() : "File";
    body.innerHTML =
      `<div class="nd-file${tooBig ? " is-invalid" : ""}">${FILE_ICON}<div class="nd-file-copy"><small>Selected file</small><strong></strong><span>${escapeHtml(extension)} · ${readableSize(file.size)}</span></div></div>` +
      (tooBig ? '<p class="nd-note is-error"><i data-lucide="triangle-alert"></i>This file is over 10 MB. Choose a smaller file to continue.</p>' : "") +
      (droppedCount > 1 ? `<p class="nd-note"><i data-lucide="info"></i>You can upload one document at a time. We\u2019ve selected the first of the ${droppedCount} files.</p>` : "") +
      (tooBig ? "" : `<label class="nd-field"><span class="nd-label">Document name <em>Required</em></span><input type="text" maxlength="${MAX_DOC_NAME_LENGTH}" autocomplete="off" placeholder="Enter a name for this document" data-nd-name /><span class="nd-help"><span>For example: Discharge Summary</span><span data-nd-counter>0/${MAX_DOC_NAME_LENGTH}</span></span></label>`);
    const fileName = body.querySelector(".nd-file strong");
    fileName.textContent = file.name;
    fileName.title = file.name;
    const input = body.querySelector("[data-nd-name]");
    const sync = () => {
      const counter = body.querySelector("[data-nd-counter]");
      if (counter && input) counter.textContent = `${input.value.length}/${MAX_DOC_NAME_LENGTH}`;
      const ok = Boolean(!tooBig && input && input.value.trim());
      upload.disabled = !ok;
      upload.title = ok ? "" : tooBig ? "Choose a file under 10 MB" : "Enter a document name first";
    };
    let done = false;
    const onUpload = () => { if (!upload.disabled) finish(input.value.trim()); };
    const onCancel = () => finish(null);
    const onKey = (event) => {
      if (event.key === "Escape") { event.preventDefault(); finish(null); }
      else if (event.key === "Enter" && event.target === input) { event.preventDefault(); onUpload(); }
    };
    // anything else that closes the backdrop (e.g. the page's own Esc handler) also counts as cancel
    const observer = new MutationObserver(() => { if (!modal.classList.contains("open")) finish(null); });
    function finish(name) {
      if (done) return;
      done = true;
      observer.disconnect();
      body.removeEventListener("input", sync);
      document.removeEventListener("keydown", onKey, true);
      upload.removeEventListener("click", onUpload);
      cancels.forEach((button) => button.removeEventListener("click", onCancel));
      modal.__cancel = null;
      body.replaceChildren();
      closeModal(modal);
      resolve(name);
    }
    modal.__cancel = () => finish(null);
    body.addEventListener("input", sync);
    document.addEventListener("keydown", onKey, true);
    upload.addEventListener("click", onUpload);
    cancels.forEach((button) => button.addEventListener("click", onCancel));
    refreshIcons();
    sync();
    openModal(modal);
    observer.observe(modal, { attributes: true, attributeFilter: ["class"] });
    window.setTimeout(() => input?.focus(), 60);
  });
}

function downloadTranscriptPdf() {
  const transcriptLines = [
    "CLAIM TRANSCRIPT - Jordan Lee",
    "Period 08/16/2026-08/22/2026",
    "",
    "Claim Assistant - 10:42 AM",
    "What prevented you from filing on time?",
    "",
    "Jordan Lee - 10:43 AM",
    "I was unexpectedly ill and could not access the claim system.",
    "",
    "Claim Assistant - 10:48 AM",
    "Fact-finding is complete. Your answers are ready to review.",
  ];
  const pdfEscape = (text) => text.replace(/([\\()])/g, "\\$1");
  const commands = ["BT", "/F1 11 Tf", "72 748 Td", "14 TL"];
  transcriptLines.forEach((line, index) => {
    if (index) commands.push("T*");
    commands.push(`(${pdfEscape(line)}) Tj`);
  });
  commands.push("ET");
  const stream = commands.join("\n");
  const objects = [
    "1 0 obj\n<</Type /Catalog /Pages 2 0 R>>\nendobj\n",
    "2 0 obj\n<</Type /Pages /Kids [3 0 R] /Count 1>>\nendobj\n",
    "3 0 obj\n<</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources <</Font <</F1 4 0 R>>>> /Contents 5 0 R>>\nendobj\n",
    "4 0 obj\n<</Type /Font /Subtype /Type1 /BaseFont /Helvetica>>\nendobj\n",
    `5 0 obj\n<</Length ${stream.length}>>\nstream\n${stream}\nendstream\nendobj\n`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object) => {
    offsets.push(pdf.length);
    pdf += object;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<</Size ${objects.length + 1} /Root 1 0 R>>\nstartxref\n${xrefOffset}\n%%EOF`;
  const url = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "Claim-Transcript-08-16-2026_08-22-2026.pdf";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.addEventListener("DOMContentLoaded", () => {
  refreshIcons();

  // Default: Facts tab in eligibility recommendation on open/refresh (conversation still preloaded)
  try {
    // Ensure claimant conversation (if present) is loaded first time
    const initTranscript = document.querySelector("[data-transcript]");
    if (initTranscript) {
      const CONV_KEY = "ci_claimant_conversation_html";
      const saved = (() => { try { return localStorage.getItem(CONV_KEY); } catch (e) { return null; } })();
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === "string" && parsed.trim()) {
            initTranscript.innerHTML = parsed;
            // the "Conversation restored" notice is only for the moment of the restore, not after a refresh
            // claimant-chat-v3's inline Review & Certify is not kept across a reload either
            initTranscript.querySelectorAll(".chat-restore-notice, .chat-change-notice, .chat-restore-btn, [data-review-inline]").forEach((node) => node.remove());
            initTranscript.classList.remove("is-changing");
            // messages saved before the name/time line existed: put the name in a .message-meta line too
            initTranscript.querySelectorAll(".message > div > strong").forEach((name) => {
              const meta = document.createElement("div");
              meta.className = "message-meta";
              name.replaceWith(meta);
              meta.appendChild(name);
            });
            // claimant avatar: initials (JL) instead of the person icon
            initTranscript.querySelectorAll(".message.user .message-avatar:not(.user-initials)").forEach((avatar) => {
              avatar.className = "message-avatar user-initials";
              avatar.setAttribute("aria-label", "Jordan Lee");
              avatar.textContent = "JL";
            });
            refreshIcons();
          }
        } catch (e) {}
      } else { try { localStorage.setItem(CONV_KEY, JSON.stringify(initTranscript.innerHTML)); } catch (e) {} }
      requestAnimationFrame(() => { initTranscript.scrollTop = initTranscript.scrollHeight; });
      const persistConv = () => { try { localStorage.setItem(CONV_KEY, JSON.stringify(initTranscript.innerHTML)); } catch (e) {} };
      const convObserver = new MutationObserver(persistConv);
      convObserver.observe(initTranscript, { childList: true, subtree: true, characterData: true });
    }
    // Eligibility Recommendation: default to Facts tab on open/refresh
    const DEFAULT_ISSUE_TAB = "facts";
    const eligibilitySection = document.querySelector(".eligibility-section");
    const eligibilityCards = eligibilitySection ? Array.from(eligibilitySection.querySelectorAll("[data-issue-card]")) : Array.from(document.querySelectorAll(".eligibility-section [data-issue-card]"));
    const targetCards = eligibilityCards.length ? eligibilityCards : Array.from(document.querySelectorAll("[data-issue-card]")).slice(0,3);
    targetCards.forEach((card) => {
      const tabs = card.querySelector("[data-issue-tabs]");
      if (!tabs) return;
      tabs.querySelectorAll("[data-issue-tab]").forEach((b) => {
        const isDefault = b.dataset.issueTab === DEFAULT_ISSUE_TAB;
        b.classList.toggle("active", isDefault);
        b.setAttribute("aria-selected", String(isDefault));
      });
      card.querySelectorAll("[data-issue-panel]").forEach((panel) => {
        const isDefault = panel.dataset.issuePanel === DEFAULT_ISSUE_TAB;
        panel.classList.toggle("active", isDefault);
        panel.hidden = !isDefault;
      });
    });
    // also preload any empty conversation panels
    document.querySelectorAll('[data-issue-panel="conversation"]').forEach((panel) => {
      if (!panel.innerHTML.trim()) {
        panel.innerHTML = '<div class="transcript-body claim-transcript-inline issue-conversation"><div class="transcript-line"><span class="message-avatar ci-avatar">CI</span><div><strong>ClaimInsights Assistant</strong><span>08/09/2026 10:14 AM</span><p>Conversation content loaded.</p></div></div></div>';
      }
    });
    refreshIcons();
  } catch (e) {}

  const queueRows = Array.from(document.querySelectorAll("[data-claim-row]"));
  const queueFilters = Array.from(document.querySelectorAll("[data-queue-filter]"));
  const queueSummary = document.querySelector("[data-queue-summary]");
  const queueEmpty = document.querySelector("[data-queue-empty]");
  const pinnedCount = document.querySelector("[data-pinned-count]");
  const claimDrawer = document.querySelector("[data-claim-drawer]");
  const claimDrawerBackdrop = document.querySelector("[data-claim-drawer-backdrop]");
  const queuePagination = document.querySelector("[data-queue-pagination]");
  const claimSearchInputs = Array.from(document.querySelectorAll("[data-claim-search]"));
  const advancedPriority = document.querySelector("[data-advanced-priority]");
  const dueStart = document.querySelector("[data-due-start]");
  const dueEnd = document.querySelector("[data-due-end]");
  const filedStart = document.querySelector("[data-filed-start]");
  const filedEnd = document.querySelector("[data-filed-end]");
  const filedRangeDays = document.querySelector("[data-filed-range-days]");
  let activeQueueFilter = "all";
  let currentQueuePage = 1;
  const queuePageSize = 5;
  const statusLabels = { "in-progress": "In Progress", new: "New", completed: "Completed" };

  const updateClaimDetails = (row) => {
    if (!row) return;
    queueRows.forEach((item) => item.classList.toggle("is-selected", item === row));
    const setText = (selector, value) => {
      const target = document.querySelector(selector);
      if (target) target.textContent = value;
    };
    setText("[data-detail-name]", row.dataset.name);
    setText("[data-detail-id]", row.dataset.id);
    setText("[data-detail-priority]", `${row.dataset.priority[0].toUpperCase()}${row.dataset.priority.slice(1)}`);
    setText("[data-detail-status]", statusLabels[row.dataset.status]);
    setText("[data-detail-issue]", row.dataset.issue);
    setText("[data-detail-week]", row.dataset.week);
    setText("[data-detail-amount]", row.dataset.amount);
    setText("[data-detail-employer]", row.dataset.employer);
    setText("[data-detail-filed]", row.dataset.filed);
    setText("[data-detail-due]", row.dataset.due);
    setText("[data-detail-confidence]", `${row.dataset.confidence}%`);
    setText("[data-detail-documents]", row.dataset.documents);
    setText("[data-detail-note]", row.dataset.note);
    const priority = document.querySelector("[data-detail-priority]");
    if (priority) priority.className = `sidebar-priority ${row.dataset.priority}`;
    const status = document.querySelector("[data-detail-status]");
    if (status) status.className = `pill ${row.dataset.status === "completed" ? "success" : row.dataset.status === "new" ? "neutral" : "progress"}`;
    const confidenceBar = document.querySelector("[data-detail-confidence-bar]");
    if (confidenceBar) confidenceBar.style.width = `${row.dataset.confidence}%`;
    claimDrawer?.classList.add("open");
    claimDrawerBackdrop?.classList.add("open");
  };

  const closeClaimDrawer = () => {
    claimDrawer?.classList.remove("open");
    claimDrawerBackdrop?.classList.remove("open");
  };
  document.querySelector("[data-close-claim-drawer]")?.addEventListener("click", closeClaimDrawer);
  claimDrawerBackdrop?.addEventListener("click", closeClaimDrawer);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && claimDrawer?.classList.contains("open")) closeClaimDrawer();
  });

  const applyQueueFilter = () => {
    const searchValues = Object.fromEntries(claimSearchInputs.map((input) => [input.dataset.claimSearch, input.value.trim().toLowerCase()]));
    const matchingRows = queueRows.filter((row) => {
      const matchesTab = activeQueueFilter === "all" ||
        (activeQueueFilter === "pinned" && row.dataset.pinned === "true") ||
        activeQueueFilter === `status-${row.dataset.status}`;
      const generalFields = `${row.dataset.id} ${row.dataset.name} ${row.dataset.priority} ${statusLabels[row.dataset.status]} ${row.dataset.issue} ${row.dataset.employer} ${row.dataset.week} ${row.dataset.filed} ${row.dataset.due} ${row.dataset.confidence}`.toLowerCase();
      return matchesTab &&
        (!searchValues.id || row.dataset.id.toLowerCase().includes(searchValues.id)) &&
        (!searchValues.name || row.dataset.name.toLowerCase().includes(searchValues.name)) &&
        (!searchValues.general || generalFields.includes(searchValues.general)) &&
        (!advancedPriority?.value || row.dataset.priority === advancedPriority.value) &&
        (!dueStart?.value || row.dataset.dueDate >= dueStart.value) &&
        (!dueEnd?.value || row.dataset.dueDate <= dueEnd.value) &&
        (!filedStart?.value || row.dataset.filedDate >= filedStart.value) &&
        (!filedEnd?.value || row.dataset.filedDate <= filedEnd.value);
    });
    const pageCount = Math.max(1, Math.ceil(matchingRows.length / queuePageSize));
    currentQueuePage = Math.min(currentQueuePage, pageCount);
    const start = (currentQueuePage - 1) * queuePageSize;
    const pageRows = matchingRows.slice(start, start + queuePageSize);
    queueRows.forEach((row) => { row.hidden = !pageRows.includes(row); });
    if (queueSummary) queueSummary.textContent = matchingRows.length ? `Showing ${start + 1}–${Math.min(start + queuePageSize, matchingRows.length)} of ${matchingRows.length} claims` : "No claims to show";
    if (queueEmpty) queueEmpty.hidden = matchingRows.length !== 0;
    const selected = queueRows.find((row) => row.classList.contains("is-selected"));
    if (selected && selected.hidden) {
      selected.classList.remove("is-selected");
      closeClaimDrawer();
    }
    if (queuePagination) {
      queuePagination.innerHTML = `<button type="button" data-page="prev" aria-label="Previous page" ${currentQueuePage === 1 ? "disabled" : ""}><i data-lucide="chevron-left"></i></button>${Array.from({ length: pageCount }, (_, index) => `<button type="button" data-page="${index + 1}" class="${currentQueuePage === index + 1 ? "active" : ""}" aria-label="Page ${index + 1}" aria-current="${currentQueuePage === index + 1 ? "page" : "false"}">${index + 1}</button>`).join("")}<button type="button" data-page="next" aria-label="Next page" ${currentQueuePage === pageCount ? "disabled" : ""}><i data-lucide="chevron-right"></i></button>`;
      refreshIcons();
    }
  };

  queueFilters.forEach((button) => button.addEventListener("click", () => {
    activeQueueFilter = button.dataset.queueFilter;
    currentQueuePage = 1;
    queueFilters.forEach((item) => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-selected", String(active));
    });
    applyQueueFilter();
  }));

  claimSearchInputs.forEach((input) => input.addEventListener("input", () => {
    currentQueuePage = 1;
    applyQueueFilter();
  }));
  document.querySelectorAll("[data-clear-search]").forEach((button) => button.addEventListener("click", () => {
    const input = button.closest(".search-input")?.querySelector("input");
    if (!input) return;
    input.value = "";
    currentQueuePage = 1;
    applyQueueFilter();
    input.focus();
  }));
  const advancedFilterPanel = document.querySelector("[data-advanced-filter-panel]");
  const advancedFilterToggle = document.querySelector("[data-advanced-filter-toggle]");
  const dateFilterInputs = Array.from(document.querySelectorAll(".date-filter-input input"));
  const toLocalDateValue = (date) => {
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 10);
  };
  const defaultFiledDateRange = () => {
    const rangeEnd = new Date();
    rangeEnd.setHours(0, 0, 0, 0);
    const rangeStart = new Date(rangeEnd);
    rangeStart.setDate(rangeStart.getDate() - 30);
    return { start: toLocalDateValue(rangeStart), end: toLocalDateValue(rangeEnd) };
  };
  const updateFiledRangeDays = () => {
    if (!filedRangeDays) return;
    if (!filedStart?.value || !filedEnd?.value) {
      filedRangeDays.textContent = "Claims from last 0 days";
      return;
    }
    const startTime = Date.parse(`${filedStart.value}T00:00:00Z`);
    const endTime = Date.parse(`${filedEnd.value}T00:00:00Z`);
    const days = Math.max(0, Math.round((endTime - startTime) / 86400000));
    filedRangeDays.textContent = `Claims from last ${days} days`;
  };
  const resetFiledDateRange = () => {
    const range = defaultFiledDateRange();
    if (filedStart) filedStart.value = range.start;
    if (filedEnd) filedEnd.value = range.end;
    updateFiledRangeDays();
  };
  const syncDateFilterPlaceholder = (input) => {
    input.closest(".date-filter-input")?.classList.toggle("has-value", Boolean(input.value));
  };
  resetFiledDateRange();
  dateFilterInputs.forEach((input) => {
    syncDateFilterPlaceholder(input);
    input.addEventListener("input", () => {
      syncDateFilterPlaceholder(input);
      if (input === filedStart || input === filedEnd) updateFiledRangeDays();
    });
    input.addEventListener("change", () => {
      syncDateFilterPlaceholder(input);
      if (input === filedStart || input === filedEnd) updateFiledRangeDays();
    });
  });
  advancedFilterToggle?.addEventListener("click", () => {
    const open = advancedFilterPanel.hidden;
    advancedFilterPanel.hidden = !open;
    advancedFilterToggle.setAttribute("aria-expanded", String(open));
  });
  document.querySelector("[data-clear-claim-filters]")?.addEventListener("click", () => {
    claimSearchInputs.forEach((input) => { input.value = ""; });
    if (advancedPriority) advancedPriority.value = "";
    [dueStart, dueEnd].forEach((input) => {
      if (!input) return;
      input.value = "";
      syncDateFilterPlaceholder(input);
    });
    resetFiledDateRange();
    [filedStart, filedEnd].forEach((input) => { if (input) syncDateFilterPlaceholder(input); });
    currentQueuePage = 1;
    applyQueueFilter();
  });
  document.querySelector("[data-apply-claim-filters]")?.addEventListener("click", () => {
    currentQueuePage = 1;
    applyQueueFilter();
  });

  queuePagination?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-page]");
    if (!button || button.disabled) return;
    if (button.dataset.page === "prev") currentQueuePage -= 1;
    else if (button.dataset.page === "next") currentQueuePage += 1;
    else currentQueuePage = Number(button.dataset.page);
    applyQueueFilter();
  });

  queueRows.forEach((row) => {
    row.addEventListener("click", (event) => {
      if (event.target.closest("a, button")) return;
      updateClaimDetails(row);
    });
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        updateClaimDetails(row);
      }
    });
    row.querySelector("[data-pin-claim]")?.addEventListener("click", (event) => {
      event.stopPropagation();
      const button = event.currentTarget;
      const pinned = row.dataset.pinned !== "true";
      row.dataset.pinned = String(pinned);
      button.setAttribute("aria-pressed", String(pinned));
      button.setAttribute("aria-label", `${pinned ? "Unpin" : "Pin"} ${row.dataset.name} claim`);
      if (pinnedCount) pinnedCount.textContent = String(queueRows.filter((item) => item.dataset.pinned === "true").length);
      if (activeQueueFilter === "pinned") applyQueueFilter();
    });
  });

  const sortButtons = Array.from(document.querySelectorAll("[data-sort-key]"));
  let activeSort = { key: "", direction: "ascending" };
  const sortValue = (row, key) => {
    if (key === "confidence") return Number(row.dataset.confidence);
    if (key === "priority") return { high: 3, medium: 2, low: 1 }[row.dataset.priority];
    if (key === "status") return { new: 1, "in-progress": 2, completed: 3 }[row.dataset.status];
    if (key === "due") {
      const due = row.dataset.due.toLowerCase();
      if (due.startsWith("today")) return "0000";
      if (due.startsWith("tomorrow")) return "0001";
      return due.replace("completed ", "");
    }
    return row.dataset[key].toLowerCase();
  };
  sortButtons.forEach((button) => button.addEventListener("click", () => {
    const key = button.dataset.sortKey;
    activeSort.direction = activeSort.key === key && activeSort.direction === "ascending" ? "descending" : "ascending";
    activeSort.key = key;
    const direction = activeSort.direction === "ascending" ? 1 : -1;
    queueRows.sort((a, b) => {
      const first = sortValue(a, key);
      const second = sortValue(b, key);
      return (typeof first === "number" ? first - second : first.localeCompare(second)) * direction;
    }).forEach((row) => queueEmpty?.before(row));
    sortButtons.forEach((item) => {
      const sorted = item === button;
      item.classList.toggle("is-sorted", sorted);
      item.closest("[role='columnheader']")?.setAttribute("aria-sort", sorted ? activeSort.direction : "none");
      item.innerHTML = `${item.textContent.trim()} <i data-lucide="${sorted ? (activeSort.direction === "ascending" ? "arrow-up" : "arrow-down") : "chevrons-up-down"}"></i>`;
    });
    currentQueuePage = 1;
    applyQueueFilter();
    refreshIcons();
  }));
  applyQueueFilter();

  const autosaveStatus = document.querySelector("[data-autosave-trigger]");
  const autosaveText = autosaveStatus?.querySelector("[data-autosave-text]");
  let autosaveTimer = null;
  autosaveStatus?.addEventListener("click", () => {
    if (autosaveTimer) return;
    autosaveStatus.classList.add("is-saving");
    autosaveStatus.setAttribute("aria-busy", "true");
    autosaveStatus.setAttribute("aria-label", "Saving changes");
    if (autosaveText) autosaveText.textContent = "Saving…";
    autosaveTimer = window.setTimeout(() => {
      autosaveStatus.classList.remove("is-saving");
      autosaveStatus.removeAttribute("aria-busy");
      autosaveStatus.setAttribute("aria-label", "Automatically saved just now");
      if (autosaveText) autosaveText.textContent = "Saved";
      autosaveTimer = null;
    }, 3000);
  });

  const shell = document.querySelector("[data-app-shell]");
  const sidebarToggle = document.querySelector("[data-sidebar-toggle]");
  if (shell && sidebarToggle) {
    const sidebarStorageKey =
      shell.dataset.sidebarStorageKey || "claimJourneyCollapsed";
    const sidebarLabel = shell.dataset.sidebarLabel || "claim journey";
    let collapsed = false;
    try {
      collapsed = localStorage.getItem(sidebarStorageKey) === "true";
    } catch (error) {
      collapsed = false;
    }
    const renderSidebar = () => {
      shell.classList.toggle("sidebar-collapsed", collapsed);
      sidebarToggle.setAttribute("aria-expanded", String(!collapsed));
      sidebarToggle.setAttribute(
        "aria-label",
        `${collapsed ? "Expand" : "Collapse"} ${sidebarLabel}`,
      );
      sidebarToggle.innerHTML = `<i data-lucide="${collapsed ? "panel-left-open" : "panel-left-close"}"></i>`;
      refreshIcons();
    };
    renderSidebar();
    sidebarToggle.addEventListener("click", () => {
      collapsed = !collapsed;
      try {
        localStorage.setItem(sidebarStorageKey, String(collapsed));
      } catch (error) {
        /* local preview may block storage */
      }
      renderSidebar();
    });
  }

  const passwordToggle = document.querySelector("[data-toggle-password]");
  passwordToggle?.addEventListener("click", () => {
    const input = document.querySelector("#password");
    const reveal = input.type === "password";
    input.type = reveal ? "text" : "password";
    passwordToggle.setAttribute(
      "aria-label",
      reveal ? "Hide password" : "Show password",
    );
    passwordToggle.innerHTML = `<i data-lucide="${reveal ? "eye-off" : "eye"}"></i>`;
    refreshIcons();
  });

  const loginForm = document.querySelector("[data-login-form]");
  document.querySelectorAll("[data-demo-account]").forEach((button) => {
    button.addEventListener("click", () => {
      const email = loginForm?.querySelector("#email");
      const password = loginForm?.querySelector("#password");
      if (email) email.value = button.dataset.email || "";
      if (password) password.value = button.dataset.password || "";
      document.querySelectorAll("[data-demo-account]").forEach((item) =>
        item.classList.toggle("selected", item === button),
      );
      email?.focus();
    });
  });

  loginForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = loginForm.querySelector("#email")?.value.trim().toLowerCase();
    const password = loginForm.querySelector("#password")?.value;
    const isAdjudicator =
      email === "sarah.johnson@localhost.com" &&
      password === "adjudicatordemo";
    go(isAdjudicator ? "adjudicator-dashboard.html" : "claims.html");
  });

  const claimTabs = document.querySelector("[data-claim-tabs]");
  const showClaimTab = (tabName) => {
    if (!claimTabs || !tabName) return;
    claimTabs.querySelectorAll("[data-tab-target]").forEach((button) => {
      const active = button.dataset.tabTarget === tabName;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll("[data-tab-panel]").forEach((panel) => {
      const active = panel.dataset.tabPanel === tabName;
      panel.classList.toggle("active", active);
      panel.hidden = !active;
    });
  };
  claimTabs?.querySelectorAll("[data-tab-target]").forEach((button) =>
    button.addEventListener("click", () => showClaimTab(button.dataset.tabTarget)),
  );
  document.querySelectorAll("[data-open-tab]").forEach((button) =>
    button.addEventListener("click", () => {
      showClaimTab(button.dataset.openTab);
      claimTabs?.scrollIntoView({ behavior: "smooth", block: "start" });
    }),
  );

  document.querySelectorAll("[data-issue-toggle]").forEach((button) => {
    // skip decision-issues cards — they have dedicated handler below (avoids double-toggle)
    if (button.closest(".decision-issues")) return;
    button.addEventListener("click", () => {
      const card = button.closest("[data-issue-card]");
      const open = !card?.classList.contains("open");
      card?.classList.toggle("open", open);
      button.setAttribute("aria-expanded", String(open));
      const label = button.querySelector(".issue-toggle-label");
      if (label) {
        label.innerHTML = `<span>${open ? "Show Less" : "Show More"}</span><i data-lucide="${open ? "chevron-up" : "chevron-down"}"></i>`;
      } else {
        const icon = button.querySelector(":scope > svg");
        if (icon) icon.outerHTML = `<i data-lucide="${open ? "chevron-up" : "chevron-down"}"></i>`;
      }
      refreshIcons();
    });
  });

  document.querySelectorAll("[data-issue-tabs]").forEach((tabs) => {
    tabs.querySelectorAll("[data-issue-tab]").forEach((tab) => {
      tab.addEventListener("click", (event) => {
        event.stopPropagation();
        const card = tabs.closest("[data-issue-card]");
        const target = tab.dataset.issueTab;
        tabs.querySelectorAll("[data-issue-tab]").forEach((t) => {
          const active = t === tab;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", String(active));
        });
        card?.querySelectorAll("[data-issue-panel]").forEach((panel) => {
          const active = panel.dataset.issuePanel === target;
          panel.classList.toggle("active", active);
          panel.hidden = !active;
        });
        // The round close button next to Notes only shows while Notes is open
        const notesClose = tabs.querySelector("[data-issue-notes-close]");
        if (notesClose) notesClose.hidden = target !== "notes";
        refreshIcons();
      });
    });
    // Close Notes: back to the default tab (Facts)
    tabs.querySelector("[data-issue-notes-close]")?.addEventListener("click", (event) => {
      event.stopPropagation();
      tabs.querySelector('[data-issue-tab="facts"]')?.click();
    });
  });

  // === Claimant history: right-side drawer opened from the top banner ===
  const historyDrawer = document.querySelector("[data-history-drawer]");
  const historyBackdrop = document.querySelector("[data-history-backdrop]");
  const historyOpenBtn = document.querySelector("[data-history-open]");
  function setHistoryOpen(open) {
    if (!historyDrawer || !historyBackdrop) return;
    if (open) {
      historyDrawer.hidden = false;
      historyBackdrop.hidden = false;
      void historyDrawer.offsetWidth; // apply the closed position first so the slide-in transition runs
      historyDrawer.classList.add("is-open");
      historyBackdrop.classList.add("is-open");
      historyDrawer.focus({ preventScroll: true });
      document.body.classList.add("history-lock");
      window.requestAnimationFrame(() => window.ciMarkIssueOverflow?.()); // rows can only be measured once the drawer shows
    } else {
      historyDrawer.classList.remove("is-open");
      historyBackdrop.classList.remove("is-open");
      document.body.classList.remove("history-lock");
      setTimeout(() => {
        if (!historyDrawer.classList.contains("is-open")) { historyDrawer.hidden = true; historyBackdrop.hidden = true; }
      }, 250);
      historyOpenBtn?.focus({ preventScroll: true });
    }
    historyOpenBtn?.setAttribute("aria-expanded", String(open));
    refreshIcons();
  }
  historyOpenBtn?.addEventListener("click", () => setHistoryOpen(true));
  document.querySelector("[data-history-close]")?.addEventListener("click", () => setHistoryOpen(false));
  historyBackdrop?.addEventListener("click", () => setHistoryOpen(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && historyDrawer?.classList.contains("is-open")) setHistoryOpen(false);
  });
  // Claimant history data: important events first, then previous claims. No internal claim IDs; dates are week-ending dates.
  // Previous Claims lists EVERY week of every benefit year, newest first, by default (client request 2026-10-14); the benefit-year
  // selector narrows to one year. Weeks carry issue types plus two flags (previous appeal, contradictory statements).
  const ISSUE_ABLE = "Able To Work", ISSUE_AVAIL = "Available For Work", ISSUE_REFUSAL = "Work Refusal", ISSUE_NONE = "No issue";
  const CLAIM_HISTORY = {
    highlights: [
      { type: "contradiction", icon: "message-square-warning", title: "Contradictory statements", note: "Said available for work, but employer records show a refusal of suitable work", week: "01/20/2024" },
      { type: "appeal", icon: "scale", title: "Previous appeal", note: "Denial appealed; original decision upheld", week: "01/20/2024" },
      { type: "issue", icon: "triangle-alert", title: "Availability issue", note: "Availability questioned; reviewed and closed", week: "08/24/2024" },
    ],
    issueTypes: [ISSUE_ABLE, ISSUE_AVAIL, ISSUE_REFUSAL],
    // Benefit years are CALENDAR years, January 1 to December 31, shown by their end date, e.g. "December 31, 2026"
    // (user, 2026-10-16: no financial-style April–April years). Each week belongs to the year of its week-ending date (set below).
    benefitYears: [2026, 2025, 2024, 2023, 2022].map((y) => ({ key: String(y), starts: `01/01/${y}`, ends: `12/31/${y}`, current: y === 2026 })),
    currentBenefitYear: "2026",
    claims: [
      // current benefit year (04/05/2026 onward): 17 weeks before the week being adjudicated, newest first
      { by: "2026-27", week: "08/01/2026", status: "Allowed", tone: "ok", issues: [ISSUE_NONE], note: "No adjudication issue" },
      { by: "2026-27", week: "07/25/2026", status: "Allowed", tone: "ok", issues: [ISSUE_NONE], note: "Work search verified" },
      { by: "2026-27", week: "07/18/2026", status: "Denied", tone: "bad", issues: [ISSUE_AVAIL], note: "Availability not verified" },
      { by: "2026-27", week: "07/11/2026", status: "Allowed", tone: "ok", issues: [ISSUE_NONE], note: "No adjudication issue" },
      { by: "2026-27", week: "07/04/2026", status: "Allowed", tone: "ok", issues: [ISSUE_ABLE], note: "Medical limitation cleared" },
      { by: "2026-27", week: "06/27/2026", status: "Denied", tone: "bad", issues: [ISSUE_REFUSAL], appeal: true, note: "Denial appealed; original decision upheld" },
      { by: "2026-27", week: "06/20/2026", status: "Allowed", tone: "ok", issues: [ISSUE_NONE], note: "Work search verified" },
      { by: "2026-27", week: "06/13/2026", status: "Denied", tone: "bad", issues: [ISSUE_REFUSAL], note: "Refused suitable work, 1 week denied" },
      { by: "2026-27", week: "06/06/2026", status: "Allowed", tone: "ok", issues: [ISSUE_AVAIL], contradiction: true, note: "Availability issue reviewed" },
      { by: "2026-27", week: "05/30/2026", status: "Denied", tone: "bad", issues: [ISSUE_ABLE, ISSUE_REFUSAL], note: "Medical limitation, missed an interview" },
      { by: "2026-27", week: "05/23/2026", status: "Allowed", tone: "ok", issues: [ISSUE_NONE], note: "No adjudication issue" },
      { by: "2026-27", week: "05/16/2026", status: "Allowed", tone: "ok", issues: [ISSUE_NONE], note: "Work search verified" },
      { by: "2026-27", week: "05/09/2026", status: "Allowed", tone: "ok", issues: [ISSUE_AVAIL], note: "Availability issue reviewed" },
      { by: "2026-27", week: "05/02/2026", status: "Allowed", tone: "ok", issues: [ISSUE_NONE], note: "No adjudication issue" },
      { by: "2026-27", week: "04/25/2026", status: "Allowed", tone: "ok", issues: [ISSUE_NONE], note: "No material issue" },
      { by: "2026-27", week: "04/18/2026", status: "Allowed", tone: "ok", issues: [ISSUE_NONE], note: "Work search verified" },
      { by: "2026-27", week: "04/11/2026", status: "Allowed", tone: "ok", issues: [ISSUE_NONE], note: "First week of the benefit year, no issue" },
      // earlier benefit years
      { by: "2025-26", week: "06/28/2025", status: "Allowed", tone: "ok", issues: [ISSUE_NONE], note: "No adjudication issue" },
      { by: "2024-25", week: "12/21/2024", status: "Allowed", tone: "ok", issues: [ISSUE_AVAIL], note: "Work search verified" },
      { by: "2024-25", week: "08/24/2024", status: "Allowed", tone: "ok", issues: [ISSUE_AVAIL], note: "Availability issue reviewed" },
      { by: "2023-24", week: "01/20/2024", status: "Denied", tone: "bad", issues: [ISSUE_REFUSAL], appeal: true, contradiction: true, note: "Refused suitable work, 2 weeks denied" },
      { by: "2023-24", week: "08/26/2023", status: "Allowed", tone: "ok", issues: [ISSUE_ABLE, ISSUE_AVAIL], note: "Able and available confirmed" },
      { by: "2023-24", week: "04/22/2023", status: "Allowed", tone: "ok", issues: [ISSUE_NONE], note: "No material issue" },
      { by: "2022-23", week: "11/19/2022", status: "Denied", tone: "bad", issues: [ISSUE_ABLE], note: "Medical limitation for 1 week" },
    ],
  };
  // Sub-issues per issue type (sample data); each week with an issue carries one sub-issue per issue type
  const SUB_ISSUES = {
    [ISSUE_ABLE]: ["Illness or Injury", "Medical restriction", "Pregnancy"],
    [ISSUE_AVAIL]: ["Childcare", "Transportation", "Out of area / travel"],
    [ISSUE_REFUSAL]: ["Corona Virus Related", "Wage / pay", "Schedule conflict"],
  };
  const CLAIM_SUBS = {
    "07/18/2026": ["Childcare"], "07/04/2026": ["Illness or Injury"], "06/27/2026": ["Corona Virus Related"], "06/13/2026": ["Wage / pay"],
    "06/06/2026": ["Transportation"], "05/30/2026": ["Medical restriction", "Schedule conflict"], "05/09/2026": ["Childcare"],
    "12/21/2024": ["Out of area / travel"], "08/24/2024": ["Childcare"], "01/20/2024": ["Wage / pay"],
    "08/26/2023": ["Illness or Injury", "Transportation"], "11/19/2022": ["Illness or Injury"],
  };
  // Decision filter = PER-ISSUE decisions (user, 2026-10-16): a week matches when any of its issues has a picked decision
  // Allow / Deny / Not Applicable (user, 2026-11-03: no "Cleared")
  const DECISION_STATUSES = ["Allow", "Deny", "Not Applicable"];
  const DECISION_CLASS = { "Allow": "allowed", "Deny": "denied", "Not Applicable": "na" }; // row chip colour: green / red / plain
  // Each week's decision per issue (sample rule): raised → Allow, or Deny on a denied week; not raised → Not Applicable
  const issueDecision = (c, t) => (!c.issues.includes(t) ? "Not Applicable" : c.status === "Denied" ? "Deny" : "Allow");
  const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const longDate = (mdy) => { const [m, d, y] = mdy.split("/").map(Number); return `${LONG_MONTHS[m - 1]} ${d}, ${y}`; };
  CLAIM_HISTORY.benefitYears.forEach((y) => { y.label = `${longDate(y.ends)}${y.current ? " (current)" : ""}`; });
  const weekTime = (w) => { const [m, d, y] = w.split("/").map(Number); return new Date(y, m - 1, d).getTime(); };
  CLAIM_HISTORY.claims.forEach((c) => {
    c.by = c.week.slice(-4); // calendar year of the week-ending date (the "by" values in the data above are the old April–April years)
    c.subs = CLAIM_SUBS[c.week] || [];
    // Conversation quality 1–5 (sample data, derived from the week so it stays stable): weaker conversations on denied weeks
    const h = c.week.split("").reduce((n, ch) => n + ch.charCodeAt(0), 0);
    c.quality = c.status === "Denied" ? 2 + (h % 2) : 3 + (h % 3);
    // Document quality 1–5 (sample data): weaker where a document is missing or the week was denied
    c.docQuality = c.status === "Denied" ? 2 + ((h >> 1) % 2) : 3 + ((h >> 1) % 3);
  });
  // Discrepancies found in a week (sample data): conflicting statements, dates, employer vs claimant, missing document
  const DISCREPANCY_TYPES = ["Contradictory statement", "Date discrepancy", "Employer vs claimant", "Missing document"];
  const CLAIM_DISC = {
    "07/18/2026": ["Date discrepancy"], "06/27/2026": ["Employer vs claimant"], "05/30/2026": ["Date discrepancy", "Missing document"],
    "06/13/2026": ["Employer vs claimant"], "08/24/2024": ["Missing document"],
  };
  CLAIM_HISTORY.claims.forEach((c) => {
    c.disc = [...(c.contradiction ? ["Contradictory statement"] : []), ...(CLAIM_DISC[c.week] || [])];
    if (c.disc.includes("Missing document")) c.docQuality = Math.min(c.docQuality, 2);
  });
  // Final Decision = how the adjudicator's decision compares with the AI recommendation (client, 2026-10-26; label still to be
  // finalized). Sample data; the schema will likely need a stored value / counter for it.
  // "Both Subtype and Decision Changed" removed (user, 2026-11-03)
  const FINAL_DECISION_TYPES = [["same", "Same as AI Recommendation"], ["subtype", "Subtype Changed"], ["decision", "Decision Changed"]];
  const FINAL_DECISION_LABEL = Object.fromEntries(FINAL_DECISION_TYPES);
  const CLAIM_FINAL = { "07/18/2026": "decision", "06/27/2026": "decision", "06/06/2026": "subtype", "05/30/2026": "subtype", "08/24/2024": "decision", "01/20/2024": "decision" };
  // Adjudicator who decided each week (client, 2026-10-26: filter by adjudicator, e.g. a colleague's decisions while you were away)
  const ADJUDICATORS = ["Sarah Johnson", "Michael Chen", "Priya Raman", "David Ortiz"];
  const CURRENT_ADJUDICATOR = "Sarah Johnson";
  CLAIM_HISTORY.claims.forEach((c, i) => {
    c.finalDecision = CLAIM_FINAL[c.week] || "same";
    c.adjudicator = ADJUDICATORS[(c.week.split("").reduce((n, ch) => n + ch.charCodeAt(0), 0) + i) % ADJUDICATORS.length];
  });
  // Option counts in the filter panels (e.g. "17", "5 of 17") are OFF (client, 2026-10-26): they cost a count query per option
  // unless the schema keeps a stored counter (Gowtham to check with Paris). Set to true to bring them back.
  const HC_SHOW_COUNTS = false;
  const ISSUE_SHORT = { [ISSUE_ABLE]: "Able", [ISSUE_AVAIL]: "Available", [ISSUE_REFUSAL]: "Work Refusal" }; // display names
  const QUALITY_LABEL = { 5: "Excellent", 4: "Good", 3: "Fair", 2: "Poor", 1: "Very poor" };
  const starsText = (n) => "★".repeat(n) + "☆".repeat(5 - n);
  const starsHtml = (n) => `<span class="st-on">${"★".repeat(n)}</span><span class="st-off">${"★".repeat(5 - n)}</span>`; // empty stars greyed
  CLAIM_HISTORY.claims.sort((a, b) => weekTime(b.week) - weekTime(a.week)); // newest first (reverse chronological) by default
  // View opens the previous claim in a new tab (read-only), so the current adjudication stays open here
  function historyViewUrl(week) {
    const u = new URL(location.href);
    u.search = ""; u.hash = "";
    u.searchParams.set("previousClaim", week);
    return u.href;
  }
  const FLAG_META = {
    appeal: { label: "Previous appeal", short: "Appeal", icon: "scale" },
    contradiction: { label: "Contradictory statements", short: "Contradiction", icon: "message-square-warning" },
  };
  const STATUS_CLASS = { "Allowed": "ok", "Denied": "bad", "Cleared": "neutral" };
  // The list shows the week's ELIGIBILITY, not the decision (user, 2026-10-16); the Decision filter is per issue (Allow / Deny / Not Applicable)
  const ELIGIBILITY = { "Allowed": "Eligible", "Denied": "Not eligible" };
  // Conversation + document quality on their own line under the badges, labelled in words (option B, user 2026-10-16)
  const ratingHtml = (n, kind) => `<span class="hw-rate" title="${kind === "doc" ? "Document" : "Conversation"} quality: ${n} / 5 (${QUALITY_LABEL[n]})"><span class="hw-rate-label">${kind === "doc" ? "Documents" : "Conversation"}</span><span class="hw-quality q${n}">${starsHtml(n)}</span></span>`;
  // Benefit year shown by its end date in numbers, e.g. "12/31/2026" (used as "BYE: 12/31/2026")
  const byEnd = (key) => CLAIM_HISTORY.benefitYears.find((y) => y.key === key)?.ends || key;
  // Row: week-ending date as the title; status, issue · sub-issue chips, flags, then the short note
  function claimRowHtml(c, idx) {
    // Every week lists EACH issue (Able / Available / Work Refusal) with its sub-issue, if any, and the decision (user, 2026-10-16).
    // Sample rule: an issue raised that week was Allow, or Deny on a denied week; an issue not raised is Not Applicable.
    const issues = CLAIM_HISTORY.issueTypes.map((t) => {
      const raised = c.issues.includes(t);
      const sub = c.subs.find((s) => SUB_ISSUES[t]?.includes(s));
      return { t, raised, sub, decision: issueDecision(c, t) };
    });
    // Style G, inline text line (user 2026-10-16): one sentence per week — "Able Not Applicable · Available Childcare Deny · …";
    // colour only on Allow (green) / Deny (red), Not Applicable stays plain grey
    const issueChips = issues.map((i) => `<span class="hw-iss ${DECISION_CLASS[i.decision]}" data-decision="${i.decision}" title="${i.t}${i.sub ? ` · Sub-issue: ${i.sub}` : ""} · Decision: ${i.decision}"><b>${ISSUE_SHORT[i.t]}</b> ${i.sub ? `${i.sub} ` : ""}<em>${i.decision}</em></span>`).join(' <span class="hw-iss-sep" aria-hidden="true">·</span> '); // spaces = line-break points between issues
    const flags = ["appeal"].filter((k) => c[k]); // contradictions now show as discrepancy chips
    const discChips = (c.disc || []).map((d) => `<span class="hw-disc" title="Discrepancy: ${d}"><i data-lucide="triangle-alert"></i>${d}</span>`).join("");
    const flagChips = flags.map((k) => `<span class="hw-flag ${k}" title="Flag: ${FLAG_META[k].label}"><i data-lucide="${FLAG_META[k].icon}"></i>${FLAG_META[k].short}</span>`).join("");
    // Row lines (user, 2026-10-26): 1 week ending · 2 issue decisions on ONE line ("…" when long, full text in the tooltip) ·
    // 3 adjudicator + final decision (vs the AI) · flags / discrepancies when any · 4 conversation / document ratings
    const issuesTip = issues.map((i) => `${ISSUE_SHORT[i.t]}${i.sub ? ` ${i.sub}` : ""} ${i.decision}`).join(" · ");
    const fd = FINAL_DECISION_LABEL[c.finalDecision];
    const who = `<span class="hw-who"><span class="hw-who-item hw-who-adj" title="Adjudicator: ${c.adjudicator}"><i data-lucide="user-round" aria-label="Adjudicator"></i><b>${c.adjudicator}</b></span><span class="hw-who-sep" aria-hidden="true">·</span><span class="hw-who-item hw-who-fd" title="Final decision: ${fd} (vs the AI recommendation)"><i data-lucide="gavel" aria-label="Final decision"></i><b class="hw-fd-val${c.finalDecision === "same" ? "" : " is-changed"}">${fd}</b></span></span>`;
    return `<li class="hw-row" data-tone="${c.tone}" data-idx="${idx}"><span class="hw-ico ${c.tone}"><i data-lucide="file-text"></i></span><div class="hw-main"><strong title="Week ending ${c.week} · Benefit year ${(() => { const y = CLAIM_HISTORY.benefitYears.find((x) => x.key === c.by); return y ? `${longDate(y.starts)} – ${longDate(y.ends)}` : c.by; })()}">Week Ending ${c.week} <span class="hw-by">(BYE: ${byEnd(c.by)})</span></strong><span class="hw-issues-line"><span class="hw-issues" title="${issuesTip}">${issueChips}</span><button type="button" class="hw-more" data-hw-more aria-expanded="false" hidden>More <i data-lucide="chevron-down"></i></button></span>${who}<span class="hw-meta">${flagChips}${discChips}</span><span class="hw-ratings">${ratingHtml(c.quality, "conv")}${ratingHtml(c.docQuality, "doc")}</span></div><a class="history-link" href="${historyViewUrl(c.week)}" target="_blank" rel="noopener" title="Opens the previous claim in a new tab (view only)">View <i data-lucide="arrow-up-right"></i></a></li>`;
  }
  // Important events: compact row (title · week-ending date · chevron); click the row to show / hide the details, like Attention Required
  const historyHighlightRows = CLAIM_HISTORY.highlights.map((h, i) => `<li class="hh-item" data-hh-item><button class="hh-row" type="button" aria-expanded="false" aria-controls="hh-detail-${i}" data-hh-toggle><span class="hw-ico ${h.type}"><i data-lucide="${h.icon}"></i></span><strong class="hh-title">${h.title}</strong><time class="hh-date" title="Week ending ${h.week}">${h.week}</time><span class="hh-chev" aria-hidden="true"><i data-lucide="chevron-down"></i></span></button><div class="hh-detail" id="hh-detail-${i}" hidden><p>${h.note}</p></div></li>`);
  const historyClaimRows = CLAIM_HISTORY.claims.map(claimRowHtml);
  // Filter fields: multi-select dropdowns: benefit years, weeks (grouped by year), issue type, sub-issue, decision status
  const hcMsField = (key, label, icon) => `<div class="hc-field"><span class="hc-label">${label}</span><div class="hc-ms" data-hc-ms="${key}"><button type="button" class="hc-ms-btn" aria-haspopup="listbox" aria-expanded="false" title="${label}" aria-label="${label}" data-hc-ms-toggle><i data-lucide="${icon}"></i><span data-hc-ms-text></span><i data-lucide="chevron-down" class="hc-ms-caret"></i></button><div class="hc-ms-panel" role="listbox" aria-multiselectable="true" aria-label="${label}" data-hc-ms-panel hidden></div></div></div>`;
  const claimTools = `<div class="hc-tools" data-hc-tools>
    <div class="hc-grid">
      ${hcMsField("years", "Benefit year", "calendar-range")}
      ${hcMsField("weeks", "Week Ending", "calendar-days")}
      ${hcMsField("issues", "Issue type", "tag")}
      ${hcMsField("subs", "Sub-issue", "tags")}
      ${hcMsField("statuses", "Decision", "circle-check")}
      ${hcMsField("disc", "Discrepancy", "triangle-alert")}
      ${hcMsField("final", "Final Decision", "git-compare-arrows")}
      ${hcMsField("adj", "Adjudicator", "user-round")}
    </div>
  </div>`;
  // The search / filter controls get their own section (card) above the results so they read as the search area
  const claimSearchSection = `<section class="history-section hc-search-section" aria-labelledby="hs-search"><h3 id="hs-search"><i data-lucide="sliders-horizontal"></i> Search &amp; Filter <button type="button" class="hc-reset" data-hc-clear disabled title="Back to every week (no dates or filters)"><i data-lucide="rotate-ccw"></i> Reset filters</button><button class="rail-collapse hs-toggle" type="button" aria-expanded="true" aria-label="Collapse Search &amp; Filter" title="Collapse Search &amp; Filter" data-hs-toggle data-hs-name="Search &amp; Filter"><i data-lucide="chevron-up"></i></button></h3>${claimTools}</section>`;
  const claimResultsBar = `<div class="hc-summary hc-results-bar"><span data-hc-summary></span></div>`;
  // Previous Claims lists every matching week (the "Show n" select and the "n of N" count pill were removed, user 2026-10-16);
  // the Sort by dropdown sits in their place in the card header
  const HC_DEFAULT_LIMIT = "all";
  const historyBody = document.querySelector("[data-history-body]");
  if (historyBody) {
    // Important History is hidden for now (client request, 2026-10-08): add `<section ... aria-labelledby="hs-events">…${historyHighlightRows}…</section>` back in front of the search card to restore it.
    historyBody.innerHTML = `${claimSearchSection}<section class="history-section hc-results" aria-labelledby="hs-claims"><h3 id="hs-claims"><i data-lucide="files"></i> Previous Claims <div class="hc-results-sort">${hcMsField("sort", "Sort by", "arrow-down-up")}</div></h3>${claimResultsBar}<ul class="hw-list" data-hc-list>${historyClaimRows.join("")}</ul><p class="hc-empty" data-hc-empty hidden>No weeks match these filters. Reset the filters to see every week.</p></section>`;
  }
  // Previous Claims filters: benefit years (multi; none = every year) and weeks (multi, grouped by benefit year; none = every week),
  // issue types (any / all when 2+), sub-issues (only those of the picked issue types; no values until one is picked), decision statuses
  // Default = the current benefit year (Reset goes back to it); deselect it to see every year
  const HC_DEFAULT_YEARS = [CLAIM_HISTORY.currentBenefitYear];
  // ...and its latest 5 weeks pre-picked in the Week filter (user, 2026-10-16); claims are sorted newest first above
  const HC_DEFAULT_WEEKS = CLAIM_HISTORY.claims.filter((c) => c.by === CLAIM_HISTORY.currentBenefitYear).slice(0, 5).map((c) => c.week);
  const hcState = { years: new Set(HC_DEFAULT_YEARS), weeks: new Set(HC_DEFAULT_WEEKS), issues: new Set(), subs: new Set(), statuses: new Set(), quality: new Set(), disc: new Set(), final: new Set(), adj: new Set(), mode: "any", limit: HC_DEFAULT_LIMIT, sort: "newest" };
  // Trigger text when nothing is picked = the field name (no "All …" wording, client 2026-10-16)
  const HC_PLACEHOLDER = { years: "Benefit year", weeks: "Week Ending", issues: "Issue type", subs: "Sub-issue", statuses: "Decision", quality: "Conversation quality", disc: "Discrepancy", final: "Final Decision", adj: "Adjudicator" };
  // Sort order of Previous Claims (a view setting like "Show n": not a filter, not cleared by Reset); ties fall back to newest first
  const HC_SORTS = [
    ["newest", "Newest first", (a, b) => 0],
    ["oldest", "Oldest first", (a, b) => weekTime(a.week) - weekTime(b.week)],
    ["qlow", "Lowest conversation quality", (a, b) => a.quality - b.quality],
    ["qhigh", "Highest conversation quality", (a, b) => b.quality - a.quality],
    ["dlow", "Lowest document quality", (a, b) => a.docQuality - b.docQuality],
    ["dhigh", "Highest document quality", (a, b) => b.docQuality - a.docQuality],
  ];
  const sortOf = (key) => HC_SORTS.find(([k]) => k === key) || HC_SORTS[0];
  const compareClaims = (a, b) => sortOf(hcState.sort)[2](a, b) || weekTime(b.week) - weekTime(a.week);
  const sameSet = (set, list) => set.size === list.length && list.every((v) => set.has(v));
  const atDefaultView = () => sameSet(hcState.years, HC_DEFAULT_YEARS) && sameSet(hcState.weeks, HC_DEFAULT_WEEKS);
  const hcQuery = (sel) => historyBody?.querySelector(sel);
  const byLabel = (key) => CLAIM_HISTORY.benefitYears.find((y) => y.key === key)?.label || key;
  // Week Ending list (client, 2026-10-26): week-ending dates of the PICKED benefit years only, newest first, one checkbox each,
  // date only ("08/01/2026"); no month labels and no counts. The latest 5 of the current year are ticked by default.
  function weekChipsHtml() {
    if (!hcState.years.size) return `<p class="hc-wk-empty">Choose a benefit year to list its week-ending dates.</p>`;
    const weeks = CLAIM_HISTORY.claims.filter((c) => hcState.years.has(c.by)).sort((x, y) => weekTime(y.week) - weekTime(x.week));
    if (!weeks.length) return `<p class="hc-wk-empty">No filed weeks</p>`;
    return weeks.map((c) => hcOpt("weeks", c.week, c.week, undefined, `Week ending ${c.week} · BYE: ${byEnd(c.by)}`)).join("") // date only (user, 2026-10-26); BYE in the tooltip
      + (hcState.weeks.size ? `<div class="hc-wk-foot"><button type="button" class="hc-wk-all" data-hc-wk-clear>Clear</button></div>` : "");
  }
  const inRange = (c) => (!hcState.years.size || hcState.years.has(c.by)) && (!hcState.weeks.size || hcState.weeks.has(c.week));
  const subIssueTypes = () => CLAIM_HISTORY.issueTypes.filter((t) => hcState.issues.has(t)); // only the picked issue types' sub-issues; none picked = Sub-issue shows no values (user, 2026-11-03)
  const subsForIssues = () => subIssueTypes().flatMap((t) => SUB_ISSUES[t] || []);
  function claimMatches(c) {
    const wanted = [...hcState.issues];
    const okIssue = !wanted.length || (hcState.mode === "all" ? wanted.every((t) => c.issues.includes(t)) : wanted.some((t) => c.issues.includes(t)));
    return inRange(c)
      && okIssue
      && (!hcState.subs.size || c.subs.some((s) => hcState.subs.has(s)))
      && (!hcState.statuses.size || CLAIM_HISTORY.issueTypes.some((t) => hcState.statuses.has(issueDecision(c, t))))
      && (!hcState.quality.size || hcState.quality.has(String(c.quality)))
      && (!hcState.disc.size || [...hcState.disc].some((d) => (d === "none" ? !c.disc.length : c.disc.includes(d))))
      && (!hcState.final.size || hcState.final.has(c.finalDecision))
      && (!hcState.adj.size || hcState.adj.has(c.adjudicator));
  }
  const hcOpt = (key, value, label, count, tip) => `<button type="button" class="hc-ms-opt${hcState[key].has(value) ? " active" : ""}" role="option" aria-selected="${hcState[key].has(value)}" data-hc-ms-opt="${key}" data-value="${value}"${tip ? ` title="${tip}"` : ""}><i class="hc-box" aria-hidden="true"></i><span>${label}</span>${count === undefined || !HC_SHOW_COUNTS ? "" : `<b>${count}</b>`}</button>`;
  function setMsOpen(ms, open) {
    ms.querySelector("[data-hc-ms-panel]").hidden = !open;
    ms.querySelector("[data-hc-ms-toggle]").setAttribute("aria-expanded", String(open));
    ms.classList.toggle("is-open", open);
  }
  const closeAllMs = (except) => historyBody?.querySelectorAll("[data-hc-ms].is-open").forEach((ms) => { if (ms !== except) setMsOpen(ms, false); });
  function renderMsPanels(rangeClaims) {
    const panels = {};
    const countOf = (fn) => rangeClaims.filter(fn).length; // option counts follow the year / week selection
    panels.years = CLAIM_HISTORY.benefitYears.map((y) => { // tooltip spells out the whole year, since long labels can be cut off
      const n = CLAIM_HISTORY.claims.filter((c) => c.by === y.key).length;
      return hcOpt("years", y.key, `BYE: ${y.label}`, n, `Benefit year ${longDate(y.starts)} – ${longDate(y.ends)}${y.current ? " (current)" : ""}${HC_SHOW_COUNTS ? ` · ${n} week${n === 1 ? "" : "s"}` : ""}`);
    }).join("");
    panels.weeks = weekChipsHtml();
    panels.issues = CLAIM_HISTORY.issueTypes.map((t) => hcOpt("issues", t, ISSUE_SHORT[t] || t, countOf((c) => c.issues.includes(t)))).join("")
      + (hcState.issues.size > 1 ? `<div class="hc-ms-foot"><span>Match</span><span class="hc-mode" role="radiogroup" aria-label="Match any or all of the selected issue types">${["any", "all"].map((m) => `<button type="button" class="${hcState.mode === m ? "active" : ""}" aria-pressed="${hcState.mode === m}" data-hc-mode-btn="${m}">${m === "any" ? "Any" : "All"}</button>`).join("")}</span></div>` : "");
    panels.subs = !hcState.issues.size ? `<p class="hc-wk-empty">Choose an issue type to list its sub-issues.</p>` : subIssueTypes().map((t) => `${subIssueTypes().length > 1 ? `<div class="hc-ms-group">${ISSUE_SHORT[t] || t}</div>` : ""}${(SUB_ISSUES[t] || []).map((s) => hcOpt("subs", s, s, countOf((c) => c.subs.includes(s)))).join("")}`).join("");
    panels.quality = [5, 4, 3, 2, 1].map((n) => hcOpt("quality", String(n), `<span class="hc-stars q${n}">${starsHtml(n)}</span> ${QUALITY_LABEL[n]}`, countOf((c) => c.quality === n))).join("");
    panels.disc = DISCREPANCY_TYPES.map((d) => hcOpt("disc", d, d, countOf((c) => c.disc.includes(d)))).join("")
      + `<div class="hc-ms-sep"></div>${hcOpt("disc", "none", "No discrepancy", countOf((c) => !c.disc.length))}`;
    panels.final = FINAL_DECISION_TYPES.map(([k, label]) => hcOpt("final", k, label, countOf((c) => c.finalDecision === k))).join("");
    panels.adj = [...ADJUDICATORS].sort().map((a) => hcOpt("adj", a, `${a}${a === CURRENT_ADJUDICATOR ? " (you)" : ""}`, countOf((c) => c.adjudicator === a))).join("");
    panels.statuses = DECISION_STATUSES.map((s) => hcOpt("statuses", s, s, countOf((c) => CLAIM_HISTORY.issueTypes.some((t) => issueDecision(c, t) === s)))).join("");
    historyBody?.querySelectorAll("[data-hc-ms]").forEach((ms) => {
      const key = ms.dataset.hcMs;
      if (key === "sort") { // single choice: tick on the picked order, trigger shows it
        ms.querySelector("[data-hc-ms-panel]").innerHTML = HC_SORTS.map(([k, label]) => `<button type="button" class="hc-ms-opt hc-sort-opt${hcState.sort === k ? " active" : ""}" role="option" aria-selected="${hcState.sort === k}" data-hc-sort-opt="${k}"><i data-lucide="check" aria-hidden="true"></i><span>${label}</span></button>`).join("");
        ms.querySelector("[data-hc-ms-text]").textContent = sortOf(hcState.sort)[1];
        ms.querySelector("[data-hc-ms-toggle]").title = `Sort by: ${sortOf(hcState.sort)[1]}`;
        ms.classList.toggle("is-active", hcState.sort !== "newest");
        return;
      }
      ms.querySelector("[data-hc-ms-panel]").innerHTML = panels[key] || "";
      const picked = [...hcState[key]];
      const show = (v) => (key === "weeks" ? v : key === "years" ? `BYE: ${byLabel(v).replace(" (current)", "")}` : key === "issues" ? (ISSUE_SHORT[v] || v) : key === "quality" ? `${starsText(Number(v))} ${QUALITY_LABEL[v]}` : key === "disc" && v === "none" ? "No discrepancy" : key === "final" ? FINAL_DECISION_LABEL[v] : v);
      // weeks / years: the newest picked date + how many more ("08/01/2026 +4"), instead of "5 weeks" (client, 2026-10-26)
      if (key === "weeks" || key === "years") picked.sort((a, b) => (key === "weeks" ? weekTime(b) - weekTime(a) : Number(b) - Number(a)));
      ms.querySelector("[data-hc-ms-text]").textContent = !picked.length ? HC_PLACEHOLDER[key] : picked.length === 1 ? show(picked[0]) : key === "weeks" || key === "years" ? `${show(picked[0])} +${picked.length - 1}` : `${picked.length} selected`;
      const btn = ms.querySelector("[data-hc-ms-toggle]");
      const fieldName = btn.getAttribute("aria-label");
      btn.title = picked.length > 1 ? `${fieldName}: ${picked.map(show).join(", ")}` : fieldName;
      ms.classList.toggle("is-active", picked.length > 0);
    });
  }
  function applyClaimFilter() {
    const rangeClaims = CLAIM_HISTORY.claims.filter(inRange);
    let shown = 0; // matching weeks
    let listed = 0; // matching weeks actually listed (first n in the sort order)
    const listEl = hcQuery("[data-hc-list]");
    const rows = [...(listEl?.querySelectorAll(":scope > .hw-row") || [])];
    rows.sort((a, b) => compareClaims(CLAIM_HISTORY.claims[Number(a.dataset.idx)], CLAIM_HISTORY.claims[Number(b.dataset.idx)])).forEach((row) => listEl.appendChild(row));
    rows.forEach((row) => {
      const ok = claimMatches(CLAIM_HISTORY.claims[Number(row.dataset.idx)]);
      if (ok) shown++;
      const show = ok && (hcState.limit === "all" || shown <= hcState.limit);
      row.hidden = !show;
      if (show) listed++;
      // with a Decision filter on, the issues that don't have a picked decision are dimmed, so the matching ones stand out
      row.querySelectorAll(".hw-iss[data-decision]").forEach((el) => el.classList.toggle("is-dim", hcState.statuses.size > 0 && !hcState.statuses.has(el.dataset.decision)));
    });
    const total = CLAIM_HISTORY.claims.length;
    const dated = Boolean(hcState.years.size || hcState.weeks.size);
    const filtered = Boolean(dated || hcState.issues.size || hcState.subs.size || hcState.statuses.size || hcState.quality.size || hcState.disc.size || hcState.final.size || hcState.adj.size);
    const count = hcQuery("[data-hc-count]");
    if (count) count.textContent = filtered ? `${shown} of ${total}` : String(total);
    const yearsTxt = [...hcState.years].sort((a, b) => b - a).map((k) => `BYE: ${byLabel(k).replace(" (current)", "")}`).join(", ");
    const summary = hcQuery("[data-hc-summary]");
    // no computed totals ("5 of 24 weeks") unless the schema keeps a counter (client, 2026-10-26): just what is being shown
    const filterCount = ["issues", "subs", "statuses", "disc", "final", "adj"].filter((k) => hcState[k].size).length;
    const parts = [hcState.years.size ? yearsTxt : "All benefit years"];
    if (filterCount) parts.push(`${filterCount} filter${filterCount === 1 ? "" : "s"} on`);
    if (summary) summary.textContent = `${parts.join(" · ")} · ${sortOf(hcState.sort)[1].toLowerCase()}`;
    const empty = hcQuery("[data-hc-empty]");
    if (empty) empty.hidden = shown > 0;
    const clear = hcQuery("[data-hc-clear]");
    if (clear) clear.disabled = atDefaultView() && !hcState.issues.size && !hcState.subs.size && !hcState.statuses.size && !hcState.quality.size && !hcState.disc.size && !hcState.final.size && !hcState.adj.size; // greyed out at the default view
    renderMsPanels(rangeClaims);
    refreshIcons();
    if (historyDrawer?.classList.contains("is-open")) markIssueOverflow();
    const list = hcQuery("[data-hc-list]");
    if (list) list.scrollTop = 0;
  }
  historyBody?.addEventListener("click", (e) => {
    const toggle = e.target.closest("[data-hc-ms-toggle]");
    if (toggle) {
      const ms = toggle.closest("[data-hc-ms]");
      const open = !ms.classList.contains("is-open");
      closeAllMs(ms);
      setMsOpen(ms, open);
      return;
    }
    const opt = e.target.closest("[data-hc-ms-opt]");
    const modeBtn = e.target.closest("[data-hc-mode-btn]");
    const sortOpt = e.target.closest("[data-hc-sort-opt]");
    if (sortOpt) {
      hcState.sort = sortOpt.dataset.hcSortOpt;
      closeAllMs();
    } else if (e.target.closest("[data-hc-wk-clear]")) {
      hcState.weeks.clear();
    } else if (opt) {
      const set = hcState[opt.dataset.hcMsOpt];
      const v = opt.dataset.value;
      set.has(v) ? set.delete(v) : set.add(v);
      if (opt.dataset.hcMsOpt === "years") { // weeks follow the benefit years: drop weeks of years no longer picked
        [...hcState.weeks].forEach((w) => { const c = CLAIM_HISTORY.claims.find((x) => x.week === w); if (!hcState.years.has(c?.by)) hcState.weeks.delete(w); });
      }
      if (opt.dataset.hcMsOpt === "issues") { // drop sub-issues that no longer belong to a picked issue type
        const allowed = subsForIssues();
        [...hcState.subs].forEach((s) => { if (!allowed.includes(s)) hcState.subs.delete(s); });
        if (hcState.issues.size < 2) hcState.mode = "any";
      }
    } else if (modeBtn) {
      hcState.mode = modeBtn.dataset.hcModeBtn;
    } else if (e.target.closest("[data-hc-clear]")) {
      hcState.mode = "any";
      ["years", "weeks", "issues", "subs", "statuses", "quality", "disc", "final", "adj"].forEach((k) => hcState[k].clear());
      HC_DEFAULT_YEARS.forEach((y) => hcState.years.add(y)); // back to the default view: current benefit year + its latest 5 weeks
      HC_DEFAULT_WEEKS.forEach((w) => hcState.weeks.add(w));
      closeAllMs();
    } else return;
    applyClaimFilter();
  });
  // Issues line: one line with "…"; when it is cut off, a More button opens the full list and Less closes it (client, 2026-10-26)
  function markIssueOverflow() {
    hcQuery("[data-hc-list]")?.querySelectorAll(":scope > .hw-row:not([hidden])").forEach((row) => {
      const line = row.querySelector(".hw-issues"), btn = row.querySelector("[data-hw-more]");
      if (!line || !btn) return;
      const open = row.classList.contains("is-issues-open");
      btn.hidden = !open && line.scrollWidth <= line.clientWidth + 1;
    });
  }
  window.ciMarkIssueOverflow = markIssueOverflow;
  window.addEventListener("resize", () => { if (historyDrawer?.classList.contains("is-open")) markIssueOverflow(); });
  historyBody?.addEventListener("click", (e) => {
    const more = e.target.closest("[data-hw-more]");
    if (!more) return;
    const row = more.closest(".hw-row");
    const open = !row.classList.contains("is-issues-open");
    row.classList.toggle("is-issues-open", open);
    more.setAttribute("aria-expanded", String(open));
    more.innerHTML = `${open ? "Less" : "More"} <i data-lucide="${open ? "chevron-up" : "chevron-down"}"></i>`;
    refreshIcons();
  });
  // a click anywhere outside a dropdown (or Escape) closes it; composedPath() because a picked option is re-rendered (detached) by then
  document.addEventListener("click", (e) => { if (!e.composedPath().some((el) => el.dataset?.hcMs)) closeAllMs(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAllMs(); });
  applyClaimFilter();
  // Each history section collapses / expands with a labelled button on the right of its header
  historyBody?.addEventListener("click", (e) => {
    const rowToggle = e.target.closest("[data-hh-toggle]");
    if (rowToggle) {
      const item = rowToggle.closest("[data-hh-item]");
      const open = rowToggle.getAttribute("aria-expanded") !== "true";
      rowToggle.setAttribute("aria-expanded", String(open));
      item.classList.toggle("is-open", open);
      item.querySelector(".hh-detail").hidden = !open;
      return;
    }
    const btn = e.target.closest("[data-hs-toggle]");
    if (!btn) return;
    const section = btn.closest(".history-section");
    const name = btn.dataset.hsName || "section";
    const collapsed = btn.getAttribute("aria-expanded") === "true";
    section.classList.toggle("is-collapsed", collapsed);
    btn.setAttribute("aria-expanded", String(!collapsed));
    btn.setAttribute("aria-label", `${collapsed ? "Expand" : "Collapse"} ${name}`);
    btn.title = btn.getAttribute("aria-label");
    btn.innerHTML = `<i data-lucide="${collapsed ? "chevron-down" : "chevron-up"}"></i>`;
    refreshIcons();
  });
  refreshIcons();
  // A previous claim opened from History (new tab): view only, decision area hidden
  const previousClaimWeek = new URLSearchParams(location.search).get("previousClaim");
  if (previousClaimWeek) {
    document.body.classList.add("is-history-view");
    document.title = `Previous claim, week ending ${previousClaimWeek} | DecisionInsights`;
    const banner = document.querySelector("[data-history-view-banner]");
    if (banner) {
      banner.innerHTML = '<i data-lucide="eye"></i><span></span>';
      banner.querySelector("span").textContent = `Previous claim · Week ending ${previousClaimWeek} · View only. Close this tab to return to the current adjudication.`;
      banner.hidden = false;
      refreshIcons();
    }
  }

  // Claim Summary › Attention Required: claim flags (the right-rail Flags widget was removed)
  // Compact rows: resolve checkbox · severity icon · title · severity badge · chevron (opens the full text).
  // Resolve opens a POP-UP (client 2026-10-16: the inline note was cramped and its "0 / 200" counter wrapped): flag context, a roomy
  // optional note, "No resolution needed", Cancel / Resolve. The row shows "Resolving…" while the pop-up is open.
  // Resolve with a note (or none) = resolved flag: tick icon, not struck out, checkbox disabled.
  // Resolve with "No resolution needed" ticked = struck-out flag with an x icon, checkbox disabled (stored as `cancelled`).
  // Cancel (or Esc / backdrop) only closes the pop-up; the flag stays as it was. Done items move to the bottom; the header count shows only open items.
  const CLAIM_FLAGS = [
    { id: "date", level: "medium", title: "Date discrepancy", text: "Claimant stated the ER visit was on 08/03, but the Hospital Discharge Summary lists admission on 08/04." },
    { id: "availability", level: "medium", title: "Availability not verified", text: "Availability after discharge on 08/05 is supported only by the claimant's statement. No employer schedule was provided to confirm shifts offered." },
    { id: "employer", level: "low", title: "Unsigned employer response", text: "The employer response received 08/07 states no suitable work was offered, but it has no signature or reference number." },
    { id: "childcare", level: "high", title: "Childcare evidence not collected", text: "The claimant reported childcare responsibilities during the week, but no childcare evidence has been collected. Availability for the full week cannot be confirmed without it." },
  ];
  const ATTN_LEVELS = {
    high: { label: "High", icon: "octagon-alert", rank: 0 },
    medium: { label: "Medium", icon: "triangle-alert", rank: 1 },
    low: { label: "Low", icon: "info", rank: 2 },
  };
  const ATTN_NOTE_MAX = 200;
  (function setupAttention() {
    const list = document.querySelector("[data-ds-attn-list]");
    if (!list) return;
    const state = new Map(CLAIM_FLAGS.map((f) => [f.id, { resolved: false, cancelled: false, resolving: false, open: false, note: "", noResolution: false, at: "" }]));
    const render = () => {
      const items = CLAIM_FLAGS.map((f, i) => ({ ...f, i, ...state.get(f.id) }))
        .sort((a, b) => (a.resolved || a.cancelled) - (b.resolved || b.cancelled) || ATTN_LEVELS[a.level].rank - ATTN_LEVELS[b.level].rank || a.i - b.i);
      list.innerHTML = items.map((f) => {
        const lv = ATTN_LEVELS[f.level];
        const action = f.cancelled ? "No resolution needed" : f.resolved ? "Resolved" : "Mark as resolved";
        const showDetail = f.open;
        return `<li class="ds-attn-item ${f.level}${f.resolved ? " is-resolved" : ""}${f.cancelled ? " is-cancelled" : ""}${f.resolving ? " is-resolving" : ""}${showDetail ? " is-open" : ""}" data-attn-id="${f.id}">
          <div class="ds-attn-row">
            <span class="ds-attn-name"><button class="ds-attn-title" type="button" aria-expanded="${showDetail}" data-attn-toggle>${escapeHtml(f.title)}</button><span class="ds-sev" title="Severity: ${lv.label}">${lv.label}</span></span>
            <button class="ds-resolve" type="button" role="checkbox" aria-checked="${f.resolved ? "true" : f.resolving ? "mixed" : "false"}" title="${f.cancelled || f.resolved ? action : "Review this flag and mark it resolved (add an optional note, or choose No resolution needed)"}" aria-label="${action}: ${escapeHtml(f.title)}"${f.cancelled || f.resolved ? " disabled aria-disabled=\"true\"" : ""} data-attn-resolve><i data-lucide="${f.cancelled ? "circle-slash" : "circle-check"}"></i><span>${f.cancelled ? "No action needed" : f.resolved ? "Resolved" : f.resolving ? "Resolving…" : "Resolve"}</span></button>
          </div>
          <div class="ds-attn-detail"${showDetail ? "" : " hidden"}>
            <p>${escapeHtml(f.text)}</p>
            ${f.resolved || f.cancelled ? `<div class="ds-resolution${f.cancelled ? " is-cancelled" : ""}">
              <div class="ds-resolution-head">
                <strong><i data-lucide="${f.cancelled ? "circle-x" : "circle-check"}"></i> ${f.cancelled ? "No resolution needed" : "Resolution note"}</strong>
                <time>${escapeHtml(f.at)}</time>
                <span class="note-avatar" title="${f.cancelled ? "Marked no resolution needed" : "Resolved"} by Sarah Johnson" aria-label="${f.cancelled ? "Marked no resolution needed" : "Resolved"} by Sarah Johnson">SJ</span>
              </div>
              ${f.cancelled ? `<p class="ds-resolution-none">Marked as no resolution needed.</p>` : f.note ? `<p>${escapeHtml(f.note)}</p>` : `<p class="ds-resolution-none">Resolved without a note.</p>`}
            </div>` : ""}
          </div>
        </li>`;
      }).join("");
      const open = items.filter((f) => !f.resolved && !f.cancelled).length;
      const count = document.querySelector("[data-ds-attn-count]");
      if (count) {
        count.textContent = String(open);
        count.classList.toggle("red", open > 0);
        count.classList.toggle("green", open === 0);
        count.title = `${open} open · ${items.filter((f) => f.resolved).length} resolved · ${items.filter((f) => f.cancelled).length} no resolution needed`;
      }
      // Overall readiness stats: Adjudicator attention = open items, Blockers = open High + Medium
      const blockers = items.filter((f) => !f.resolved && !f.cancelled && f.level !== "low").length;
      [["[data-ds-attn-stat]", open], ["[data-ds-blocker-stat]", blockers]].forEach(([sel, n]) => {
        const dd = document.querySelector(sel);
        if (!dd) return;
        dd.textContent = `${n} ${n === 1 ? "item" : "items"}`;
        dd.classList.toggle("gap", n > 0);
        dd.classList.toggle("ok", n === 0);
      });
      refreshIcons();
    };
    const stamp = () => new Date().toLocaleString("en-US", { month: "2-digit", day: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
    // Resolve: with "No resolution needed" ticked the flag is struck out with an x; otherwise it is resolved (tick) with the typed note, if any.
    const save = (id, noResolution, note) => {
      Object.assign(state.get(id), { resolved: !noResolution, cancelled: noResolution, resolving: false, open: false, note: noResolution ? "" : note, noResolution, at: stamp() });
      render();
    };
    // Resolve POPOVER (user 2026-10-16: not a centred dialog): the app's confirmation-popover card (.ci-popover: eyebrow, arrow,
    // slate action strip) anchored to the row's Resolve button, opening below it (above when there is no room) and following it on
    // scroll. Roomy note with the counter on its own line, "No resolution needed", Cancel / Resolve. Esc or a click outside cancels.
    const pop = document.createElement("div");
    pop.className = "ci-popover attn-pop";
    pop.hidden = true;
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Resolve flag");
    pop.innerHTML = `<span class="ci-pop-arrow" aria-hidden="true"></span>
      <div class="ci-pop-body"><span class="ci-pop-icon"><i data-lucide="circle-check"></i></span><div class="ci-pop-copy"><span class="ci-pop-eyebrow">Resolve flag</span><p class="ci-pop-msg" data-attn-p-title></p></div></div>
      <p class="attn-pop-text" data-attn-p-text></p>
      <div class="attn-pop-form">
        <label class="attn-pop-label" for="attn-p-note">Resolution Note <span>Optional</span></label>
        <textarea id="attn-p-note" rows="3" maxlength="${ATTN_NOTE_MAX}" placeholder="e.g. Add text here..." data-attn-p-note></textarea>
        <div class="attn-pop-meta"><label class="ds-noreq"><input type="checkbox" data-attn-p-noreq> No resolution needed</label><span data-attn-p-count>0 / ${ATTN_NOTE_MAX}</span></div>
      </div>
      <div class="ci-pop-actions"><button type="button" class="ci-pop-btn cancel" data-attn-p-cancel>Cancel</button><button type="button" class="ci-pop-btn ok" data-attn-p-save><span data-attn-p-save-label>Resolve</span></button></div>`;
    document.body.appendChild(pop);
    const pq = (sel) => pop.querySelector(sel);
    const noteEl = pq("[data-attn-p-note]");
    const noReqEl = pq("[data-attn-p-noreq]");
    let popId = null;
    const popAnchor = () => (popId ? list.querySelector(`[data-attn-id="${popId}"] [data-attn-resolve]`) : null); // re-queried: render() replaces the rows
    const syncPop = () => {
      noteEl.disabled = noReqEl.checked;
      pq("[data-attn-p-count]").textContent = `${noteEl.value.length} / ${ATTN_NOTE_MAX}`;
      pq("[data-attn-p-save-label]").textContent = noReqEl.checked ? "Mark no resolution needed" : "Resolve";
    };
    const placePop = () => {
      const anchor = popAnchor();
      if (!anchor || anchor.offsetParent === null) { closePop(false); return; }
      const r = anchor.getBoundingClientRect();
      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      const w = pop.offsetWidth, h = pop.offsetHeight, gap = 10;
      const below = r.bottom + gap + h <= vh - 8 || r.top - h - gap < 70; // a form reads downward: below unless it doesn't fit
      const top = below ? r.bottom + gap : r.top - h - gap;
      const left = Math.min(Math.max(8, r.right - w + 18), vw - w - 8); // right-aligned to the button, the row sits near the card's right edge
      pop.style.top = `${Math.round(Math.max(8, Math.min(top, vh - h - 8)))}px`;
      pop.style.left = `${Math.round(left)}px`;
      pop.classList.toggle("is-below", below);
      pop.style.setProperty("--arrow-x", `${Math.round(Math.min(Math.max(16, r.left + r.width / 2 - left), w - 16))}px`);
    };
    // Cancel / Esc / click outside / the Resolve button again: with something entered, ask first (same "Clear everything you
    // entered?" confirm as the reflection workspace Cancel), anchored on this popover's Cancel button; nothing entered = close at once
    const popHasInput = () => noteEl.value.trim() !== "" || noReqEl.checked;
    let popConfirming = false;
    const cancelPop = () => {
      if (!popHasInput()) { closePop(false); return; }
      if (popConfirming) return;
      popConfirming = true;
      popoverConfirm(pq("[data-attn-p-cancel]"), { message: "Are you sure you want to cancel? Everything you entered will be cleared.", short: "Clear everything you entered?", tone: "danger", icon: "rotate-ccw" })
        .then((ok) => { popConfirming = false; if (ok) closePop(false); else if (popId) noteEl.focus({ preventScroll: true }); });
    };
    const onPopOutside = (e) => {
      if (popConfirming || e.target.closest?.("[data-confirm-popover]")) return; // the confirm popover handles its own clicks
      if (!pop.contains(e.target) && !popAnchor()?.contains(e.target)) cancelPop();
    };
    const onPopKey = (e) => {
      if (e.key === "Escape" && !popConfirming) { e.preventDefault(); e.stopPropagation(); cancelPop(); } // while confirming, Esc belongs to the confirm
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && pop.contains(e.target)) { e.preventDefault(); closePop(true); }
    };
    const openPop = (id) => {
      if (popId) closePop(false);
      const f = CLAIM_FLAGS.find((x) => x.id === id);
      popId = id;
      state.get(id).resolving = true;
      render();
      pq("[data-attn-p-title]").textContent = f.title;
      pq("[data-attn-p-text]").textContent = f.text; // the flag description, so the reader knows what they are resolving
      noteEl.value = "";
      noReqEl.checked = false;
      syncPop();
      pop.hidden = false;
      refreshIcons();
      placePop();
      noteEl.focus({ preventScroll: true });
      document.addEventListener("pointerdown", onPopOutside, true);
      document.addEventListener("keydown", onPopKey, true);
      window.addEventListener("scroll", placePop, true);
      window.addEventListener("resize", placePop);
    };
    function closePop(saved) {
      if (popId === null) return;
      const id = popId;
      popId = null;
      pop.hidden = true;
      document.removeEventListener("pointerdown", onPopOutside, true);
      document.removeEventListener("keydown", onPopKey, true);
      window.removeEventListener("scroll", placePop, true);
      window.removeEventListener("resize", placePop);
      if (saved) save(id, noReqEl.checked, noteEl.value.trim());
      else { state.get(id).resolving = false; render(); }
      list.querySelector(`[data-attn-id="${id}"] [data-attn-resolve]`)?.focus({ preventScroll: true });
    }
    pop.addEventListener("click", (e) => {
      if (e.target.closest("[data-attn-p-cancel]")) cancelPop();
      else if (e.target.closest("[data-attn-p-save]")) closePop(true);
    });
    pop.addEventListener("input", syncPop);
    pop.addEventListener("change", () => { syncPop(); if (!noReqEl.checked) noteEl.focus(); });
    list.addEventListener("click", (e) => {
      const li = e.target.closest("[data-attn-id]");
      if (!li) return;
      const id = li.dataset.attnId;
      const s = state.get(id);
      if (e.target.closest("[data-attn-resolve]")) {
        if (s.resolved || s.cancelled) return; // done flags are locked (their button is disabled)
        if (popId === id) cancelPop(); else if (!popConfirming) openPop(id); // the same Resolve button toggles the popover
      } else if (e.target.closest("[data-attn-toggle]")) {
        s.open = !s.open;
        render();
      }
    });
    render();
  })();

  // Claim Summary › Adjudication Readiness: scales to any number of issues
  // - tiles keep their order (Able, Available, Work refusal) and are tinted by readiness
  // - one row visible by default, "Show all N issues" reveals the rest
  // - "Needs review only" filter
  (function setupReadiness() {
    const grid = document.querySelector("[data-ds-tiles]");
    if (!grid) return;
    const THRESHOLD = 80;
    const showAll = document.querySelector("[data-ds-show-all]");
    const reviewOnly = document.querySelector("[data-ds-review-only]");
    let expanded = false;
    const tiles = () => Array.from(grid.querySelectorAll(".ds-tile"));
    function perRow() {
      // columns that fit at the 230px minimum tile width; while the tab is hidden (width 0) show everything
      const width = grid.clientWidth;
      if (!width) return Infinity;
      const gap = parseFloat(getComputedStyle(grid).columnGap) || 12;
      return Math.max(1, Math.floor((width + gap) / (230 + gap)));
    }
    function layout() {
      const all = tiles();
      all.forEach((t) => {
        const r = Number(t.dataset.readiness);
        t.dataset.tone = r < 60 ? "low" : r < THRESHOLD ? "mid" : "high"; // matches the progress bar colour
      });
      const candidates = all.filter((t) => !reviewOnly?.checked || Number(t.dataset.readiness) < THRESHOLD);
      const limit = expanded ? Infinity : perRow();
      all.forEach((t) => { t.hidden = !candidates.includes(t) || candidates.indexOf(t) >= limit; });
      const extra = perRow() === Infinity ? 0 : candidates.length - perRow();
      if (showAll) {
        showAll.hidden = extra <= 0;
        showAll.setAttribute("aria-expanded", String(expanded));
        showAll.innerHTML = expanded
          ? '<span>Show fewer</span><i data-lucide="chevron-up"></i>'
          : `<span>Show all ${candidates.length} issues</span><span class="ds-more">+${extra}</span><i data-lucide="chevron-down"></i>`;
      }
      refreshIcons();
    }
    showAll?.addEventListener("click", () => { expanded = !expanded; layout(); });
    reviewOnly?.addEventListener("change", () => { expanded = false; layout(); });
    window.addEventListener("resize", layout);
    window.dsReadinessLayout = layout; // prototype hook (used when issues are added dynamically)
    layout();
  })();

  // Overview section: the summary is the default view; Conversation / Documents / Conclusion tabs sit in the header
  // and replace it. "Back to overview" returns to the summary. Tabs only show while the section is expanded.
  function showOverviewPanel(target) {
    document.querySelectorAll("[data-ov-tab]").forEach((t) => {
      const active = t.dataset.ovTab === target;
      t.classList.toggle("active", active);
      t.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll("[data-ov-panel]").forEach((panel) => {
      const active = panel.dataset.ovPanel === target;
      panel.classList.toggle("active", active);
      panel.hidden = !active;
    });
    if (target === "summary") requestAnimationFrame(() => window.dsReadinessLayout?.());
    refreshIcons();
  }
  document.querySelectorAll("[data-ov-tab]").forEach((tab) => {
    tab.addEventListener("click", () => showOverviewPanel(tab.dataset.ovTab));
  });
  document.querySelectorAll("[data-ov-back]").forEach((btn) => {
    btn.addEventListener("click", () => showOverviewPanel("summary"));
  });

  // Overview › Conversation: facts found in the conversation. Each claimant answer that produced facts has a "n facts found"
  // toggle; opening it lists the facts and highlights the supporting phrase. Chips filter by issue; Expand all opens every answer.
  // Runs for the Overview Conversation tab and for each issue's Conversation tab (those only carry that issue's facts and have no filter chips).
  document.querySelectorAll('[data-ov-panel="conversation"], [data-issue-panel="conversation"]').forEach(function setupConversationEvidence(panel) {
    const bar = panel.querySelector("[data-ev-toolbar]");
    if (!bar) return;
    const facts = [...panel.querySelectorAll(".ev-fact")];
    panel.querySelectorAll(".ev-src").forEach((src) => { if (!src.title) src.title = `Source: ${src.textContent.trim()}`; }); // icon-only chips keep their name as a tooltip
    const lines = [...panel.querySelectorAll(".transcript-line.user")].filter((l) => l.querySelector("[data-ev-note]"));
    const expandAll = bar.querySelector("[data-ev-expand-all]");
    const count = (issue) => facts.filter((f) => issue === "all" || f.dataset.evIssue === issue).length;
    bar.querySelectorAll("[data-ev-count]").forEach((el) => { el.textContent = String(count(el.dataset.evCount)); });
    bar.querySelector("[data-ev-summary]").textContent = `${facts.length} facts from ${lines.length} answers`;
    let filter = "all";
    function setOpen(line, open) {
      line.classList.toggle("ev-open", open);
      line.querySelector("[data-ev-toggle]").setAttribute("aria-expanded", String(open));
      line.querySelector(".ev-detail").hidden = !open;
    }
    function syncExpandAll() {
      const visible = lines.filter((l) => !l.classList.contains("is-dim"));
      const all = visible.length > 0 && visible.every((l) => l.classList.contains("ev-open"));
      expandAll.textContent = all ? "Collapse all" : "Expand all";
      expandAll.setAttribute("aria-pressed", String(all));
    }
    function apply() {
      panel.dataset.evFilter = filter;
      bar.querySelectorAll("[data-ev-filter]").forEach((b) => {
        const on = b.dataset.evFilter === filter;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      lines.forEach((l) => {
        const shown = [...l.querySelectorAll(".ev-fact")].filter((f) => filter === "all" || f.dataset.evIssue === filter);
        l.classList.toggle("is-dim", shown.length === 0);
        l.querySelectorAll("mark.ev").forEach((m) => m.classList.toggle("ev-muted", filter !== "all" && !m.classList.contains(`ev-${filter}`)));
      });
      syncExpandAll();
    }
    panel.addEventListener("click", (e) => {
      const t = e.target.closest("[data-ev-toggle]");
      if (!t) return;
      const line = t.closest(".transcript-line");
      setOpen(line, !line.classList.contains("ev-open"));
      syncExpandAll();
    });
    bar.addEventListener("click", (e) => {
      const chip = e.target.closest(".ev-chip"); // not [data-ev-filter]: the panel itself carries that attribute
      if (chip) { filter = filter === chip.dataset.evFilter && filter !== "all" ? "all" : chip.dataset.evFilter; apply(); return; }
      if (e.target.closest("[data-ev-expand-all]")) {
        const open = expandAll.getAttribute("aria-pressed") !== "true";
        lines.filter((l) => !l.classList.contains("is-dim")).forEach((l) => setOpen(l, open));
        syncExpandAll();
      }
    });
    apply();
    // Conversation tabs (Overview and each issue) open with every answer's facts expanded (button then reads "Collapse all")
    lines.forEach((l) => setOpen(l, true)); syncExpandAll();
  });

  // === Notes widget (right rail, under Reflection Questions): read-only feed of issue + decision notes ===
  const NOTE_TAGS = { general: "General", able: "Able To Work", available: "Available For Work", refusal: "Work Refusal", decision: "Decision" };
  const formatNoteStamp = (d) => d.toLocaleString("en-US", { month: "2-digit", day: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
  const claimNotes = []; // starts empty; filled from issue Notes tabs and Adjudicator Decision notes
  function renderNotes() {
    const feed = document.querySelector("[data-rail-notes-feed]");
    if (!feed) return;
    document.querySelector("[data-rail-notes-total]").textContent = String(claimNotes.length);
    feed.innerHTML = claimNotes.map((n) => `<li class="note-item" data-tag="${n.tag}">
        <div class="note-item-top"><span class="note-tag ${n.tag}">${NOTE_TAGS[n.tag]}</span><span class="note-time">${escapeHtml(n.at)}</span><span class="note-avatar" title="${escapeHtml(n.author)}" aria-label="Added by ${escapeHtml(n.author)}">${n.author.split(" ").map((w) => w[0]).join("")}</span></div>
        <p>${escapeHtml(n.text)}</p>
      </li>`).join("");
    feed.hidden = claimNotes.length === 0;
    document.querySelector("[data-rail-notes-empty]").hidden = claimNotes.length > 0;
    // Each issue's Notes tab keeps its own list
    document.querySelectorAll(".eligibility-section [data-issue-card]").forEach((card) => {
      const list = card.querySelector("[data-issue-notes-list]");
      const empty = card.querySelector(".notes-empty-mini");
      const own = claimNotes.filter((n) => n.tag === card.dataset.issue);
      if (list) list.innerHTML = own.map((n) => `<div class="note-row"><small><strong>${escapeHtml(n.author.toUpperCase())}</strong><span>${escapeHtml(n.at)}</span></small><span>${escapeHtml(n.text)}</span></div>`).join("");
      if (empty) empty.style.display = own.length ? "none" : "";
    });
    refreshIcons();
  }
  function addClaimNote(tag, text) {
    claimNotes.unshift({ tag, text, author: "Sarah Johnson", at: formatNoteStamp(new Date()) });
    renderNotes();
  }
  // Notes widget: create a note directly (always tagged General)
  (function setupRailNoteCompose() {
    const input = document.querySelector("[data-rail-note-input]");
    const add = document.querySelector("[data-rail-note-add]");
    if (!input || !add) return;
    const submit = () => {
      const val = input.value.trim();
      if (!val) { input.focus(); return; }
      addClaimNote("general", val);
      input.value = "";
      input.style.height = "";
      add.disabled = true;
      document.querySelector("[data-rail-notes-feed]")?.scrollTo({ top: 0 });
    };
    // one-line input that grows with the text (up to ~4 lines)
    const grow = () => { input.style.height = "auto"; input.style.height = `${Math.min(input.scrollHeight, 96)}px`; };
    input.addEventListener("input", () => { add.disabled = !input.value.trim(); grow(); });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } });
    add.addEventListener("click", submit);
  })();
  // Tooltips for the square chevron (collapse / expand) buttons: mirror each button's aria-label, which its handler keeps current
  (function syncCollapseTooltips() {
    const sync = (btn) => { const label = btn.getAttribute("aria-label"); if (label && btn.title !== label) btn.title = label; };
    document.querySelectorAll(".rail-collapse").forEach(sync);
    new MutationObserver((records) => records.forEach((r) => { if (r.target.matches?.(".rail-collapse")) sync(r.target); }))
      .observe(document.body, { attributes: true, attributeFilter: ["aria-label"], subtree: true });
  })();
  // Right-rail widgets with a collapse button: collapse to just the header
  document.querySelectorAll("[data-widget-collapse]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const widget = btn.closest(".rail-widget");
      const collapsed = !widget.classList.contains("is-collapsed");
      const name = btn.getAttribute("aria-label").replace(/^(Collapse|Expand) /, "");
      widget.classList.toggle("is-collapsed", collapsed);
      btn.setAttribute("aria-expanded", String(!collapsed));
      btn.setAttribute("aria-label", `${collapsed ? "Expand" : "Collapse"} ${name}`);
      btn.innerHTML = `<i data-lucide="${collapsed ? "chevron-down" : "chevron-up"}"></i>`;
      refreshIcons();
    }),
  );
  // Issue Notes tab: note shows in the issue's list and in the Notes widget
  document.querySelectorAll("[data-add-issue-note]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest("[data-issue-card]");
      const input = card?.querySelector("[data-issue-note-input]");
      const val = input?.value.trim();
      if (!val) { input?.focus(); return; }
      addClaimNote(card.dataset.issue, val);
      input.value = "";
    });
  });
  renderNotes();

  const fullSummaryModal = document.querySelector("[data-full-summary-modal]");
  document.querySelector("[data-open-full-summary]")?.addEventListener("click", () => {
    openModal(fullSummaryModal);
    fullSummaryModal?.querySelector(".rq-modal")?.focus({ preventScroll: true });
    refreshIcons();
  });

  const adjudicatorNotes = document.querySelector("[data-adjudicator-notes]");
  const charCount = document.querySelector("[data-decision-char-count]");
  const submitDecisionBtn = document.querySelector("[data-submit-decision-notes]");
  const notesList = document.querySelector("[data-notes-list]");
  const notesEmpty = document.querySelector("[data-notes-empty]");
  const notesTableHead = document.querySelector("[data-notes-table-head]");
  const notesCount = document.querySelector("[data-notes-count]");
  const notesTabCount = document.querySelector("[data-notes-tab-count]");
  const updateCharCount = () => {
    if (!adjudicatorNotes || !charCount) return;
    const len = adjudicatorNotes.value.length;
    charCount.textContent = `${len} / 2000 characters`;
  };
  const updateNotesCounts = () => {
    if (!notesList) return;
    const count = notesList.querySelectorAll(".note-row").length;
    if (notesCount) notesCount.textContent = `${count} ${count === 1 ? "note" : "notes"}`;
    if (notesTabCount) notesTabCount.textContent = String(count);
    if (notesTableHead) notesTableHead.hidden = count === 0;
    if (notesEmpty) notesEmpty.hidden = count !== 0;
    if (notesList) notesList.hidden = count === 0;
    if (count === 0 && notesList) notesList.innerHTML = "";
  };
  const formatNoteDate = (date) =>
    date.toLocaleString("en-US", {
      month: "2-digit",
      day: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  const addNoteRow = (text) => {
    if (!notesList) return;
    const row = document.createElement("div");
    row.className = "note-row";
    const dateStr = formatNoteDate(new Date());
    // Global notes: username + time + description (no dot)
    row.innerHTML = `<span class="note-date"><i data-lucide="calendar"></i> <strong>SARAH JOHNSON</strong> ${escapeHtml(dateStr)}</span><span class="note-text">${escapeHtml(text)}</span>`;
    notesList.prepend(row);
    updateNotesCounts();
    refreshIcons();
  };
  adjudicatorNotes?.addEventListener("input", updateCharCount);
  updateCharCount();
  updateNotesCounts();
  // Top notification slot (same one the reflection-question status uses): success (green) or warning (amber) message
  let decisionSubmitted = false;
  let decisionSubmitConfirmed = false;
  function showTopNotice(text, tone = "success", ms = 8000) {
    if (!bannerNotification || !notificationText) return;
    bannerNotification.classList.toggle("answered", tone === "success");
    bannerNotification.classList.toggle("warning", tone === "warning");
    const icon = bannerNotification.querySelector(".banner-notification-icon");
    if (icon) icon.innerHTML = `<i data-lucide="${tone === "success" ? "circle-check" : "triangle-alert"}"></i>`;
    notificationText.textContent = text;
    bannerNotification.hidden = false;
    bannerNotification.classList.add("highlight");
    refreshIcons();
    window.setTimeout(() => bannerNotification.classList.remove("highlight"), 3000);
    if (notificationTimer) window.clearTimeout(notificationTimer);
    notificationTimer = window.setTimeout(() => { bannerNotification.hidden = true; bannerNotification.classList.remove("highlight"); }, ms);
  }
  // Submit: needs a decision (Allow / Deny) on every issue; the claim note is optional. It saves the decision, adds the note
  // to the Notes widget and confirms in the top notification slot. After submitting, the decision controls are locked.
  submitDecisionBtn?.addEventListener("click", () => {
    if (!submitDecisionBtn || decisionSubmitted) return;
    const blocks = Array.from(document.querySelectorAll(".decision-issues [data-issue-card]"));
    const titleOf = (b) => b.querySelector(".decision-ai strong")?.textContent.trim() || "Issue";
    const pending = blocks.filter((b) => !b.dataset.issueSubmitted);
    if (pending.length) {
      showTopNotice(pending.length === blocks.length
        ? "No decisions yet. Submit each issue's decision before completing."
        : `${pending.map(titleOf).join(", ")} ${pending.length === 1 ? "is" : "are"} still pending. Submit ${pending.length === 1 ? "its" : "their"} decision before completing.`, "warning");
      const first = pending[0];
      if (first.querySelector("[data-issue-toggle]")?.getAttribute("aria-expanded") !== "true") first.querySelector("[data-issue-toggle]")?.click();
      first.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }
    // every issue is decided: ask before saving
    if (!decisionSubmitConfirmed) {
      confirmAction({ message: "Are you sure you want to complete this decision?", icon: "circle-check-big" }).then((ok) => { if (ok) { decisionSubmitConfirmed = true; submitDecisionBtn.click(); } });
      return;
    }
    decisionSubmitConfirmed = false;
    const val = adjudicatorNotes ? adjudicatorNotes.value.trim() : "";
    if (val) { addNoteRow(val); addClaimNote("decision", val); }
    const outcomes = blocks.map((b) => ({ issue: titleOf(b), decision: b.dataset.decision }));
    const allowed = outcomes.filter((o) => o.decision === "Allow").length;
    const denied = outcomes.filter((o) => o.decision === "Deny").length;
    const cleared = outcomes.filter((o) => o.decision === "Clear").length;
    window.savedDecision = { at: new Date().toISOString(), outcomes, note: val }; // prototype hook: what the backend would receive
    decisionSubmitted = true;
    if (adjudicatorNotes) { adjudicatorNotes.value = ""; updateCharCount(); }
    submitDecisionBtn.innerHTML = '<i data-lucide="circle-check-big"></i> Completed';
    if (charCount) charCount.textContent = "0 / 2000 characters • Saved";
    updateAdjudicationLock(); // locks the controls (decisionSubmitted)
    document.querySelector("[data-rq-decision-audit]")?.setAttribute("hidden", ""); // the reflection-question audit line (e.g. "Proceeded without reflection questions") gives way to the success message
    // the notification lists what was submitted for each issue (user, 2026-10-22)
    const perIssue = blocks.map((b) => {
      const d = b.dataset.decision;
      return `${titleOf(b)}: ${d === "Allow" ? "Allowed" : d === "Deny" ? "Denied" : "Cleared"}${b.__submitted?.override ? " (override)" : ""}`;
    }).join(" · ");
    showTopNotice(`Decision completed — ${perIssue}${val ? ". Adjudicator note added to the claim." : "."}`, "success", 12000);
    refreshIcons();
  });

  // === Reflection Questions — Business Workflow (Review / Send / Response) ===
  const rqQuestionList = document.querySelector("[data-rq-question-list]");
  const widgetList = document.querySelector("[data-widget-question-list]");
  // Rail widget: per-question delivery state next to the origin badge.
  //   sent     -> "Sent" (awaiting the claimant's reply)
  //   answered -> "Answered" (claimant replied / answered on the call); the answer itself is not shown here
  // After a send only the sent questions stay listed; unsent drafts are hidden.
  const WIDGET_STATES = {
    sent: { label: "Sent", icon: "send", ico: "clock" },
    answered: { label: "Answered", icon: "check", ico: "circle-check" },
  };
  const widgetQuestionEl = (q) => widgetList ? Array.from(widgetList.querySelectorAll("[data-widget-question]")).find((el) => el.getAttribute("data-widget-question") === q) : null;
  const visibleWidgetQuestions = () => widgetList ? widgetList.querySelectorAll("[data-widget-question]:not([hidden])") : [];
  function setWidgetState(el, state, info = {}) {
    if (!el || !WIDGET_STATES[state]) return;
    const cfg = WIDGET_STATES[state];
    el.hidden = false;
    el.dataset.state = state;
    el.classList.remove("is-faded");
    el.style.opacity = "";
    el.style.pointerEvents = "";
    // leading icon follows the state (awaiting = clock, answered = tick)
    const lead = el.querySelector(":scope > svg, :scope > i");
    if (lead) {
      const ico = document.createElement("i");
      ico.setAttribute("data-lucide", cfg.ico);
      lead.replaceWith(ico);
    }
    const meta = el.querySelector(".rq-meta");
    if (meta) {
      meta.querySelector(".rq-state-badge")?.remove();
      const badge = document.createElement("span");
      badge.className = `rq-state-badge ${state}`;
      badge.innerHTML = `<i data-lucide="${cfg.icon}"></i>${cfg.label}`;
      // answered: the answer is kept on the item and shown in a popover on hover (user, 2026-10-26), so no native tooltip
      if (state === "answered" && info.answer) {
        el.dataset.answer = info.answer;
        el.dataset.answerBy = info.by || "";
        el.dataset.answerAt = info.at || "";
        el.dataset.answerSource = info.source || "";
        el.dataset.answerDocs = JSON.stringify(info.docs || []); // documents the claimant uploaded with this answer (names)
        badge.tabIndex = 0;
        badge.setAttribute("data-rq-answer-pop", "");
        badge.setAttribute("role", "button");
        badge.setAttribute("aria-label", "Answered — view the answer");
        badge.insertAdjacentHTML("beforeend", '<i data-lucide="eye" class="rq-view-ico" aria-hidden="true"></i>');
      } else if (info.title) badge.title = info.title;
      meta.appendChild(badge);
    }
    refreshIcons();
  }
  const widgetEmpty = document.querySelector("[data-widget-empty]");
  const reviewBtn = document.querySelector("[data-open-rq]");
  const rqAiCount = document.querySelector("[data-rq-ai-count]");
  const rqAdjCount = document.querySelector("[data-rq-adjudicator-count]");
  const sentModal = document.querySelector("[data-sent-questions-modal]");
  const sentList = document.querySelector("[data-sent-questions-list]");
  const sentEmpty = document.querySelector("[data-sent-empty]");
  const answeredModal = document.querySelector("[data-answered-questions-modal]");
  const answeredList = document.querySelector("[data-answered-questions-list]");
  const answeredEmpty = document.querySelector("[data-answered-empty]");
  const bannerStatus = document.querySelector("[data-banner-status]");
  const bannerNotification = document.querySelector("[data-status-notification]");
  const notificationText = bannerNotification?.querySelector("[data-notification-text]");
  // business UI elements
  const rqModalBusiness = document.querySelector("[data-rq-modal-business]");
  const rqToolbarNote = document.querySelector("[data-rq-toolbar-note]");
  const rqBusinessLimit = document.querySelector("[data-rq-business-limit]");
  const widgetBadge = document.querySelector("[data-rq-widget-badge]");
  const widgetStatus = document.querySelector("[data-rq-widget-status]");
  const widgetStatusText = document.querySelector("[data-rq-widget-status-text]");
  const widgetAudit = document.querySelector("[data-rq-widget-audit]");
  const widgetAuditText = document.querySelector("[data-rq-widget-audit-text]");
  const rqBusinessBadge = widgetBadge; // alias
  const rqActionSelector = document.querySelector("[data-rq-action-selector]");
  const rqHandleExtra = document.querySelector("[data-rq-handle-extra]");
  const rqHandleNotes = document.querySelector("[data-rq-handle-notes]");
  const rqPrimaryBtn = document.querySelector("[data-send-rq]");
  const rqPrimaryLabel = document.querySelector("[data-rq-primary-label]");
  const responseCard = document.querySelector("[data-response-rq-card]");
  const responseList = document.querySelector("[data-response-rq-list]");
  const responseEmpty = document.querySelector("[data-response-rq-empty]");
  const responseProceeded = document.querySelector("[data-response-proceeded]");
  const responseCount = document.querySelector("[data-response-count]");
  const responseStatus = document.querySelector("[data-response-status]");
  const responseTitle = document.querySelector("[data-response-title]");
  const responseBody = document.querySelector("[data-response-rq-body]");
  const adjudicationLock = document.querySelector("[data-adjudication-lock]");
  const adjudicationLockText = document.querySelector("[data-adjudication-lock-text]");
  const rqDecisionAudit = document.querySelector("[data-rq-decision-audit]");
  const rqDecisionAuditText = document.querySelector("[data-rq-decision-audit-text]");

  const statusConfig = {
    open: { label: "Open", icon: "circle-dot", pill: "neutral", notify: "" },
    sent: { label: "Awaiting Response", icon: "clock-3", pill: "sent", notify: "" },
    "deadline-expired": { label: "Deadline Expired", icon: "clock-alert", pill: "deadline-expired", notify: "" },
    answered: { label: "Response Received", icon: "circle-check", pill: "answered", notify: "" },
    handled: { label: "Answered on Call", icon: "phone", pill: "handled", notify: "" },
    proceeded: { label: "Proceed Without Questions", icon: "forward", pill: "neutral", notify: "" },
    closed: { label: "Closed — No Response", icon: "circle-slash", pill: "neutral", notify: "" },
  };
  let notificationTimer = null;
  let currentRound = 1;
  const maxRounds = 2;
  let completedRounds = 0;
  const roundHistory = { 1: { sent: [], answered: [] }, 2: { sent: [], answered: [] } };
  let rqBusinessStatus = 'need-review'; // need-review | no-questions | sent | received | handled | proceeded | deadline-expired
  let selectedRqAction = 'send';
  let rqModeChosen = false; // false = the card shows just the question list (nothing picked in the dropdown yet)
  let rqModeCollapsed = false; // the chevron hides the option rows but keeps the question list
  let adjudicatorAuditLog = [];
  const RQ_EXPIRY_MS = 48 * 60 * 60 * 1000; // reflection question expiry: 2 business days (48 hours); keep configurable for development
  const RESPONSE_DEADLINE_MS = RQ_EXPIRY_MS; // Send to Claimant: response due 48h after sending (this value is also what the claimant side shows as "Reply by")
  const CALL_WINDOW_BUSINESS_DAYS = 2; // Call Claimant: call-back window = 2 full business days, worked out by the system (no expiry fields since 2026-10-22). Configurable in the backend when this goes to development.
  // Deadline after n FULL business days counted from midnight (12 AM tonight), skipping Saturday and Sunday:
  // e.g. on Thursday 10/15 -> Friday + Monday -> Tuesday 10/20, 12:00 AM. (Public holidays are not handled.)
  function businessDaysDeadline(n = CALL_WINDOW_BUSINESS_DAYS, from = new Date()) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1); // next 12 AM
    let counted = 0;
    while (counted < n) {
      const day = d.getDay();
      if (day !== 0 && day !== 6) counted++;
      d.setDate(d.getDate() + 1);
    }
    return d.getTime();
  }
  const MAX_CALL_ATTEMPTS = 2; // Handle Independently: unanswered-call attempts allowed per request (client default: 2). Will be configurable when this goes to development.
  let deadlineTimer = null;
  let currentDeadline = null;
  let sentAtStr = "";
  // Handle Independently contact log: { type: 'call' | 'email', outcome, note, at }
  const contactLog = [];
  let callWindowEnd = null;
  let callOutcome = "";
  const followupPool = [
    "Please confirm the exact time you were discharged on 08/05?",
    "Was any light-duty work offered after clearance?",
    "Can you provide additional documentation for the ER visit?",
  ];
  let followupGeneratedCount = 0;

  function getRoundDateStr() {
    return new Date().toLocaleString("en-US", { month: "2-digit", day: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
  }
  function pushAudit(action, detail) {
    const at = getRoundDateStr();
    adjudicatorAuditLog.push({ action, detail, at });
    updateAuditDisplays();
  }
  function updateAuditDisplays() {
    if (!adjudicatorAuditLog.length) {
      if (widgetAudit) widgetAudit.hidden = true;
      if (rqDecisionAudit) rqDecisionAudit.hidden = true;
      return;
    }
    const last = adjudicatorAuditLog[adjudicatorAuditLog.length - 1];
    // Notification shows a short message per reflection-question action + date/time (details stay in the audit log)
    const AUDIT_NOTICE = {
      "Send to Claimant": "Reflection questions sent to claimant",
      "Call Claimant — Answered on behalf": "Reflection questions answered on a call with the claimant",
      "Proceed Without Reflection Questions": "Proceeded without reflection questions",
      "Response Received": "Reflection question response received",
      "Deadline expired": "Reflection question deadline expired",
      "AI generated follow-up": "Follow-up reflection questions generated",
      "Request closed": "Reflection question request closed without response",
      "Call Claimant — No contact": "Claimant not reached by phone — closed to decision",
    };
    const text = `${AUDIT_NOTICE[last.action] || last.action} • ${last.at}`;
    if (widgetAudit && widgetAuditText) { widgetAudit.hidden = false; widgetAuditText.textContent = text; }
    if (rqDecisionAudit && rqDecisionAuditText && !decisionSubmitted) { rqDecisionAudit.hidden = false; rqDecisionAuditText.textContent = text; } // once the decision is submitted the success message is the only notice
  }
  function setBannerStatus(key, { notify = true } = {}) {
    const cfg = statusConfig[key];
    if (!cfg || !bannerStatus) return;
    const shouldNotify = notify && cfg.notify;
    bannerStatus.dataset.status = key;
    bannerStatus.className = `pill banner-status-pill ${cfg.pill} ${key === "sent" || key === "answered" ? "pulse" : ""}`.trim();
    bannerStatus.innerHTML = `<i data-lucide="${cfg.icon}"></i> ${cfg.label}`;
    bannerStatus.removeAttribute("title"); bannerStatus.removeAttribute("role"); bannerStatus.removeAttribute("tabindex"); bannerStatus.removeAttribute("aria-label");
    bannerStatus.style.cursor = "default";
    refreshIcons();
    bannerStatus.classList.remove("pulse"); void bannerStatus.offsetWidth;
    if (key !== "open") bannerStatus.classList.add("pulse");
    window.setTimeout(() => bannerStatus.classList.remove("pulse"), 1400);
    if (shouldNotify && bannerNotification && notificationText) {
      const isAnswered = key === "answered";
      bannerNotification.classList.toggle("answered", isAnswered);
      bannerNotification.classList.remove("warning");
      const bellIcon = bannerNotification.querySelector(".banner-notification-icon");
      if (bellIcon) bellIcon.innerHTML = '<i data-lucide="bell-ring"></i>';
      notificationText.textContent = cfg.notify;
      bannerNotification.hidden = false; bannerNotification.classList.add("highlight"); refreshIcons();
      window.setTimeout(() => bannerNotification.classList.remove("highlight"), 3000);
      if (notificationTimer) window.clearTimeout(notificationTimer);
      notificationTimer = window.setTimeout(() => { bannerNotification.hidden = true; bannerNotification.classList.remove("highlight"); }, 6000);
    }
  }
  // View Responses (user, 2026-11-03): once the claimant answered (Send to Claimant) or the answers were recorded on a call,
  // the Decision header shows a View Responses button; the responses card shows only when it is clicked. A new claimant
  // reply highlights the button until the adjudicator has viewed the responses (the status label was dropped).
  let responsesOpen = false;
  let responsesSeen = true;
  const canViewResponses = () => ["received", "handled"].includes(rqBusinessStatus) && Object.values(roundHistory).some((r) => r.answered.length > 0);
  function syncViewResponses() {
    const can = canViewResponses();
    if (!can) responsesOpen = false;
    const btn = document.querySelector("[data-view-responses]");
    const isNew = rqBusinessStatus === "received" && !responsesSeen;
    if (btn) {
      btn.hidden = !can;
      btn.setAttribute("aria-expanded", String(responsesOpen));
      btn.querySelector("span").textContent = responsesOpen ? "Hide Responses" : "View Responses";
      btn.classList.toggle("is-new", isNew);
      btn.title = isNew ? "New claimant response received" : "";
      if (isNew) btn.setAttribute("aria-label", "View Responses, new claimant response"); else btn.removeAttribute("aria-label");
    }
    const rqCardEl = document.querySelector("[data-rq-flow-card]");
    if (rqCardEl && can) rqCardEl.hidden = !responsesOpen;
  }
  function updateBusinessStatus(status) {
    const previousStatus = rqBusinessStatus;
    rqBusinessStatus = status;
    if (status === "received" && previousStatus !== "received") { responsesSeen = false; responsesOpen = false; }
    // Once the reflection step is done (claimant answered, answered on a call, skipped, or closed) the card leaves the
    // Decision panel; the answers stay in the right-side Reflection Questions widget, shown on hover (user, 2026-10-26).
    // With answers in, View Responses in the Decision header brings the card back on demand (syncViewResponses).
    const rqDone = ["received", "handled", "proceeded", "closed"].includes(status);
    const rqCardEl = document.querySelector("[data-rq-flow-card]");
    if (rqCardEl) rqCardEl.hidden = rqDone;
    syncViewResponses();
    const rqRailLink = document.querySelector("[data-open-rq]");
    if (rqRailLink) rqRailLink.hidden = rqDone;
    // ...and the widget's footer shows how the adjudicator proceeded instead of the Review link (user, 2026-10-26)
    const outcome = document.querySelector("[data-rq-outcome]");
    if (outcome) {
      const missedCalls = contactLog.filter((c) => c.type === "call" && c.outcome === "no-answer").length;
      // one row (user, 2026-10-26): "How we proceeded" on the left, the method on the right; no time, no icon
      const how = {
        received: "Sent to claimant",
        handled: "Called claimant",
        proceeded: "Skipped questions",
        closed: missedCalls ? "No contact on call" : "No reply by the deadline",
      }[status];
      outcome.hidden = !how;
      if (how) outcome.querySelector("[data-rq-outcome-text]").textContent = how;
    }
    // widget badge & status
    if (widgetBadge) {
      const map = {
        'need-review': 'Review Required',
        'no-questions': 'No Reflection Questions',
        'sent': 'Response Not Received',
        'received': 'Response Received',
        'handled': 'Answered on Call',
        'proceeded': 'Proceeding Without',
        'deadline-expired': 'Deadline Expired',
      };
      widgetBadge.textContent = map[status] || status;
    }
    if (widgetStatus && widgetStatusText) {
      const cfg = {
        'need-review': { cls: 'need-review', text: `${widgetList ? widgetList.querySelectorAll("[data-widget-question]").length : 0} questions need review — select an action`, icon: 'alert-circle' },
        'no-questions': { cls: 'no-questions', text: 'No Reflection Questions for this claim', icon: 'inbox' },
        'sent': { cls: 'sent', text: 'Awaiting Response — adjudication locked until Response Received or deadline', icon: 'clock-3' },
        'received': { cls: 'received', text: 'Response Received — review responses before decision (view-only)', icon: 'circle-check' },
        'handled': { cls: 'handled', text: 'Answered on a call — captured on behalf, adjudication unlocked', icon: 'phone' },
        'proceeded': { cls: 'proceeded', text: 'Proceed Without Reflection Questions — adjudication unlocked', icon: 'forward' },
        'deadline-expired': { cls: 'deadline-expired', text: 'Deadline Expired — adjudication now unlocked (audit)', icon: 'clock-alert' },
      }[status];
      if (cfg) { widgetStatus.dataset.status = cfg.cls; widgetStatusText.textContent = cfg.text; widgetStatus.querySelector("i")?.setAttribute("data-lucide", cfg.icon); refreshIcons(); }
    }
    if (responseStatus) {
      const rMap = { 'sent': 'Awaiting response', 'received': 'Response Received (view-only)', 'handled': 'Answered on Call', 'proceeded': 'Proceeding without', 'need-review': '—', 'no-questions': 'No questions', 'deadline-expired': 'Deadline Expired', 'closed': 'Closed — no response' };
      responseStatus.textContent = rMap[status] || '—';
      responseStatus.dataset.status = status;
    }
    if (responseTitle) {
      // "Handle Independently" is the adjudicator's own record; "Send to Claimant" is the claimant's own reply, sent or received.
      // While the questions are out (sent / deadline expired) the card keeps its plain title; it becomes "… Responses" once answered (user, 2026-10-20)
      const titleMap = { 'sent': 'Reflection Questions', 'received': 'Reflection Question Responses', 'deadline-expired': 'Reflection Questions', 'closed': 'Record of Reflection Questions', 'handled': 'Record of Reflection Questions' };
      responseTitle.textContent = titleMap[status] || 'Reflection Questions';
    }
    const flowActions = document.querySelector("[data-rq-flow-actions]");
    const flowStatus = document.querySelector("[data-rq-flow-status]");
    if (flowActions && flowStatus) {
      const fMap = { 'sent': 'Awaiting response', 'received': 'Response Received', 'handled': 'Answered on Call', 'proceeded': 'Proceeded without questions', 'deadline-expired': 'Deadline Expired', 'closed': 'Closed, no response' };
      const taken = Boolean(fMap[status]);
      flowActions.hidden = taken;
      // no "Response Received" / "Answered on Call" pill on the responses card: the Decision header label says it (user, 2026-11-03)
      flowStatus.hidden = !taken || status === 'received' || status === 'handled';
      flowStatus.textContent = fMap[status] || '';
      flowStatus.dataset.status = status;
      const hint = document.querySelector("[data-rq-flow-hint]");
      const hintMap = { 'sent': 'Questions sent to the claimant (view-only)', 'received': 'Claimant responses received (view-only)', 'handled': 'Responses captured on behalf of the claimant', 'proceeded': 'Proceeded without reflection questions', 'deadline-expired': 'No response by the deadline. Close the request to make the decision', 'closed': 'Closed without a claimant response' };
      if (hint) hint.textContent = hintMap[status] || "Resolve before making a decision";
      tickRqTimers();
    }
    const testIconGlobal = document.querySelector("[data-test-answer]");
    if (testIconGlobal) testIconGlobal.hidden = status !== 'sent';
    updateAdjudicationLock();
    updateResponseCardVisibility();
    // banner
    if (status === 'sent') setBannerStatus('sent');
    else if (status === 'deadline-expired') setBannerStatus('deadline-expired');
    else if (status === 'received') setBannerStatus('answered');
    else if (status === 'handled') setBannerStatus('handled');
    else if (status === 'proceeded') setBannerStatus('proceeded');
    else if (status === 'closed') setBannerStatus('closed');
    else setBannerStatus('open');
  }
  function updateAdjudicationLock() {
    const hasAnswers = Object.values(roundHistory).some(r => r.answered.length > 0);
    // Locked by default (need-review / no-questions / sent / handled-without-answers).
    // Unlocked only on: Proceed Without, Response Received, Handled + on-behalf answer, request Closed (after deadline / no contact).
    let shouldLock = true;
    if (rqBusinessStatus === 'proceeded' || rqBusinessStatus === 'closed' || rqBusinessStatus === 'received') shouldLock = false;
    else if (rqBusinessStatus === 'handled' && hasAnswers) shouldLock = false;
    else shouldLock = true;
    const card = document.querySelector("[data-decision-card]");
    // Disable all decision controls (keep section collapse + issue expand for viewing)
    const controls = card ? card.querySelectorAll('[data-issue-decision], [data-issue-clear], [data-reasoning-mode], [data-reasoning-new-text], [data-determination-reset], [data-determination-text], [data-adjudicator-notes], [data-submit-decision-notes]') : [];
    const lockControls = shouldLock || decisionSubmitted;
    controls.forEach((el) => {
      el.disabled = lockControls;
      el.setAttribute("aria-disabled", String(lockControls));
      // keep each control's own tooltip (e.g. Reset) and restore it when unlocked
      if (el.dataset.origTitle === undefined) el.dataset.origTitle = el.getAttribute("title") || "";
      if (decisionSubmitted) {
        el.title = "Decision submitted";
      } else if (shouldLock) {
        el.title = "Adjudication process locked";
      } else if (el.dataset.origTitle) el.title = el.dataset.origTitle;
      else el.removeAttribute("title");
    });
    if (card) { card.classList.toggle("is-locked", shouldLock); card.classList.toggle("is-submitted", decisionSubmitted); }
    if (adjudicationLock) {
      adjudicationLock.hidden = !shouldLock;
      if (adjudicationLockText) {
        if (rqBusinessStatus === 'sent') adjudicationLockText.textContent = "Adjudication process locked — Response Not Received. Awaiting claimant response or deadline.";
        else if (rqBusinessStatus === 'handled') adjudicationLockText.textContent = "Adjudication process locked — capture claimant response on behalf to unlock.";
        else if (rqBusinessStatus === 'deadline-expired') adjudicationLockText.textContent = "Adjudication process locked — no response by the deadline. Close the request to proceed.";
        else adjudicationLockText.textContent = "Adjudication process locked — review reflection questions to proceed.";
      }
    }
    applyDecisionRules();
  }
  function applyDecisionRules() {
    // Business rules scaffold: per-issue allowed decisions (team will supply). Demo: all allow both, but hide Deny for "available" as example.
    const rules = {
      able: ["allow","deny"],
      available: ["allow","deny"],
      refusal: ["allow","deny"],
    };
    // For demo, respect rules if data-allowed-decision present
    document.querySelectorAll("[data-issue-card]").forEach((card) => {
      const issue = card.dataset.issue;
      const allowed = rules[issue] || ["allow","deny"];
      // decision buttons are global, not per-issue, so we only demo global filtering:
      // if any issue restricts, we could hide globally — for prototype keep both visible.
    });
    // Add visual hint when locked
    const lockMsg = document.querySelector("[data-decision-lock-msg]");
    if (lockMsg) lockMsg.hidden = rqBusinessStatus !== 'sent';
  }
  function updateResponseCardVisibility() {
    if (!responseCard) return;
    renderContactLog();
    const hasResponses = Object.values(roundHistory).some(r => r.answered.length > 0) || rqBusinessStatus === 'handled' || rqBusinessStatus === 'received';
    const shouldShow = hasResponses || rqBusinessStatus === 'received' || rqBusinessStatus === 'handled';
    // Hidden until questions are sent or handled; stays hidden for Proceed Without
    if (rqBusinessStatus === 'need-review' || rqBusinessStatus === 'no-questions' || rqBusinessStatus === 'proceeded') {
      responseCard.hidden = true;
    } else {
      responseCard.hidden = false;
      updateResponseCard();
    }
    // Header pills: responses badge visible only when Send/Handle (or received), status badge visible only if text exists (hide "—" placeholder)
    // "2 sent" / "2 responses" count pill removed (user, 2026-11-03); the text is still kept up to date
    if (responseCount) responseCount.hidden = true;
    if (responseStatus) {
      const text = (responseStatus.textContent || "").trim();
      const isPlaceholder = !text || text === "—" || text === "-" || text === "–" || text === "—";
      // Don't show - badge; if text exists (e.g., Awaiting response) then show. Not for answered (received / handled):
      // the Decision header label says it (user, 2026-11-03)
      responseStatus.hidden = isPlaceholder || rqBusinessStatus === 'received' || rqBusinessStatus === 'handled';
    }
  }
  function updateResponseCard() {
    if (!responseList || !responseEmpty || !responseCount) return;
    const allAnswered = [];
    const allSent = [];
    Object.entries(roundHistory).forEach(([rnd, data]) => {
      data.answered.forEach(a => allAnswered.push(a));
      data.sent.forEach(s => allSent.push({ ...s, _round: rnd, originLabel: s.origin === 'ai' ? 'AI Generated' : s.origin === 'adjudicator' ? 'Adjudicator' : s.originLabel || s.origin }));
    });
    responseList.innerHTML = "";
    if (allAnswered.length) {
      responseEmpty.hidden = true;
      if (responseProceeded) responseProceeded.hidden = true;
      responseCount.textContent = `${allAnswered.length} ${allAnswered.length===1?'response':'responses'}`;
      const isHandledStatus = rqBusinessStatus === 'handled';
      if (responseStatus) responseStatus.textContent = isHandledStatus ? 'Answered on Call' : 'Response Received';
      responseStatus.dataset.status = isHandledStatus ? 'handled' : 'received';
      allAnswered.forEach((item) => {
        const div = document.createElement("div");
        div.className = "response-rq-item";
        const badge = item.onBehalf ? `<span class="rq-business-badge mini">On behalf — ${escapeHtml(item.onBehalf)}</span>` : `<span class="rq-business-badge mini">${escapeHtml(item.originLabel || "AI")}</span>`;
        div.innerHTML = `<div class="rq-question-text"><i data-lucide="message-circle-question" style="width:13px;height:13px;color:#2563eb"></i> ${escapeHtml(item.q)} ${badge}</div><div class="rq-answer-text">${escapeHtml(item.answer)}</div><div class="rq-answer-meta"><span><i data-lucide="user" style="width:11px;height:11px"></i> ${escapeHtml(item.answerBy || "Paul Nader")}</span><span>• ${escapeHtml(item.date)}</span>${item.callNotes ? `<span>• Call: ${escapeHtml(item.callNotes)}</span>` : ""}</div>`;
        responseList.appendChild(div);
      });
      refreshIcons();
      return;
    }
    if (allSent.length) {
      const isExpired = rqBusinessStatus === 'deadline-expired' || rqBusinessStatus === 'closed';
      responseEmpty.hidden = true;
      if (responseProceeded) responseProceeded.hidden = true;
      responseCount.textContent = `${allSent.length} sent`;
      if (responseStatus) { responseStatus.textContent = isExpired ? 'Deadline Expired' : 'Awaiting response'; responseStatus.dataset.status = isExpired ? 'deadline-expired' : 'sent'; }
      allSent.forEach((item) => {
        const div = document.createElement("div");
        div.className = "response-rq-item pending";
        const originBadge = item.originLabel ? `<span class="rq-business-badge mini">${escapeHtml(item.originLabel)}</span>` : '';
        const icon = `<i data-lucide="message-circle-question" style="width:13px;height:13px;color:#2563eb"></i>`;
        div.innerHTML = `<div class="rq-question-text">${icon} ${escapeHtml(item.q)} ${originBadge}</div><div class="rq-answer-meta"><span>Sent ${escapeHtml(item.date)}</span><span>• ${isExpired ? 'Window closed' : 'View-only'}</span></div>`;
        responseList.appendChild(div);
      });
      refreshIcons();
      return;
    }
    responseCount.textContent = "0 responses";
    // Proceed Without: show proceeded message instead of "No responses yet" empty state
    if (rqBusinessStatus === 'proceeded') {
      responseEmpty.hidden = true;
      if (responseProceeded) { responseProceeded.hidden = false; refreshIcons(); }
    } else {
      responseEmpty.hidden = false;
      if (responseProceeded) responseProceeded.hidden = true;
    }
    if (responseStatus) {
      // Keep pills hidden on initial load (need-review / no-questions / proceeded).
      // Show meaningful status only after Send to Claimant or Handle Independently.
      if (rqBusinessStatus === 'handled') { responseStatus.textContent = 'Answered on Call'; responseStatus.dataset.status = 'handled'; }
      else if (rqBusinessStatus === 'sent') { responseStatus.textContent = 'Awaiting response'; responseStatus.dataset.status = 'sent'; }
      else if (rqBusinessStatus === 'received') { responseStatus.textContent = 'Response Received'; responseStatus.dataset.status = 'received'; }
      else { responseStatus.textContent = '—'; responseStatus.dataset.status = rqBusinessStatus; }
    }
  }
  function updateSentEmpty() {
    const r1 = document.querySelector('[data-sent-round-list="1"]');
    const r2 = document.querySelector('[data-sent-round-list="2"]');
    const hasR1 = r1 && r1.children.length > 0;
    const hasR2 = r2 && r2.children.length > 0;
    const hasLegacy = sentList && sentList.children.length > 0;
    const has = hasR1 || hasR2 || hasLegacy;
    if (sentEmpty) sentEmpty.hidden = has;
    const sec1 = document.querySelector('[data-sent-round="1"]');
    const sec2 = document.querySelector('[data-sent-round="2"]');
    if (sec1) sec1.hidden = !hasR1;
    if (sec2) sec2.hidden = !hasR2;
    if (sentList) sentList.hidden = hasR1 || hasR2 ? true : !has;
    [1,2].forEach((r) => {
      const dateEl = document.querySelector(`[data-sent-round-date="${r}"]`);
      if (dateEl && roundHistory[r].sent.length > 0 && roundHistory[r].sent[0].date) dateEl.textContent = `\u2022 ${roundHistory[r].sent[0].date}`;
    });
  }
  function updateAnsweredEmpty() {
    const r1 = document.querySelector('[data-answered-round-list="1"]');
    const r2 = document.querySelector('[data-answered-round-list="2"]');
    const hasR1 = r1 && r1.children.length > 0;
    const hasR2 = r2 && r2.children.length > 0;
    const hasLegacy = answeredList && answeredList.children.length > 0;
    const has = hasR1 || hasR2 || hasLegacy;
    if (answeredEmpty) answeredEmpty.hidden = has;
    const sec1 = document.querySelector('[data-answered-round="1"]');
    const sec2 = document.querySelector('[data-answered-round="2"]');
    if (sec1) sec1.hidden = !hasR1;
    if (sec2) sec2.hidden = !hasR2;
    if (answeredList) answeredList.hidden = hasR1 || hasR2 ? true : !has;
    [1,2].forEach((r) => {
      const dateEl = document.querySelector(`[data-answered-round-date="${r}"]`);
      const countEl = document.querySelector(`[data-answered-round-count="${r}"]`);
      if (dateEl && roundHistory[r].answered.length > 0) dateEl.textContent = `\u2022 ${roundHistory[r].answered[0].date}`;
      if (countEl && roundHistory[r].answered.length > 0) countEl.textContent = `\u2022 ${roundHistory[r].answered.length} ${roundHistory[r].answered.length===1?"answer":"answers"}`;
    });
    updateResponseCard();
  }
  function updateReviewButton() {
    // Title count follows the questions listed in the widget
    const widgetCount = document.querySelector("[data-rq-widget-count]");
    if (widgetCount && widgetList) {
      const n = visibleWidgetQuestions().length;
      widgetCount.textContent = String(n);
      widgetCount.title = `${n} reflection question${n === 1 ? "" : "s"}`;
    }
    if (!reviewBtn) return;
    // Once any action is submitted, disable Review button permanently (single submit) — keep questions visible but faded
    if (adjudicatorAuditLog.length > 0) {
      // Always available: after an action it opens the Responses / Record in Adjudicator Decision
      reviewBtn.disabled = false;
      reviewBtn.setAttribute("aria-disabled", "false");
      reviewBtn.title = "View reflection questions in Adjudicator Decision";
      if (widgetEmpty) widgetEmpty.hidden = true;
      if (widgetList) {
        widgetList.hidden = false;
        // sent / answered questions keep their full look; only stateless ones (e.g. Proceed without) are faded
        widgetList.querySelectorAll("[data-widget-question]:not([data-state])").forEach(el => {
          el.classList.add("is-faded");
          el.style.opacity = "0.55";
          el.style.pointerEvents = "none";
        });
      }
      if (rqQuestionList) {
        rqQuestionList.querySelectorAll(".rq-question").forEach(el => {
          el.classList.add("is-faded");
          el.style.opacity = "0.55";
          el.style.pointerEvents = "none";
          const cb = el.querySelector("input[type='checkbox']");
          if (cb) cb.disabled = true;
        });
      }
      return;
    }
    const hasQuestions = widgetList ? visibleWidgetQuestions().length > 0 : false;
    const limitReached = completedRounds >= maxRounds && rqBusinessStatus !== 'received';
    const noQuestions = !hasQuestions && rqBusinessStatus === 'need-review';
    // Business: if no questions, show No Reflection Questions state
    if (!hasQuestions && completedRounds === 0 && adjudicatorAuditLog.length === 0) {
      // initial state with 3 questions, so hasQuestions true; but if emptied, show no-questions
    }
    reviewBtn.disabled = false;
    // keep button enabled for follow-up generation even when hasQuestions false but followup available
    if (rqBusinessStatus === 'received' && followupGeneratedCount < maxFollowups) reviewBtn.disabled = false;
    reviewBtn.setAttribute("aria-disabled", String(reviewBtn.disabled));
    if (limitReached) reviewBtn.title = "Maximum follow-ups reached (1–2 additional)";
    else if (!hasQuestions) {
      if (rqBusinessStatus === 'sent') reviewBtn.title = "Awaiting Response — adjudication locked";
      else if (rqBusinessStatus === 'no-questions') reviewBtn.title = "No Reflection Questions";
      else reviewBtn.title = "No questions available";
    } else {
      const actionLabel = selectedRqAction === 'send' ? 'Send to Claimant' : selectedRqAction === 'handle' ? 'Call Claimant' : 'Proceed Without';
      reviewBtn.title = `${actionLabel} — ${visibleWidgetQuestions().length} question(s) ready`;
    }
    if (widgetEmpty) widgetEmpty.hidden = hasQuestions;
    if (widgetList) widgetList.hidden = !hasQuestions;
    if (widgetList && hasQuestions) refreshIcons();
    // update business status if empty
    if (!hasQuestions && rqBusinessStatus === 'need-review' && completedRounds === 0) {
      // keep need-review until action taken, but if truly zero questions at start, show no-questions
      const initialHas = widgetList && widgetList.children.length > 0;
      if (!initialHas && adjudicatorAuditLog.length === 0) updateBusinessStatus('no-questions');
    }
  }
  function updateRqCounts() {
    if (!rqQuestionList) return;
    const ai = rqQuestionList.querySelectorAll('[data-rq-origin="ai"]').length;
    const adj = rqQuestionList.querySelectorAll('[data-rq-origin="adjudicator"]').length;
    if (rqAiCount) rqAiCount.textContent = String(ai);
    if (rqAdjCount) rqAdjCount.textContent = String(adj);
    const flowAi = document.querySelector("[data-rq-flow-ai-count]");
    if (flowAi) flowAi.textContent = String(ai);
  }
  // Action selector wiring
  document.querySelectorAll("[data-rq-action-selector] [data-rq-action]")?.forEach((label) => {
    label.addEventListener("click", () => {
      document.querySelectorAll("[data-rq-action]").forEach(l => l.classList.remove("is-selected"));
      label.classList.add("is-selected");
      const radio = label.querySelector("input");
      if (radio) radio.checked = true;
      selectedRqAction = label.dataset.rqAction;
      if (rqHandleExtra) rqHandleExtra.hidden = selectedRqAction !== 'handle';
      // Only Proceed Without disables question selection; Handle Independently lets the adjudicator log claimant answers
      const isDisabledMode = selectedRqAction === 'proceed';
      rqQuestionList?.querySelectorAll("input[type='checkbox']").forEach(cb => {
        if (isDisabledMode) { cb.checked = false; cb.disabled = true; }
        else cb.disabled = false;
      });
      const rqAddFormEl = document.querySelector("[data-rq-add-form]");
      if (rqAddFormEl) {
        const ai = rqAddFormEl.querySelector("input");
        const ab = rqAddFormEl.querySelector("button");
        if (ai) ai.disabled = isDisabledMode;
        if (ab) ab.disabled = isDisabledMode;
      }
      // update toolbar note and primary label
      const primaryLabel = document.querySelector("[data-rq-primary-label]");
      const toolbarNote = document.querySelector("[data-rq-toolbar-note]");
      if (selectedRqAction === 'send') {
        if (primaryLabel) primaryLabel.textContent = "Send to Claimant";
        if (toolbarNote) toolbarNote.innerHTML = '<i data-lucide="info"></i> Select one or more questions for Send';
        if (rqModalBusiness) rqModalBusiness.textContent = "Send to Claimant";
      } else if (selectedRqAction === 'handle') {
        if (primaryLabel) primaryLabel.textContent = "Save Responses";
        if (toolbarNote) toolbarNote.innerHTML = '<i data-lucide="phone"></i> Select questions and enter the claimant response for each';
        if (rqModalBusiness) rqModalBusiness.textContent = "Call Claimant";
      } else {
        if (primaryLabel) primaryLabel.textContent = "Confirm Proceed Without";
        if (toolbarNote) toolbarNote.innerHTML = '<i data-lucide="forward"></i> No questions will be sent';
        if (rqModalBusiness) rqModalBusiness.textContent = "Proceed Without Questions";
      }
      syncHandleAnswerFields();
      refreshIcons();
      updateReviewButton();
    });
  });
  // Handle Independently — per-question answer boxes
  function syncHandleAnswerFields() {
    const isHandle = selectedRqAction === 'handle';
    rqQuestionList?.querySelectorAll(".rq-question").forEach((row) => {
      const cb = row.querySelector("input[type='checkbox']");
      let wrap = row.querySelector("[data-handle-answer-wrap]");
      const show = isHandle && callOutcome === "answered" && cb && cb.checked && !cb.disabled; // response boxes appear after "Call answered"
      if (show && !wrap) {
        wrap = document.createElement("div");
        wrap.className = "rq-handle-answer";
        wrap.dataset.handleAnswerWrap = "";
        wrap.innerHTML = '<label>Claimant response<textarea rows="2" data-handle-answer placeholder="Enter the claimant response to this question..."></textarea></label>';
        row.appendChild(wrap);
      }
      if (wrap) wrap.hidden = !show;
    });
    syncRqPrimaryEnabled();
  }
  // Footer primary button stays disabled until the form is complete (client request):
  // Send to Claimant needs at least one ticked question; Save Responses (Handle) also needs "Call answered"
  // and a claimant response for every ticked question.
  function syncRqPrimaryEnabled() {
    if (!rqPrimaryBtn) return;
    const checked = Array.from(rqQuestionList?.querySelectorAll("input[type='checkbox']:checked") || []);
    let ready = checked.length > 0;
    let hint = "Select at least one question";
    if (selectedRqAction === "handle") {
      ready = ready && callOutcome === "answered" && checked.every((input) => input.closest(".rq-question")?.querySelector("[data-handle-answer]")?.value.trim());
      hint = "Select a question and enter the claimant response";
    } else if (selectedRqAction === "proceed") {
      ready = true;
    }
    rqPrimaryBtn.disabled = !ready;
    rqPrimaryBtn.title = ready ? "" : hint;
  }
  rqQuestionList?.addEventListener("change", (event) => {
    if (!event.target.matches("input[type='checkbox']")) return;
    // Call Claimant: ticking a question means the claimant is on the line, so "Call answered" is picked for the adjudicator
    // and the response box opens at once (user, 2026-10-27)
    const answeredOpt = document.querySelector("[data-rq-call-opt] input[value='answered']");
    if (selectedRqAction === "handle" && event.target.checked && callOutcome !== "answered" && answeredOpt && !answeredOpt.disabled) {
      answeredOpt.checked = true;
      answeredOpt.dispatchEvent(new Event("change", { bubbles: true })); // runs syncRqMode + syncHandleAnswerFields
      return;
    }
    syncHandleAnswerFields();
  });
  rqQuestionList?.addEventListener("input", (event) => { if (event.target.matches("[data-handle-answer]")) syncRqPrimaryEnabled(); });
  if (rqQuestionList) new MutationObserver(syncRqPrimaryEnabled).observe(rqQuestionList, { childList: true }); // questions added / removed
  // Response card toggle
  document.querySelector("[data-toggle-response-rq]")?.addEventListener("click", (e) => {
    const btn = e.currentTarget;
    const expanded = btn.getAttribute("aria-expanded") === "true";
    const willExpand = !expanded;
    btn.setAttribute("aria-expanded", String(willExpand));
    if (responseBody) responseBody.hidden = !willExpand;
    const toggleLabel = btn.querySelector(".issue-toggle-label");
    if (toggleLabel) toggleLabel.innerHTML = `<span>${willExpand ? "Show Less" : "Show More"}</span><i data-lucide="${willExpand ? "chevron-up" : "chevron-down"}"></i>`;
    refreshIcons();
  });
  // Follow-up generation
  document.querySelector("[data-generate-followup]")?.addEventListener("click", () => {
    if (followupGeneratedCount >= maxFollowups || completedRounds >= maxRounds) return;
    const remaining = followupPool.slice(followupGeneratedCount, followupGeneratedCount + (followupGeneratedCount===0 ? 2 : 1));
    if (!remaining.length) return;
    remaining.forEach((q) => {
      const id = `rq-follow-${Date.now()}-${Math.random().toString(36).slice(2,6)}`;
      const div = document.createElement("div");
      div.className = "rq-question";
      div.dataset.rqItem = id;
      div.innerHTML = `<input id="${id}" type="checkbox" data-rq-question="${escapeHtml(q)}" data-rq-origin="ai" checked><label class="rq-question-thread" for="${id}"><span class="rq-message question"><span class="rq-bubble"><strong>${escapeHtml(q)}</strong></span></span></label><span class="rq-meta-right"><em class="rq-origin ai">AI Generated</em></span><button class="rq-remove" type="button" data-remove-rq aria-label="Remove question"><i data-lucide="trash-2"></i></button>`;
      rqQuestionList?.appendChild(div);
      if (widgetList) {
        const wItem = document.createElement("div");
        wItem.className = "rq-status-item";
        wItem.dataset.widgetQuestion = q;
        wItem.dataset.origin = "ai";
        wItem.innerHTML = `<i data-lucide="message-circle-question"></i><span><strong>${escapeHtml(q)}</strong><span class="rq-meta"><em class="rq-origin ai">AI Generated</em> <span class="rq-business-badge mini">Follow-up</span></span></span>`;
        widgetList.appendChild(wItem);
      }
    });
    followupGeneratedCount += remaining.length;
    completedRounds = Math.min(completedRounds + 0, maxRounds); // don't increment round until sent
    pushAudit("AI generated follow-up", `${remaining.length} additional question(s)`);
    updateRqCounts(); updateReviewButton(); refreshIcons();
    // ensure widget shows
    if (widgetList) widgetList.hidden = false;
    if (widgetEmpty) widgetEmpty.hidden = true;
    updateBusinessStatus('received'); // stays received but new questions available
  });

  // Keep helpers for counts etc.
  updateSentEmpty();
  updateAnsweredEmpty();
  updateReviewButton();
  updateRqCounts();
  // initial business status
  const initialHasQuestions = widgetList ? widgetList.querySelectorAll("[data-widget-question]").length > 0 : false;
  updateBusinessStatus(initialHasQuestions ? 'need-review' : 'no-questions');
  // Reflection Questions section (under Adjudicator Decision): open/close the Send / Handle workspace
  const rqFlowCard = document.querySelector("[data-rq-flow-card]");
  const rqFlowBody = document.querySelector("[data-rq-flow-body]");
  const rqProceedWith = document.querySelector("[data-rq-proceed-with]");
  const rqCardToggle = document.querySelector("[data-rq-record-toggle]");
  function setRqToggleIcon(expanded, name) {
    if (!rqCardToggle) return;
    rqCardToggle.setAttribute("aria-expanded", String(expanded));
    rqCardToggle.setAttribute("aria-label", `${expanded ? "Collapse" : "Expand"} ${name}`);
    rqCardToggle.innerHTML = `<i data-lucide="${expanded ? "chevron-up" : "chevron-down"}"></i>`;
    refreshIcons();
  }
  function setRqFlowOpen(open) {
    if (rqFlowBody) rqFlowBody.hidden = !open;
    rqFlowCard?.classList.toggle("is-open", open);
    rqProceedWith?.setAttribute("aria-expanded", String(open));
    if (rqProceedWith) rqProceedWith.disabled = open; // legacy button (no longer in the markup)
    if (!open) { rqModeChosen = false; rqModeCollapsed = false; }
    syncRqMenu(open);
    try { syncRqMode(); } catch (e) { /* start-up ordering only */ }
    // Once an action is taken the chevron switches to the record; show it expanded
    setRqToggleIcon(adjudicatorAuditLog.length > 0 ? !rqFlowCard?.classList.contains("is-record-collapsed") : open, "reflection questions");
  }
  function openRqFlow() {
    if (adjudicatorAuditLog.length > 0) return;
    // The reflection step lives inside the decision body — expand Adjudicator Decision first
    const decisionBtn = document.querySelector('[data-section-toggle="adjudicator"]');
    if (decisionBtn?.getAttribute("aria-expanded") === "false") decisionBtn.click();
    setRqFlowOpen(true);
    rqFlowCard?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  // "Proceed with Reflection Questions" opens the Send / Handle workspace and is disabled while it is open
  rqProceedWith?.addEventListener("click", () => {
    if (rqFlowBody?.hidden !== false) openRqFlow();
  });
  // "How to proceed" dropdown in the card header: Handle Independently · Send to Claimant · Proceed without Reflection Questions.
  // Picking Handle / Send opens that workspace (the hidden How-to-proceed row is still the source of truth, so its wiring is reused);
  // Proceed without applies straight away.
  const rqMenu = document.querySelector("[data-rq-menu]");
  const rqMenuToggle = rqMenu?.querySelector("[data-rq-menu-toggle]");
  const rqMenuList = rqMenu?.querySelector("[data-rq-menu-list]");
  const RQ_MENU_LABELS = { handle: "Call Claimant", send: "Send to Claimant" };
  function syncRqMenu(open) {
    try { // may be reached before the menu elements below are defined during start-up
      if (!rqMenu) return;
      const mode = open && rqModeChosen ? selectedRqAction : null;
      const label = rqMenu.querySelector("[data-rq-menu-label]");
      if (label) label.textContent = RQ_MENU_LABELS[mode] || "Choose how to proceed";
      rqMenu.querySelectorAll("[data-rq-menu-item]").forEach((item) => {
        if (item.hasAttribute("aria-checked")) item.setAttribute("aria-checked", String(item.dataset.rqMenuItem === mode));
      });
      // The three header buttons mirror the picked option
      document.querySelectorAll("[data-rq-head-mode]").forEach((btn) => {
        const on = btn.dataset.rqHeadMode === mode;
        btn.classList.toggle("is-active", on);
        if (btn.hasAttribute("aria-pressed")) btn.setAttribute("aria-pressed", String(on));
      });
    } catch (e) { /* start-up ordering only */ }
  }
  function closeRqMenu() {
    if (!rqMenuList || rqMenuList.hidden) return;
    rqMenuList.hidden = true;
    rqMenuToggle?.setAttribute("aria-expanded", "false");
  }
  function openRqMenu() {
    if (!rqMenuList || !rqMenuToggle) return;
    const r = rqMenuToggle.getBoundingClientRect();
    rqMenuList.style.top = `${Math.round(r.bottom + 6)}px`;
    rqMenuList.style.right = `${Math.max(8, Math.round(document.documentElement.clientWidth - r.right))}px`; // clientWidth: excludes the scrollbar, so the menu lines up with the trigger
    rqMenuList.hidden = false;
    rqMenuToggle.setAttribute("aria-expanded", "true");
  }
  rqMenuToggle?.addEventListener("click", (event) => {
    event.stopPropagation();
    if (rqMenuList.hidden) openRqMenu(); else closeRqMenu();
  });
  rqMenuList?.addEventListener("click", (event) => {
    const item = event.target.closest("[data-rq-menu-item]");
    if (!item) return;
    const mode = item.dataset.rqMenuItem;
    closeRqMenu();
    if (adjudicatorAuditLog.length > 0) return;
    if (mode === "proceed") {
      confirmAction({
        message: "Are you sure you want to proceed to adjudication without considering the reflection questions?", icon: "arrow-right",
      }).then((ok) => { if (ok) { rqSendConfirmed = true; document.querySelector("[data-rq-proceed-without]")?.click(); } });
      return;
    }
    // Switching Send ⇄ Call starts the new option clean: whatever was entered in the other one is cleared, without asking
    // (user, 2026-10-16). Clicking the option that is already open keeps its input. Logged call attempts are records and stay.
    if (rqModeChosen && selectedRqAction !== mode && rqHasInput()) resetRqWorkspace();
    document.querySelector(`[data-rq-action="${mode}"]`)?.click(); // sets selectedRqAction + the mode UI
    selectedRqAction = mode;
    rqModeChosen = true;
    rqModeCollapsed = false;
    openRqFlow();
    syncRqMenu(true);
    window.setTimeout(syncRqMode);
  });
  // Header buttons (Call Claimant · Send to Claimant · Proceed without Questions) replace the dropdown on screen;
  // each one runs the matching (hidden) menu item, so the existing menu logic does the work.
  document.querySelectorAll("[data-rq-head-mode]").forEach((btn) => btn.addEventListener("click", () => {
    document.querySelector(`[data-rq-menu-item="${btn.dataset.rqHeadMode}"]`)?.click();
  }));
  document.addEventListener("click", (event) => { if (rqMenu && !rqMenu.contains(event.target)) closeRqMenu(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeRqMenu(); });
  window.addEventListener("resize", closeRqMenu);
  window.addEventListener("scroll", closeRqMenu, true);
  // Record / Responses list: widget-style collapse button on the right of the card header
  // === Handle Independently: call attempts, email fallback, expiry ===
  const callRow = document.querySelector("[data-rq-call-row]");
  const questionsRow = document.querySelector("[data-rq-questions-row]");
  const rqAddFormRow = document.querySelector("[data-rq-add-form]");
  const callMiss = document.querySelector("[data-rq-call-miss]");
  const callNote = document.querySelector("[data-rq-call-note]");
  function fmtLeft(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), sec = total % 60;
    if (h) return `${h}h ${String(m).padStart(2, "0")}m`;
    return m ? `${m}m ${String(sec).padStart(2, "0")}s` : `${sec}s`;
  }
  function contactItemHtml(c, i) {
    const icon = c.type === "email" ? "send" : c.outcome === "answered" ? "phone-call" : "phone-missed";
    const label = c.type === "email" ? "Sent to claimant portal" : c.outcome === "answered" ? `Call ${i} · Answered` : `Call ${i} · No answer`;
    return `<li class="rq-contact-item ${c.type === "email" ? "email" : c.outcome}"><i data-lucide="${icon}"></i><span><strong>${label}</strong>${c.note ? ` <em>${escapeHtml(c.note)}</em>` : ""}</span><time>${escapeHtml(c.at)}</time></li>`;
  }
  function renderContactLog() {
    let n = 0;
    const html = contactLog.map((c) => contactItemHtml(c, c.type === "call" ? ++n : n)).join("");
    const logList = document.querySelector("[data-rq-call-log]");
    if (logList) { logList.innerHTML = html; logList.hidden = !contactLog.length; }
    const recBox = document.querySelector("[data-rq-contact-log]");
    const recList = document.querySelector("[data-rq-contact-list]");
    // The record (after an action) no longer lists contact attempts; they show only in Handle Independently (Call claimant row)
    if (recBox && recList) { recList.innerHTML = html; recBox.hidden = true; }
    refreshIcons();
  }
  function syncRqMode() {
    const isHandle = selectedRqAction === "handle";
    const callExpired = Boolean(callWindowEnd && Date.now() >= callWindowEnd);
    const isProceed = selectedRqAction === "proceed";
    const chosen = rqModeChosen && !rqModeCollapsed; // rows of the picked option; collapsed = back to just the questions
    rqFlowCard?.classList.toggle("is-preview-mode", !rqModeChosen);
    // Not chosen yet: just the question list. Handle: questions + Add question while no call outcome is picked or "Call answered" is picked (hidden on "No answer").
    const callsUsedEarly = contactLog.filter((c) => c.type === "call").length;
    const showQuestions = !chosen || (!isProceed && (!isHandle || (callOutcome !== "no-answer" && callsUsedEarly < MAX_CALL_ATTEMPTS)));
    if (callRow) callRow.hidden = !chosen || !isHandle;
    if (questionsRow) questionsRow.hidden = !showQuestions;
    if (rqAddFormRow) rqAddFormRow.hidden = !chosen || !showQuestions;
    const rqFooterEl = document.querySelector(".decision-rq-footer");
    if (rqFooterEl) rqFooterEl.hidden = !chosen;
    rqQuestionList?.classList.toggle("is-preview", !chosen);
    // Handle can only be saved once the claimant answered the call
    // Save Responses / Send to Claimant shows with the question list (disabled until complete); hidden on No answer, where Log attempt replaces it
    if (rqPrimaryBtn) rqPrimaryBtn.hidden = !chosen || !showQuestions;
    const rqCancelBtn = document.querySelector("[data-rq-cancel]");
    if (rqCancelBtn) rqCancelBtn.hidden = !chosen;
    syncRqPrimaryEnabled();
    const rqStatusNote = document.querySelector("[data-rq-status]");
    const PROCEED_NOTE = "No questions will be sent. Adjudication unlocks immediately.";
    if (rqStatusNote) {
      if (isProceed) rqStatusNote.textContent = PROCEED_NOTE;
      else if (rqStatusNote.textContent === PROCEED_NOTE) rqStatusNote.textContent = "";
    }
    // Attempt limit: once the allowed number of calls is used, the call options lock (Send to Claimant or Proceed without remain)
    const callsUsed = contactLog.filter((c) => c.type === "call").length;
    const attemptsExhausted = callsUsed >= MAX_CALL_ATTEMPTS;
    const LIMIT_NOTE = `Call attempt limit reached (${MAX_CALL_ATTEMPTS} of ${MAX_CALL_ATTEMPTS}). Choose Send to Claimant to send the questions to the claimant portal, or proceed without.`;
    if (rqStatusNote) {
      if (isHandle && attemptsExhausted) rqStatusNote.textContent = LIMIT_NOTE;
      else if (rqStatusNote.textContent === LIMIT_NOTE) rqStatusNote.textContent = "";
    }
    const attemptCount = document.querySelector("[data-rq-attempt-count]");
    if (attemptCount) {
      // Shows the CURRENT attempt, so it starts at 1 (user, 2026-10-16): 1 of 2 → (log) 2 of 2 → (log) limit reached, still 2 of 2 (red)
      const current = Math.min(callsUsed + (attemptsExhausted ? 0 : 1), MAX_CALL_ATTEMPTS);
      attemptCount.textContent = `Call attempt ${current} of ${MAX_CALL_ATTEMPTS}`;
      attemptCount.title = attemptsExhausted ? `All ${MAX_CALL_ATTEMPTS} call attempts used` : `This is call attempt ${current} of ${MAX_CALL_ATTEMPTS} (${callsUsed} logged)`;
      attemptCount.classList.toggle("is-full", attemptsExhausted);
    }
    if (callMiss) callMiss.hidden = !(isHandle && callOutcome === "no-answer") || attemptsExhausted;
    // "Log attempt" lives in the footer (same place / style as Send to Claimant and Save Responses) and shows with the note field
    const callLogBtn = document.querySelector("[data-rq-call-log-btn]");
    if (callLogBtn) callLogBtn.hidden = !callMiss || callMiss.hidden;
    document.querySelectorAll("[data-rq-call-opt]").forEach((opt) => {
      const input = opt.querySelector("input");
      const locked = callExpired || attemptsExhausted;
      opt.classList.toggle("is-selected", input.checked);
      opt.classList.toggle("is-disabled", locked);
      input.disabled = locked;
    });
    tickRqTimers();
  }
  // Countdown text in the card subtitle: call window (Handle) and response deadline (Send).
  // When the call window or the response deadline runs out, the request closes AUTOMATICALLY (client request):
  // no options or close button remain, the status pill reads "Closed, no response" and adjudication unlocks.
  function tickRqTimers() {
    const hint = document.querySelector("[data-rq-flow-hint]");
    const missed = contactLog.filter((c) => c.type === "call" && c.outcome === "no-answer").length;
    const callExpired = Boolean(callWindowEnd && rqBusinessStatus === "need-review" && Date.now() >= callWindowEnd);
    if (callExpired) { closeExpiredRequest(); return; }
    if (callWindowEnd && rqBusinessStatus === "need-review") {
      const calls = `${missed} unanswered call${missed === 1 ? "" : "s"}`;
      if (hint) hint.textContent = `${calls} · call window ends ${fmtExpiry(callWindowEnd)}`;
    }
    if (rqBusinessStatus === "sent" && currentDeadline && hint) {
      hint.textContent = `Sent ${sentAtStr} · response due in ${fmtLeft(currentDeadline - Date.now())}`;
    }
  }
  window.setInterval(tickRqTimers, 1000);
  document.querySelectorAll("[data-rq-action-selector] [data-rq-action]").forEach((label) => label.addEventListener("click", () => window.setTimeout(syncRqMode)));
  document.querySelectorAll("[data-rq-call-opt] input").forEach((input) => input.addEventListener("change", () => {
    callOutcome = input.value;
    syncRqMode();
    syncHandleAnswerFields();
    if (callOutcome === "no-answer") document.querySelector("[data-rq-call-ack]")?.focus();
  }));
  // No answer (client, 2026-10-22): the call-back deadline is worked out by the system, 2 full business days from 12 AM
  // (CALL_WINDOW_BUSINESS_DAYS; later attempts keep the deadline of the first one). The adjudicator ticks a checkbox to
  // acknowledge the standard message left for the claimant (it names that deadline) and can add their own message in the
  // optional box under it (shown by default, user 2026-10-22).
  // Log attempt stays disabled until the acknowledgement is ticked.
  const callAck = document.querySelector("[data-rq-call-ack]");
  const callAckText = document.querySelector("[data-rq-call-ack-text]");
  const callLogButton = document.querySelector("[data-rq-call-log-btn]");
  const fmtExpiry = (ms) => new Date(ms).toLocaleString("en-US", { month: "2-digit", day: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
  const callBackDeadline = () => callWindowEnd || businessDaysDeadline();
  const callAckMessage = () => `I left a message asking the claimant to call back before ${fmtExpiry(callBackDeadline())}.`;
  function syncCallAck() {
    if (callAckText) callAckText.textContent = callAckMessage();
    if (callLogButton) {
      callLogButton.disabled = !callAck?.checked;
      callLogButton.title = callAck?.checked ? "" : "Tick the message you left for the claimant first";
    }
  }
  function resetCallAck() {
    if (callAck) callAck.checked = false;
    if (callNote) callNote.value = "";
    syncCallAck();
  }
  callAck?.addEventListener("change", syncCallAck);
  document.querySelectorAll("[data-rq-call-opt] input").forEach((input) => input.addEventListener("change", () => { if (input.value === "no-answer") syncCallAck(); }));
  callLogButton?.addEventListener("click", () => {
    if (contactLog.filter((c) => c.type === "call").length >= MAX_CALL_ATTEMPTS) return; // attempt limit reached
    if (!callAck?.checked) { syncCallAck(); callAck?.focus(); return; }
    const expiry = callBackDeadline();
    const extra = callNote?.value.trim() || "";
    // Saved straight away, no confirm (user, 2026-10-22): the attempt goes in the contact history and the card closes back
    // to the default view (question preview, "Choose how to proceed"). The subtitle keeps the unanswered-call count and the
    // call-window deadline.
    contactLog.push({ type: "call", outcome: "no-answer", note: extra ? `${callAckMessage()} ${extra}` : callAckMessage(), at: getRoundDateStr(), expires: fmtExpiry(expiry) });
    callWindowEnd = expiry;
    renderContactLog();
    resetRqWorkspace();
  });
  // Expiry closes the request automatically: Handle (call window passed with no contact) or Send (no response by the deadline)
  function closeExpiredRequest() {
    if (rqBusinessStatus === "need-review") {
      const missed = contactLog.filter((c) => c.type === "call" && c.outcome === "no-answer").length;
      pushAudit("Call Claimant — No contact", `${missed} unanswered call(s); call window expired — closed automatically`);
      callWindowEnd = null;
      updateBusinessStatus("closed");
      updateReviewButton();
      renderContactLog();
      setRqFlowOpen(false);
      return;
    }
    pushAudit("Request closed", "No claimant response by the deadline — closed automatically");
    updateBusinessStatus("closed");
  }
  syncRqMode();
  // With AI questions the card starts open, showing just the questions; the dropdown then reveals the rest
  if (adjudicatorAuditLog.length === 0 && rqQuestionList?.querySelector(".rq-question")) setRqFlowOpen(true);

  // Chevron on the right of the card: before an action it opens/closes the workspace; afterwards it collapses the Responses / Record list
  rqCardToggle?.addEventListener("click", () => {
    if (adjudicatorAuditLog.length === 0) {
      if (!rqModeChosen) return; // nothing to collapse: the question list stays as it is
      rqModeCollapsed = !rqModeCollapsed;
      syncRqMode();
      setRqToggleIcon(!rqModeCollapsed, "reflection question options");
      return;
    }
    const collapsed = !rqFlowCard?.classList.contains("is-record-collapsed");
    rqFlowCard?.classList.toggle("is-record-collapsed", collapsed);
    setRqToggleIcon(!collapsed, (document.querySelector("[data-response-title]")?.textContent || "reflection question record").toLowerCase());
  });
  // "Proceed without Reflection Questions" button (in the How to proceed row): applies straight away, no confirm step
  document.querySelector("[data-rq-proceed-without]")?.addEventListener("click", () => {
    if (adjudicatorAuditLog.length > 0) return;
    selectedRqAction = 'proceed';
    if (rqPrimaryBtn) rqPrimaryBtn.disabled = false; // proceed-without needs no questions
    document.querySelector("[data-send-rq]")?.click();
  });
  // Rail "Review Reflection Questions" link opens the section
  // Always enabled: before an action it opens the workspace; afterwards it shows whatever the card holds
  // (Reflection Question Responses / Record of Reflection Questions / proceeded status)
  document.querySelector("[data-open-rq]")?.addEventListener("click", () => {
    if (adjudicatorAuditLog.length === 0) { openRqFlow(); return; }
    const decisionBtn = document.querySelector('[data-section-toggle="adjudicator"]');
    if (decisionBtn?.getAttribute("aria-expanded") === "false") decisionBtn.click();
    if (rqFlowCard?.classList.contains("is-record-collapsed")) {
      rqFlowCard.classList.remove("is-record-collapsed");
      setRqToggleIcon(true, (document.querySelector("[data-response-title]")?.textContent || "reflection question record").toLowerCase());
    }
    rqFlowCard?.scrollIntoView({ behavior: "smooth", block: "start" });
    rqFlowCard?.classList.remove("is-flash"); void rqFlowCard?.offsetWidth; rqFlowCard?.classList.add("is-flash");
  });
  // Decision header: View Responses / Hide Responses shows the Reflection Question Responses (Send to Claimant) or Record of
  // Reflection Questions (Call Claimant) card (user, 2026-11-03)
  document.querySelector("[data-view-responses]")?.addEventListener("click", () => {
    if (!canViewResponses()) return;
    responsesOpen = !responsesOpen;
    if (responsesOpen) {
      responsesSeen = true;
      const decisionBtn = document.querySelector('[data-section-toggle="adjudicator"]');
      if (decisionBtn?.getAttribute("aria-expanded") === "false") decisionBtn.click();
      if (rqFlowCard?.classList.contains("is-record-collapsed")) rqFlowCard.classList.remove("is-record-collapsed");
      setRqToggleIcon(true, (document.querySelector("[data-response-title]")?.textContent || "reflection question record").toLowerCase());
    }
    syncViewResponses();
    if (responsesOpen) {
      rqFlowCard?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      rqFlowCard?.classList.remove("is-flash"); void rqFlowCard?.offsetWidth; rqFlowCard?.classList.add("is-flash");
    }
  });
  // Reflection Questions widget: hovering (or focusing) an "Answered" badge shows the answer in a popover (user, 2026-10-26).
  // v2: a Q&A card that grows with the answer (440–640px). Moving the pointer into it pins it, so the text can be selected
  // and copied; it then closes with ✕, Esc or a click outside.
  (function setupRqAnswerPopover() {
    if (!widgetList) return;
    const pop = document.createElement("div");
    pop.className = "rq-answer-pop";
    pop.id = "rq-answer-pop";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Reflection question answer");
    pop.hidden = true;
    pop.innerHTML = '<span class="rqp-arrow" aria-hidden="true"></span>' +
      '<header class="rqp-top"><span class="rqp-src" data-rqp-src></span><span class="rqp-at" data-rqp-at></span>' +
      '<button type="button" class="rqp-close" data-rqp-close aria-label="Close"><i data-lucide="x"></i></button></header>' +
      '<div class="rqp-qa">' +
        '<div class="rqp-row rqp-q"><span class="rqp-tag" title="Question"><i data-lucide="circle-help"></i></span><p data-rqp-q></p></div>' +
        '<div class="rqp-row rqp-a"><span class="rqp-tag" title="Answer"><i data-lucide="corner-down-right"></i></span><div class="rqp-answer"><p data-rqp-a></p>' +
          // documents the claimant uploaded for this question, inside the answer under a dashed line (option A, user 2026-10-26)
          '<div class="rqp-docs" data-rqp-docs hidden><ul data-rqp-doc-list aria-label="Uploaded by the claimant"></ul></div></div></div>' +
      '</div>' +
      '<footer class="rqp-bottom"><span class="rqp-avatar" data-rqp-initials></span><span><b data-rqp-by></b><small data-rqp-role></small></span></footer>';
    document.body.appendChild(pop);
    let anchorEl = null, pinned = false, hideTimer = null;
    const place = () => {
      if (!anchorEl) return;
      const r = anchorEl.getBoundingClientRect();
      const w = pop.offsetWidth, h = pop.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight;
      let left = r.left - w - 14, top = Math.min(Math.max(8, r.top + r.height / 2 - 30), vh - h - 8), side = "left";
      if (left < 8) { left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), vw - w - 8); top = r.bottom + 10; side = "below"; }
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
      pop.dataset.side = side;
      pop.style.setProperty("--arrow-y", `${Math.round(Math.min(Math.max(18, r.top + r.height / 2 - top), h - 18))}px`);
      pop.style.setProperty("--arrow-x", `${Math.round(Math.min(Math.max(18, r.left + r.width / 2 - left), w - 18))}px`);
    };
    const show = (badge) => {
      const item = badge.closest("[data-widget-question]");
      if (!item?.dataset.answer) return;
      window.clearTimeout(hideTimer);
      anchorEl = badge; pinned = false;
      const answer = item.dataset.answer, by = item.dataset.answerBy || "", source = item.dataset.answerSource || "";
      // wider for longer answers
      pop.style.width = `${Math.min(640, Math.max(440, 380 + answer.length * 1.6))}px`;
      pop.querySelector("[data-rqp-q]").textContent = item.getAttribute("data-widget-question") || "";
      pop.querySelector("[data-rqp-a]").textContent = answer;
      let docs = [];
      try { docs = JSON.parse(item.dataset.answerDocs || "[]"); } catch (e) { docs = []; }
      pop.querySelector("[data-rqp-docs]").hidden = !docs.length;
      pop.querySelector("[data-rqp-doc-list]").innerHTML = docs.map((d) => `<li class="rqp-doc" title="Uploaded by the claimant: ${escapeHtml(d)}"><i data-lucide="paperclip"></i><span class="rqp-doc-name">${escapeHtml(d)}</span></li>`).join("");
      pop.querySelector("[data-rqp-at]").textContent = item.dataset.answerAt || "";
      const src = pop.querySelector("[data-rqp-src]");
      const call = /call/i.test(source);
      src.innerHTML = `<i data-lucide="${call ? "phone-call" : "message-square-reply"}"></i>`;
      src.append(source || "Answer");
      pop.dataset.source = call ? "call" : "claimant";
      const name = by.replace(/\s*\(.*\)\s*$/, "");
      pop.querySelector("[data-rqp-initials]").textContent = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
      pop.querySelector("[data-rqp-by]").textContent = name;
      const via = by.match(/\(via ([^)]+)\)/);
      pop.querySelector("[data-rqp-role]").textContent = via ? `Claimant · recorded by ${via[1]}` : "Claimant";
      refreshIcons();
      pop.hidden = false;
      badge.setAttribute("aria-expanded", "true");
      place();
    };
    const hide = () => {
      window.clearTimeout(hideTimer);
      anchorEl?.setAttribute("aria-expanded", "false");
      pop.hidden = true; anchorEl = null; pinned = false;
    };
    const hideSoon = () => { if (!pinned) { window.clearTimeout(hideTimer); hideTimer = window.setTimeout(hide, 220); } };
    widgetList.addEventListener("mouseover", (e) => { const b = e.target.closest("[data-rq-answer-pop]"); if (b && b !== anchorEl) show(b); else if (b) window.clearTimeout(hideTimer); });
    widgetList.addEventListener("mouseout", (e) => { const b = e.target.closest("[data-rq-answer-pop]"); if (b && !b.contains(e.relatedTarget) && !pop.contains(e.relatedTarget)) hideSoon(); });
    widgetList.addEventListener("focusin", (e) => { const b = e.target.closest("[data-rq-answer-pop]"); if (b) show(b); });
    widgetList.addEventListener("click", (e) => { const b = e.target.closest("[data-rq-answer-pop]"); if (b) { show(b); pinned = true; } });
    // entering the popover pins it, so the answer can be selected and copied
    pop.addEventListener("mouseenter", () => { window.clearTimeout(hideTimer); pinned = true; });
    pop.querySelector("[data-rqp-close]").addEventListener("click", (e) => { e.stopPropagation(); hide(); });
    document.addEventListener("pointerdown", (e) => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest("[data-rq-answer-pop]")) hide(); }, true);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) hide(); });
    window.addEventListener("scroll", () => { if (!pop.hidden) place(); }, true);
    window.addEventListener("resize", () => { if (!pop.hidden) place(); });
  })();
  // Banner shows notification only — click does not open popup modal (removed)
  // Top-bar notice slot: one line with ellipsis — keep the full message available on hover
  (function syncNoticeTooltips() {
    const center = document.querySelector("[data-notice-center]");
    if (!center) return;
    const sync = () => center.querySelectorAll(".banner-notification").forEach((n) => { n.title = n.textContent.replace(/\s+/g, " ").trim(); });
    new MutationObserver(sync).observe(center, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden"] });
    sync();
  })();
  document.querySelector("[data-dismiss-notification]")?.addEventListener("click", () => {
    if (bannerNotification) {
      bannerNotification.hidden = true;
      bannerNotification.classList.remove("highlight");
    }
    if (notificationTimer) window.clearTimeout(notificationTimer);
  });
  // Keep initial "Open" as per spec; if already answered exists, we keep "Open" until action — no auto switch on load
  document.querySelector("[data-rq-add-form]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (completedRounds >= maxRounds && followupGeneratedCount >= maxFollowups) return;
    const input = event.currentTarget.querySelector("input");
    const question = input?.value.trim();
    if (!question || !rqQuestionList) return;
    const item = document.createElement("div");
    const questionId = `rq-custom-${Date.now()}`;
    item.className = "rq-question is-custom";
    item.dataset.rqItem = questionId;
    item.innerHTML = `<input id="${questionId}" type="checkbox" data-rq-question="${escapeHtml(question)}" data-rq-origin="adjudicator" checked><label class="rq-question-thread" for="${questionId}"><span class="rq-message question"><span class="rq-bubble"><strong>${escapeHtml(question)}</strong></span></span></label><span class="rq-meta-right"><em class="rq-origin">Adjudicator</em></span><button class="rq-remove" type="button" data-remove-rq aria-label="Remove question"><i data-lucide="trash-2"></i></button>`;
    rqQuestionList.appendChild(item);
    if (widgetList) {
      const wItem = document.createElement("div");
      wItem.className = "rq-status-item";
      wItem.dataset.widgetQuestion = question;
      wItem.dataset.origin = "adjudicator";
      wItem.innerHTML = `<i data-lucide="message-circle-question"></i><span><strong>${escapeHtml(question)}</strong><span class="rq-meta"><em class="rq-origin">Adjudicator</em></span></span>`;
      widgetList.appendChild(wItem);
      updateReviewButton();
    }
    updateRqCounts();
    input.value = "";
    syncHandleAnswerFields();
    refreshIcons();
    item.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  rqQuestionList?.addEventListener("click", (event) => {
    const removeButton = event.target.closest("[data-remove-rq]");
    if (!removeButton) return;
    const row = removeButton.closest(".rq-question");
    const qText = row?.querySelector("[data-rq-question]")?.getAttribute("data-rq-question") || row?.querySelector("strong")?.textContent?.trim() || "";
    row?.remove();
    if (qText && widgetList) {
      const toRemove = Array.from(widgetList.querySelectorAll("[data-widget-question]")).find((el) => el.getAttribute("data-widget-question") === qText);
      if (toRemove) toRemove.remove();
      updateReviewButton();
      updateRqCounts();
      refreshIcons();
    }
  });

  // === Confirmation dialog for the reflection-question actions (Send to Claimant, Save Responses, Proceed without, Remove question) ===
  // Confirmation POPOVER: a small card with an arrow, anchored to the button that was clicked (the button stays visible).
  // Opens above the button (below when there is no room), follows it on scroll / resize. Esc or a click outside cancels.
  // The button comes from the last click (capture listener); a keyboard shortcut (e.g. Ctrl+Enter) has no button,
  // so it falls back to the centred dialog below.
  let lastActionTarget = null;
  document.addEventListener("click", (event) => { if (event.isTrusted) lastActionTarget = event.target; }, true);
  document.addEventListener("keydown", (event) => { if (event.key !== "Tab") lastActionTarget = null; }, true);
  function inlineConfirmAnchor() {
    let el = lastActionTarget?.closest?.("button");
    if (!el || !el.isConnected || el.closest("[data-confirm-popover]")) return null;
    const menu = el.closest("[data-rq-menu]");
    if (menu) el = menu.querySelector("[data-rq-menu-toggle]"); // a dropdown item: anchor on the dropdown trigger
    return el && el.offsetParent !== null ? el : null;
  }
  function popoverConfirm(anchor, { message, short, tone, icon }) {
    return new Promise((resolve) => {
      document.querySelector("[data-confirm-popover]")?.__cancel?.();
      const text = short || message.replace(/^Are you sure you want to /i, "").replace(/^./, (c) => c.toUpperCase());
      const pop = document.createElement("div");
      pop.className = `ci-popover${tone === "danger" ? " is-danger" : ""}`;
      pop.dataset.confirmPopover = "";
      pop.setAttribute("role", "alertdialog");
      pop.setAttribute("aria-modal", "false");
      pop.setAttribute("aria-label", message);
      pop.innerHTML = `<span class="ci-pop-arrow" aria-hidden="true"></span>` +
        `<div class="ci-pop-body"><span class="ci-pop-icon"><i data-lucide="${icon || "circle-help"}"></i></span><div class="ci-pop-copy"><span class="ci-pop-eyebrow">${tone === "danger" ? "This can't be undone" : "Please confirm"}</span><p class="ci-pop-msg">${escapeHtml(text)}</p></div></div>` +
        '<div class="ci-pop-actions"><button type="button" class="ci-pop-btn cancel" data-pop-no>Cancel</button><button type="button" class="ci-pop-btn ok" data-pop-ok>Confirm</button></div>';
      document.body.appendChild(pop);
      refreshIcons();
      anchor.classList.add("is-confirming");
      const ar = anchor.getBoundingClientRect();
      if (ar.top < 70 || ar.bottom > window.innerHeight) anchor.scrollIntoView({ block: "center", behavior: "instant" }); // keep the button (and its popover) on screen
      const place = () => {
        if (!anchor.isConnected || anchor.offsetParent === null) { finish(false); return; }
        const r = anchor.getBoundingClientRect();
        const vw = document.documentElement.clientWidth, vh = window.innerHeight;
        const w = pop.offsetWidth, h = pop.offsetHeight, gap = 10;
        const below = r.top - h - gap < 70; // not enough room above (under the sticky top bar): open below
        const top = below ? r.bottom + gap : r.top - h - gap;
        const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), vw - w - 8);
        pop.style.top = `${Math.round(Math.min(top, vh - h - 8))}px`;
        pop.style.left = `${Math.round(left)}px`;
        pop.classList.toggle("is-below", below);
        pop.style.setProperty("--arrow-x", `${Math.round(Math.min(Math.max(16, r.left + r.width / 2 - left), w - 16))}px`);
      };
      const onKey = (event) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); finish(false); } };
      const onOutside = (event) => { if (!pop.contains(event.target)) finish(false); };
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
        if (!result) anchor.focus?.({ preventScroll: true });
        resolve(result);
      }
      pop.__cancel = () => finish(false);
      pop.querySelector("[data-pop-ok]").addEventListener("click", (event) => { event.stopPropagation(); finish(true); });
      pop.querySelector("[data-pop-no]").addEventListener("click", (event) => { event.stopPropagation(); finish(false); });
      document.addEventListener("keydown", onKey, true);
      window.setTimeout(() => document.addEventListener("pointerdown", onOutside, true));
      window.addEventListener("scroll", place, true);
      window.addEventListener("resize", place);
      place();
      pop.querySelector(tone === "danger" ? "[data-pop-no]" : "[data-pop-ok]").focus({ preventScroll: true });
    });
  }
  function confirmAction({ message = "Are you sure you want to continue?", confirmLabel = "Confirm", tone = "primary", icon = "circle-help", short = "" }) {
    const anchor = inlineConfirmAnchor();
    if (anchor) return popoverConfirm(anchor, { message, short, tone, icon });
    return new Promise((resolve) => {
      let backdrop = document.querySelector("[data-confirm-backdrop]");
      if (!backdrop) {
        backdrop = document.createElement("div");
        backdrop.className = "ci-confirm-backdrop";
        backdrop.dataset.confirmBackdrop = "";
        backdrop.hidden = true;
        backdrop.innerHTML = '<section class="ci-confirm" role="alertdialog" aria-modal="true" aria-labelledby="ci-confirm-msg">' +
          '<span class="ci-confirm-icon" data-confirm-icon></span>' +
          '<div class="ci-confirm-copy"><p id="ci-confirm-msg"></p></div>' +
          '<footer><button type="button" class="button secondary" data-confirm-cancel>Cancel</button><button type="button" class="button" data-confirm-ok></button></footer></section>';
        document.body.appendChild(backdrop);
      }
      const dialog = backdrop.querySelector(".ci-confirm");
      const okBtn = backdrop.querySelector("[data-confirm-ok]");
      const cancelBtn = backdrop.querySelector("[data-confirm-cancel]");
      backdrop.querySelector("#ci-confirm-msg").textContent = message;
      okBtn.textContent = confirmLabel;
      dialog.dataset.tone = tone;
      backdrop.querySelector("[data-confirm-icon]").innerHTML = `<i data-lucide="${icon}"></i>`;
      refreshIcons();
      const previouslyFocused = document.activeElement;
      const finish = (result) => {
        backdrop.hidden = true;
        okBtn.removeEventListener("click", onOk);
        cancelBtn.removeEventListener("click", onCancel);
        backdrop.removeEventListener("click", onBackdrop);
        document.removeEventListener("keydown", onKey, true);
        previouslyFocused?.focus?.({ preventScroll: true });
        resolve(result);
      };
      const onOk = () => finish(true);
      const onCancel = () => finish(false);
      const onBackdrop = (event) => { if (event.target === backdrop) finish(false); };
      const onKey = (event) => {
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); finish(false); }
        if (event.key === "Tab") { // keep focus inside the dialog
          const items = [cancelBtn, okBtn];
          const idx = items.indexOf(document.activeElement);
          event.preventDefault();
          items[(idx + (event.shiftKey ? items.length - 1 : 1)) % items.length].focus();
        }
      };
      okBtn.addEventListener("click", onOk);
      cancelBtn.addEventListener("click", onCancel);
      backdrop.addEventListener("click", onBackdrop);
      document.addEventListener("keydown", onKey, true);
      backdrop.hidden = false;
      (tone === "danger" ? cancelBtn : okBtn).focus();
    });
  }
  // Proceed without: confirm, then let the existing handler run once. Send to Claimant and Save Responses run straight
  // away, no confirm (user, 2026-10-22).
  let rqSendConfirmed = false;
  document.querySelector("[data-send-rq]")?.addEventListener("click", (event) => {
    if (rqSendConfirmed) { rqSendConfirmed = false; return; }
    const sendBtn = event.currentTarget;
    const checked = Array.from(rqQuestionList?.querySelectorAll("input[type='checkbox']:checked") || []);
    let spec = null;
    if (selectedRqAction === "proceed") {
      spec = {
        message: "Are you sure you want to proceed to adjudication without considering the reflection questions?", icon: "arrow-right",
      };
    }
    if (!spec) return; // Send / Save Responses (or not valid yet): the existing handler runs as is
    event.stopImmediatePropagation();
    confirmAction(spec).then((ok) => { if (ok) { rqSendConfirmed = true; sendBtn.click(); } });
  });
  // Remove question: confirm first
  let rqRemoveConfirmed = false;
  rqQuestionList?.addEventListener("click", (event) => {
    const removeButton = event.target.closest("[data-remove-rq]");
    if (!removeButton) return;
    if (rqRemoveConfirmed) { rqRemoveConfirmed = false; return; }
    event.stopImmediatePropagation();
    confirmAction({
      message: "Are you sure you want to remove this question?", tone: "danger", icon: "trash-2",
    }).then((ok) => { if (ok) { rqRemoveConfirmed = true; removeButton.click(); } });
  }, true);

  // Cancel (footer): back to the default card — question preview, "Choose how to proceed" — and clear what was entered.
  // Asks first when anything was entered; logged call attempts are records and stay.
  function rqHasInput() {
    const typed = (el) => Boolean(el && el.value.trim());
    return Boolean(rqQuestionList?.querySelector("input[type='checkbox']:checked, .rq-question.is-custom"))
      || Array.from(rqQuestionList?.querySelectorAll("[data-handle-answer]") || []).some(typed)
      || Boolean(callOutcome) || Boolean(callAck?.checked) || typed(callNote) || typed(document.querySelector("[data-rq-add-form] input"));
  }
  function resetRqWorkspace() {
    rqQuestionList?.querySelectorAll(".rq-question.is-custom").forEach((row) => {
      const qText = row.querySelector("[data-rq-question]")?.getAttribute("data-rq-question") || "";
      row.remove();
      Array.from(widgetList?.querySelectorAll("[data-widget-question]") || []).find((el) => el.getAttribute("data-widget-question") === qText)?.remove();
    });
    rqQuestionList?.querySelectorAll("input[type='checkbox']").forEach((cb) => { cb.checked = false; });
    rqQuestionList?.querySelectorAll("[data-handle-answer-wrap]").forEach((wrap) => wrap.remove());
    document.querySelectorAll("[data-rq-call-opt] input").forEach((i) => { i.checked = false; });
    callOutcome = "";
    const addInput = document.querySelector("[data-rq-add-form] input");
    if (addInput) addInput.value = "";
    resetCallAck();
    const statusEl = document.querySelector("[data-rq-status]");
    if (statusEl) statusEl.textContent = "";
    rqModeChosen = false;
    rqModeCollapsed = false;
    syncRqMenu(true);
    syncRqMode();
    syncHandleAnswerFields();
    setRqToggleIcon(true, "reflection question options");
    updateRqCounts();
    updateReviewButton();
    refreshIcons();
  }
  document.querySelector("[data-rq-cancel]")?.addEventListener("click", () => {
    if (!rqHasInput()) { resetRqWorkspace(); return; }
    confirmAction({
      message: "Are you sure you want to cancel? Everything you entered will be cleared.", short: "Clear everything you entered?", tone: "danger", icon: "rotate-ccw",
    }).then((ok) => { if (ok) resetRqWorkspace(); });
  });

  // Claimant answers written by the claimant pages (another tab) arrive as storage events
  let applyClaimantReply = null;
  window.addEventListener("storage", (event) => {
    if (!window.ciReflection || event.key !== window.ciReflection.KEY || !applyClaimantReply) return;
    applyClaimantReply(window.ciReflection.read());
  });
  // A new adjudication session starts without a request from an earlier demo (this page keeps its state in memory only)
  if (document.querySelector("[data-decision-card]")) window.ciReflection?.clear();

  document.querySelector("[data-send-rq]")?.addEventListener("click", () => {
    // Branch by selected action
    const statusEl = document.querySelector("[data-rq-status]");
    if (selectedRqAction === 'handle') {
      const checked = Array.from(rqQuestionList?.querySelectorAll("input[type='checkbox']:checked") || []);
      if (!checked.length) {
        if (statusEl) statusEl.textContent = "Select or add at least one question and enter the claimant response.";
        return;
      }
      const entries = [];
      let missing = null;
      checked.forEach((input) => {
        const row = input.closest(".rq-question");
        const box = row?.querySelector("[data-handle-answer]");
        const answer = box?.value.trim() || "";
        if (!answer && !missing) missing = box;
        entries.push({
          q: input.getAttribute("data-rq-question") || row?.querySelector("strong")?.textContent?.trim() || "",
          origin: input.getAttribute("data-rq-origin") || "ai",
          answer,
        });
      });
      if (missing) {
        if (statusEl) statusEl.textContent = "Enter the claimant response for every selected question.";
        missing.focus();
        return;
      }
      const dateStr = getRoundDateStr();
      contactLog.push({ type: "call", outcome: "answered", note: `${entries.length} question${entries.length === 1 ? "" : "s"} answered on the call`, at: dateStr });
      callWindowEnd = null;
      const targetRound = completedRounds ? completedRounds : 1;
      entries.forEach((entry) => {
        const originLabel = entry.origin === "ai" ? "AI Generated" : "Adjudicator";
        roundHistory[targetRound].answered.push({ q: entry.q, origin: entry.origin, answer: entry.answer, date: dateStr, answerBy: "Paul Nader (via Sarah Johnson)", onBehalf: "Sarah Johnson", originLabel });
        const ansItem = document.createElement("div");
        ansItem.className = "rq-question";
        ansItem.dataset.round = String(targetRound);
        ansItem.innerHTML = `<div class="rq-question-thread"><span class="rq-message question"><span class="rq-bubble"><strong>${escapeHtml(entry.q)}</strong></span></span><span class="rq-message answer"><span class="rq-bubble"><b>Paul Nader (via Sarah Johnson) <span class="rq-answer-date">${escapeHtml(dateStr)}</span> <span class="rq-business-badge mini">On behalf</span></b><span>${escapeHtml(entry.answer)}</span></span></span></div><span class="rq-meta-right"><em class="rq-origin">${originLabel}</em> <span class="rq-business-badge mini">On behalf</span></span>`;
        (document.querySelector(`[data-answered-round-list="${targetRound}"]`) || answeredList)?.appendChild(ansItem);
        pushAudit("Call Claimant — Answered on behalf", `"${entry.q}" → "${entry.answer}"`);
        setWidgetState(widgetQuestionEl(entry.q), "answered", { title: `Answered on the claimant's behalf ${dateStr}`, answer: entry.answer, by: "Paul Nader (via Sarah Johnson)", at: dateStr, source: "Answered on call" });
      });
      widgetList?.querySelectorAll("[data-widget-question]:not([data-state])").forEach((el) => { el.hidden = true; });
      updateAnsweredEmpty();
      updateBusinessStatus('handled');
      updateAdjudicationLock();
      updateResponseCard();
      if (statusEl) statusEl.textContent = `Call answered — ${entries.length} response${entries.length === 1 ? "" : "s"} saved.`;
      // answered questions keep their look in the rail widget; the work list is locked
      if (rqQuestionList) {
        rqQuestionList.querySelectorAll(".rq-question").forEach(el => {
          el.classList.add("is-faded");
          el.style.opacity = "0.55";
          el.style.pointerEvents = "none";
          const cb = el.querySelector("input[type='checkbox']");
          if (cb) { cb.checked = false; cb.disabled = true; }
          const wrap = el.querySelector("[data-handle-answer-wrap]");
          if (wrap) wrap.hidden = true;
        });
      }
      updateReviewButton();
      refreshIcons();
      window.setTimeout(() => {
        setRqFlowOpen(false);
        rqFlowCard?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 600);
      return;
    }
    if (selectedRqAction === 'proceed') {
      pushAudit("Proceed Without Reflection Questions", "Adjudicator chose to proceed without sending questions");
      updateBusinessStatus('proceeded');
      updateAdjudicationLock();
      if (statusEl) statusEl.textContent = "Proceeding without reflection questions — audited.";
      // keep questions visible but faded (no delete)
      if (widgetList) {
        widgetList.querySelectorAll("[data-widget-question]").forEach(el => {
          el.classList.add("is-faded");
          el.style.opacity = "0.55";
          el.style.pointerEvents = "none";
        });
      }
      if (rqQuestionList) {
        rqQuestionList.querySelectorAll(".rq-question").forEach(el => {
          el.classList.add("is-faded");
          el.style.opacity = "0.55";
          el.style.pointerEvents = "none";
          const cb = el.querySelector("input[type='checkbox']");
          if (cb) { cb.checked = false; cb.disabled = true; }
        });
      }
      updateReviewButton();
      updateBusinessStatus('proceeded');
      setRqFlowOpen(false); // close at once: no confirm step, nothing left to show in the workspace
      return;
    }
    // send branch
    if (completedRounds >= maxRounds) {
      if (statusEl) statusEl.textContent = "Limit reached — maximum follow-ups already sent.";
      return;
    }
    const checkedInputs = Array.from(rqQuestionList?.querySelectorAll("input:checked") || []);
    if (checkedInputs.length === 0) {
      if (statusEl) statusEl.textContent = "Select one or more questions for Send to Claimant.";
      return;
    }
    const sendRound = currentRound;
    const dateStr = getRoundDateStr();
    if (statusEl) statusEl.textContent = `Send to Claimant: ${checkedInputs.length} question${checkedInputs.length === 1 ? "" : "s"} sent.`;
    const roundSentList = document.querySelector(`[data-sent-round-list="${sendRound}"]`);
    checkedInputs.forEach((input) => {
      const row = input.closest(".rq-question");
      const q = input.getAttribute("data-rq-question") || row?.querySelector("strong")?.textContent?.trim() || "";
      const origin = input.getAttribute("data-rq-origin") || "ai";
      const originLabel = origin === "ai" ? "AI Generated" : "Adjudicator";
      const originClass = origin === "ai" ? "ai" : "";
      roundHistory[sendRound].sent.push({ q, origin, date: dateStr });
      const sentItem = document.createElement("div");
      sentItem.className = "rq-question";
      sentItem.dataset.sentQuestion = q;
      sentItem.dataset.sentOrigin = origin;
      sentItem.dataset.round = String(sendRound);
      sentItem.innerHTML = `<div class="rq-question-thread"><span class="rq-message question"><span class="rq-bubble"><strong>${escapeHtml(q)}</strong></span></span></div><span class="rq-meta-right"><em class="rq-origin ${originClass}">${originLabel}</em> <span class="rq-business-badge mini">Send to Claimant</span></span>`;
      if (roundSentList) roundSentList.appendChild(sentItem);
      else sentList?.appendChild(sentItem);
      if (row) {
        row.classList.add("is-faded");
        row.style.opacity = "0.55";
        row.style.pointerEvents = "none";
        const cb = row.querySelector("input[type='checkbox']");
        if (cb) { cb.checked = false; cb.disabled = true; }
      }
      if (widgetList && q) {
        setWidgetState(widgetQuestionEl(q), "sent", { title: `Sent to the claimant ${dateStr}` });
      }
    });
    // Only the sent questions stay in the rail widget (earlier sent / answered ones are kept)
    widgetList?.querySelectorAll("[data-widget-question]:not([data-state])").forEach((el) => { el.hidden = true; });
    // Hand the questions to the claimant side (claims list banner + response page) through the shared channel
    const rqRequestId = `rq-${Date.now()}`;
    const rqPublished = checkedInputs.map((input, i) => ({
      id: `${rqRequestId}-${i + 1}`,
      text: input.getAttribute("data-rq-question") || input.closest(".rq-question")?.querySelector("strong")?.textContent?.trim() || "",
      origin: input.getAttribute("data-rq-origin") || "ai",
      answer: null,
      answeredAt: null,
    }));
    window.ciReflection?.write({
      id: rqRequestId,
      round: sendRound,
      claimLabel: "Aug 2–Aug 8, 2026", // matches the claims-list row
      claimPeriod: "08/02/2026–08/08/2026", // shown to the claimant (US date format)
      claimType: "Weekly Eligibility",
      weekEnding: "08/08/2026",
      sentAt: new Date().toISOString(),
      dueAt: new Date(Date.now() + RESPONSE_DEADLINE_MS).toISOString(),
      sentBy: "Sarah Johnson",
      status: "sent",
      questions: rqPublished,
    });
    completedRounds += 1;
    currentRound = Math.min(completedRounds + 1, maxRounds + 1);
    if (widgetList) { updateReviewButton(); refreshIcons(); }
    updateRqCounts();
    updateSentEmpty();
    const missedCalls = contactLog.filter((c) => c.type === "call" && c.outcome === "no-answer").length;
    if (missedCalls) {
      contactLog.push({ type: "email", outcome: "sent", note: `${checkedInputs.length} question${checkedInputs.length === 1 ? "" : "s"} sent to the claimant portal after ${missedCalls} unanswered call${missedCalls === 1 ? "" : "s"}; expiry restarts now`, at: dateStr });
      callWindowEnd = null;
    }
    sentAtStr = dateStr;
    pushAudit("Send to Claimant", missedCalls ? `${checkedInputs.length} question(s) sent to the claimant portal after ${missedCalls} unanswered call(s) — expiry restarted from send time` : `${checkedInputs.length} question(s) sent — Response Not Received`);
    updateBusinessStatus('sent');
    updateAdjudicationLock();
    updateReviewButton();
    refreshIcons();
    window.setTimeout(() => setRqFlowOpen(false), 650);
    // start deadline timer
    if (deadlineTimer) clearTimeout(deadlineTimer);
    currentDeadline = Date.now() + RESPONSE_DEADLINE_MS;
    deadlineTimer = window.setTimeout(() => {
      if (rqBusinessStatus === 'sent') {
        closeExpiredRequest(); // no response by the deadline: closed automatically, adjudication unlocks
        updateAdjudicationLock();
      }
    }, RESPONSE_DEADLINE_MS);
    // Manual test trigger: small round icon near banner (no auto)
    const testIcon = document.querySelector("[data-test-answer]");
    const doClaimantAnswer = (realAnswers) => {
      const real = Array.isArray(realAnswers) ? realAnswers : null; // null = the demo icon (sample answers)
      if (rqBusinessStatus !== 'sent') return;
      const sentItems = Array.from((document.querySelector(`[data-sent-round-list="${sendRound}"]`) || sentList)?.children || []);
      const toAnswer = sentItems.filter((el) => !el.dataset.round || Number(el.dataset.round) === sendRound);
      if (!toAnswer.length) return;
      const sampleAnswers = [];
      toAnswer.forEach((sItem) => {
        const q = sItem.dataset.sentQuestion || sItem.querySelector("strong")?.textContent?.trim() || "";
        const origin = sItem.dataset.sentOrigin || "ai";
        const originLabel = origin === "ai" ? "AI Generated" : "Adjudicator";
        const originClass = origin === "ai" ? "ai" : "";
        const lower = q.toLowerCase();
        let answerText = "Acknowledged. No additional restrictions reported.";
        if (lower.includes("refuse")) answerText = "No, no suitable work was refused.";
        else if (lower.includes("available")) answerText = "Yes, available after discharge on 08/05 with no restrictions.";
        else if (lower.includes("restriction")) answerText = "No restrictions; cleared to work without limitations.";
        const realAnswer = real?.find((a) => a.text === q);
        if (realAnswer?.answer) answerText = realAnswer.answer;
        // documents uploaded with the answer (claimant page: q.attachments = names); the demo icon adds one sample document
        const docs = real ? (realAnswer?.attachments || []) : lower.includes("available") ? ["Discharge clearance note"] : [];
        sampleAnswers.push({ text: q, answer: answerText });
        const answeredAt = realAnswer?.answeredAt ? new Date(realAnswer.answeredAt) : new Date();
        const answeredDateStr = answeredAt.toLocaleString("en-US", { month: "2-digit", day: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
        roundHistory[sendRound].answered.push({ q, origin, answer: answerText, date: answeredDateStr, answerBy: "Paul Nader", originLabel });
        setWidgetState(widgetQuestionEl(q), "answered", { title: `Answered by the claimant ${answeredDateStr}`, answer: answerText, by: "Paul Nader", at: answeredDateStr, source: "Claimant response", docs });
        const ansItem = document.createElement("div");
        ansItem.className = "rq-question";
        ansItem.dataset.round = String(sendRound);
        ansItem.innerHTML = `<div class="rq-question-thread"><span class="rq-message question"><span class="rq-bubble"><strong>${escapeHtml(q)}</strong></span></span><span class="rq-message answer"><span class="rq-bubble"><b>Paul Nader <span class="rq-answer-date">${escapeHtml(answeredDateStr)}</span> <span class="rq-business-badge mini">Response</span></b><span>${escapeHtml(answerText)}</span></span></span></div><span class="rq-meta-right"><em class="rq-origin ${originClass}">${originLabel}</em> <span class="rq-business-badge mini">Response Received</span></span>`;
        const target = document.querySelector(`[data-answered-round-list="${sendRound}"]`) || answeredList;
        target?.appendChild(ansItem);
        sItem.remove();
      });
      updateSentEmpty();
      updateAnsweredEmpty();
      if (deadlineTimer) { clearTimeout(deadlineTimer); deadlineTimer = null; }
      pushAudit("Response Received", `${toAnswer.length} answer(s) view-only`);
      updateBusinessStatus('received');
      updateAdjudicationLock();
      updateResponseCard();
      refreshIcons();
      const ti = document.querySelector("[data-test-answer]");
      if (ti) ti.hidden = true;
      // demo icon: mirror the sample answers on the claimant side so that page stops asking for them
      if (!real) {
        const open = window.ciReflection?.read();
        if (open && open.id === rqRequestId && open.status === "sent") {
          const stamp = new Date().toISOString();
          open.questions.forEach((qq) => { const hit = sampleAnswers.find((a) => a.text === qq.text); qq.answer = hit ? hit.answer : "Acknowledged."; qq.answeredAt = stamp; });
          open.status = "answered"; open.answeredAt = stamp;
          window.ciReflection.write(open);
        }
      }
    };
    // a real answer arriving from the claimant side (storage event in this tab) goes through the same path
    applyClaimantReply = (request) => {
      if (!request || request.id !== rqRequestId || request.status !== "answered") return;
      doClaimantAnswer(request.questions);
    };
    if (testIcon) {
      testIcon.hidden = false;
      testIcon.onclick = () => doClaimantAnswer();
      refreshIcons();
    }
  });

  const questionList = document.querySelector("[data-question-list]");
  document.querySelector("[data-add-question]")?.addEventListener("click", () => {
    if (!questionList) return;
    const number = questionList.querySelectorAll("label").length + 1;
    const label = document.createElement("label");
    label.textContent = `Question ${number}`;
    const textarea = document.createElement("textarea");
    textarea.rows = 2;
    textarea.placeholder = "Add notes here…";
    label.appendChild(textarea);
    questionList.appendChild(label);
    textarea.focus();
  });

  // Claim at a Glance › Current status: "n of N issues resolved", an issue counts once it has an Allow / Deny / Clear decision
  function updateGlanceStatus() {
    const dd = document.querySelector("[data-glance-status]");
    if (!dd) return;
    const blocks = [...document.querySelectorAll("[data-decision-issue-block], .decision-issues [data-issue-card]")];
    const done = blocks.filter((b) => b.dataset.decision).length;
    const tone = done === 0 ? "grey" : done === blocks.length ? "green" : "amber";
    dd.innerHTML = `<span class="ds-chip ${tone}"><i data-lucide="${done === blocks.length ? "circle-check" : "list-checks"}"></i> <b>${done}</b> issue${done === 1 ? "" : "s"} resolved of ${blocks.length}</span>`;
    dd.title = `${done} of ${blocks.length} issues have an adjudicator decision`;
    refreshIcons();
  }
  updateGlanceStatus();

  // Claim at a Glance › Adjudication Readiness: hover / focus the bar for how the % is worked out (user, 2026-10-20).
  // Each issue = average of: facts established (of the facts needed), related documents received (of expected) and
  // reflection questions answered (100% when the issue has none). Overall = average of the three issues. Sample numbers.
  const READINESS_INPUTS = [
    { issue: "Able", facts: [5, 7], docs: [2, 3], rq: [0, 0] },
    { issue: "Available", facts: [2, 4], docs: [1, 2], rq: [1, 1] },
    { issue: "Work Refusal", facts: [3, 4], docs: [2, 3], rq: [1, 1] },
  ];
  (function setupReadinessPopover() {
    const meter = document.querySelector("[data-readiness-meter]");
    if (!meter) return;
    const pct = ([got, of]) => (of ? (got / of) * 100 : 100);
    const rows = READINESS_INPUTS.map((r) => ({ ...r, score: (pct(r.facts) + pct(r.docs) + pct(r.rq)) / 3 }));
    const overall = Math.round(rows.reduce((n, r) => n + r.score, 0) / rows.length);
    meter.querySelector("i").style.width = `${overall}%`;
    meter.querySelector("span").textContent = `${overall}%`;
    meter.setAttribute("aria-valuenow", String(overall));
    const tone = (n) => (n >= 80 ? "ok" : n >= 60 ? "warn" : "bad");
    const cell = ([got, of], none) => (of ? `<b>${got}</b>/${of}` : `<span class="rp-none">${none}</span>`);
    const pop = document.createElement("div");
    pop.className = "ds-ready-pop";
    pop.hidden = true;
    pop.setAttribute("role", "tooltip");
    pop.id = "ds-ready-pop";
    pop.innerHTML = `<div class="rp-head"><b>How Adjudication Readiness is calculated</b><span class="rp-total ${tone(overall)}">${overall}%</span></div>
      <table class="rp-table"><thead><tr><th>Issue</th><th>Facts</th><th>Documents</th><th title="Reflection questions answered">Questions</th><th>Readiness</th></tr></thead>
      <tbody>${rows.map((r) => `<tr><td>${r.issue}</td><td>${cell(r.facts)}</td><td>${cell(r.docs)}</td><td>${cell(r.rq, "None")}</td><td><span class="rp-score ${tone(r.score)}">${Math.round(r.score)}%</span></td></tr>`).join("")}</tbody></table>
      <p class="rp-note">Each issue is the average of facts established, related documents received and reflection questions answered. Overall is the average of the three issues.</p>`;
    document.body.appendChild(pop);
    meter.setAttribute("aria-describedby", pop.id);
    const place = () => {
      const r = meter.getBoundingClientRect();
      const w = pop.offsetWidth, vw = document.documentElement.clientWidth;
      // always opens BELOW the bar (user, 2026-10-20)
      pop.style.left = `${Math.round(Math.min(Math.max(8, r.left), vw - w - 8))}px`;
      pop.style.top = `${Math.round(r.bottom + 10)}px`;
      pop.classList.add("is-below");
    };
    const show = () => { pop.hidden = false; place(); };
    const hide = () => { pop.hidden = true; };
    meter.addEventListener("mouseenter", show);
    meter.addEventListener("mouseleave", hide);
    meter.addEventListener("focus", show);
    meter.addEventListener("blur", hide);
    // (i) icon next to the bar opens the same popover (user, 2026-10-22)
    const info = document.querySelector("[data-readiness-info]");
    if (info) {
      info.setAttribute("aria-describedby", pop.id);
      ["mouseenter", "focus"].forEach((type) => info.addEventListener(type, show));
      ["mouseleave", "blur"].forEach((type) => info.addEventListener(type, hide));
    }
    window.addEventListener("scroll", () => { if (!pop.hidden) place(); }, true);
  })();
  // Decision issue rows (user, 2026-10-22):
  // 1) an "AI Reasoning" badge after the recommendation in the row title; hovering it shows the full AI reasoning in a
  //    popover (the same text as the issue's Reasoning block);
  // 2) first row inside the issue: "Accept Subtype" and "Accept Recommendation" checkboxes, filled from the AI values in
  //    the row title, TICKED by default (accepting the AI, user 2026-10-22). They only capture the adjudicator's acceptance
  //    (changes are logged to window.decisionLog), no other effect yet.
  // Subtypes the adjudicator can pick when they don't accept the AI subtype (sample data; the backend will supply the list)
  const ISSUE_SUBTYPES = {
    able: ["Illness or Injury", "Hospitalization", "Medical restriction", "Pregnancy", "Other"],
    available: ["Family Responsibilities", "Childcare", "Transportation", "Schedule restriction", "Other"],
    refusal: ["Corona Virus Related", "Unsuitable work", "Wage too low", "Distance / commute", "Other"],
    default: ["Other"],
  };
  (function setupDecisionAiHelpers() {
    const blocks = document.querySelectorAll(".decision-issues [data-issue-card]");
    if (!blocks.length) return;
    const pop = document.createElement("div");
    pop.className = "ai-reason-pop";
    pop.id = "ai-reason-pop";
    pop.setAttribute("role", "tooltip");
    pop.hidden = true;
    // Popover (user, 2026-10-22): arrow to the badge, gradient head with the title only, then the reasoning text
    pop.innerHTML = '<span class="arp-arrow" aria-hidden="true"></span>' +
      '<div class="arp-head"><span class="arp-icon"><i data-lucide="sparkles"></i></span><b>AI Reasoning</b></div>' +
      '<p class="arp-text" data-arp-text></p>';
    document.body.appendChild(pop);
    let anchor = null;
    const place = () => {
      if (!anchor) return;
      const r = anchor.getBoundingClientRect();
      const w = pop.offsetWidth, h = pop.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight;
      const below = r.bottom + 10 + h <= vh - 8 || r.top - 10 - h < 8;
      const left = Math.round(Math.min(Math.max(8, r.left - 12), vw - w - 8));
      pop.style.left = `${left}px`;
      pop.style.top = `${Math.round(below ? r.bottom + 10 : r.top - 10 - h)}px`;
      pop.classList.toggle("is-above", !below);
      pop.style.setProperty("--arrow-x", `${Math.round(Math.min(Math.max(16, r.left + r.width / 2 - left), w - 16))}px`);
    };
    const show = (badge, block) => {
      anchor = badge;
      pop.querySelector("[data-arp-text]").textContent = (block.querySelector("[data-decision-reasoning]")?.textContent || "").replace(/\s+/g, " ").trim();
      pop.hidden = false;
      place();
    };
    const hide = () => { pop.hidden = true; anchor = null; };
    window.addEventListener("scroll", () => { if (!pop.hidden) place(); }, true);
    window.addEventListener("resize", () => { if (!pop.hidden) place(); });
    window.decisionLog = window.decisionLog || [];
    blocks.forEach((block) => {
      const ai = block.querySelector(".decision-ai");
      if (!ai) return;
      // 1) AI Reasoning badge (inside the row's toggle button, so it is a span; the hover popover carries the text)
      const badge = document.createElement("span");
      badge.className = "ai-reason-badge";
      badge.setAttribute("aria-describedby", pop.id);
      badge.innerHTML = '<i data-lucide="sparkles"></i><span>AI Reasoning</span>';
      ai.appendChild(badge);
      badge.addEventListener("mouseenter", () => show(badge, block));
      badge.addEventListener("mouseleave", hide);
      // 2) Accept Subtype / Accept Recommendation, values taken from the row title
      const subtype = (ai.querySelector(".iac-sub b")?.textContent || "No issue").trim();
      const recEl = ai.querySelector(".recommendation:not(.is-hidden)");
      const rec = (recEl?.textContent || "No issue found").trim();
      const recTone = recEl?.classList.contains("negative") ? "deny" : recEl?.classList.contains("positive") ? "allow" : "none";
      const row = document.createElement("div");
      row.className = "ai-accept-row";
      row.innerHTML =
        // v2 cards (user, 2026-10-26): a big tick box that reads as clickable and the AI value (no hint line), and — when unticked — the
        // dropdown for the new value inside the same card (no separate row)
        `<div class="ai-accept-card" data-accept-card="subtype"><label class="ai-accept"><input type="checkbox" class="ai-accept-input" data-accept-subtype checked /><span class="ai-check" aria-hidden="true"><i data-lucide="check"></i></span>` +
        `<span class="ai-accept-copy"><span class="ai-accept-title">Accept Subtype <b class="ai-accept-val${subtype === "No issue" ? " none" : ""}"></b></span></span></label></div>` +
        `<div class="ai-accept-card" data-accept-card="decision"><label class="ai-accept"><input type="checkbox" class="ai-accept-input" data-accept-recommendation checked /><span class="ai-check" aria-hidden="true"><i data-lucide="check"></i></span>` +
        `<span class="ai-accept-copy"><span class="ai-accept-title">Accept Decision <b class="ai-accept-val ${recTone}"></b></span></span></label></div>`;
      const vals = row.querySelectorAll(".ai-accept-val");
      vals[0].textContent = subtype;
      vals[1].textContent = rec;
      const body = block.querySelector(".decision-reasoning") || block.querySelector(".issue-detail .issue-tab-panel");
      body?.prepend(row);
      // Override (client, 2026-10-22): both ticked = the AI reasoning stays (Accept Reasoning / Add to Reasoning, not
      // editable). Either unticked = a dropdown for the new subtype and/or decision appears, and the reasoning is blanked
      // so the adjudicator writes their own.
      const options = ISSUE_SUBTYPES[block.dataset.issue] || ISSUE_SUBTYPES.default;
      const pick = document.createElement("div");
      pick.className = "ai-override-row";
      pick.hidden = true;
      pick.innerHTML =
        `<label class="ai-override-field" data-override-subtype-field hidden><span>New subtype</span><select data-override-subtype><option value="">Choose a subtype…</option>${options.filter((o) => o !== subtype).map((o) => `<option>${escapeHtml(o)}</option>`).join("")}</select></label>` +
        // Unticked Accept Decision: a dropdown with all of Allow / Deny / Clear (user, 2026-10-26; it used to leave out the AI's
        // own decision)
        `<label class="ai-override-field" data-override-decision-field hidden><span>New decision</span><select data-override-decision><option value="">Choose a decision…</option>${["Allow", "Deny", "Clear"].map((d) => `<option value="${d}">${d}</option>`).join("")}</select></label>`;
      row.after(pick);
      // the dropdowns live inside their cards now; the old override row stays empty and hidden
      row.querySelector('[data-accept-card="subtype"]').appendChild(pick.querySelector("[data-override-subtype-field]"));
      row.querySelector('[data-accept-card="decision"]').appendChild(pick.querySelector("[data-override-decision-field]"));
      // Discoverability (user, 2026-11-03): new users didn't see that the AI values can be changed. A one-line hint above the
      // cards, and an explicit "Change" button on each card (it unticks the box and opens the dropdown). The button is hidden
      // once the card is changed (CSS); ticking the box again puts the AI value back.
      const help = document.createElement("p");
      help.className = "ai-accept-help";
      help.innerHTML = '<i data-lucide="info"></i><span>Ticked means you agree with the AI. Select the edit icon <i data-lucide="pencil" class="ai-accept-help-icon" aria-hidden="true"></i> to choose a different subtype or decision.</span>';
      row.before(help);
      const changeBtns = {};
      [["subtype", "subtype", subtype], ["decision", "decision", rec]].forEach(([key, word, aiValue]) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ai-change-btn";
        btn.dataset.aiChange = key;
        btn.innerHTML = '<i data-lucide="pencil" aria-hidden="true"></i>';
        btn.setAttribute("aria-label", `Change the ${word} (AI: ${aiValue})`);
        btn.title = `Choose a different ${word}`;
        row.querySelector(`[data-accept-card="${key}"]`).appendChild(btn);
        changeBtns[key] = btn;
      });
      const reasoningBlock = block.querySelector(".decision-reasoning .detail-block");
      const own = document.createElement("div");
      own.className = "reasoning-override";
      own.hidden = true;
      own.innerHTML = '<span class="reasoning-override-badge"><i data-lucide="user-round-pen"></i> Your reasoning</span><textarea data-override-reasoning rows="3" maxlength="2000" placeholder="Explain why you chose a different subtype or decision…"></textarea>';
      reasoningBlock?.appendChild(own);
      const reasoningWrap = block.querySelector(".decision-reasoning");
      // AI reasoning shown again (client, 2026-11-03): heading, the AI text, then Accept / Add to Reasoning below it (the
      // buttons stay in their own row under the text). In override the "Your reasoning" pill takes the heading's place.
      const head = reasoningBlock?.querySelector(".reasoning-head");
      if (head) head.appendChild(own.querySelector(".reasoning-override-badge"));
      const subBox = row.querySelector("[data-accept-subtype]");
      const decBox = row.querySelector("[data-accept-recommendation]");
      const subSel = row.querySelector("[data-override-subtype]");
      const decSel = row.querySelector("[data-override-decision]");
      const ownText = own.querySelector("[data-override-reasoning]");
      const submit = block.querySelector("[data-issue-submit]");
      const note = block.querySelector("[data-issue-submit-note]");
      const aiDecision = rec === "Deny" ? "Deny" : rec === "Allow" ? "Allow" : "Clear";
      // Summary next to Submit (user, 2026-11-03): which issue is being decided and what Submit will save,
      // e.g. "Able · Illness or Injury · Deny"; follows the ticks and dropdowns, and stays after Submit
      const issueName = ai.querySelector("strong")?.textContent.trim() || "Issue";
      const summary = document.createElement("span");
      summary.className = "issue-submit-summary";
      summary.dataset.issueSubmitSummary = "";
      submit?.before(summary);
      const syncSummary = (c) => {
        const decText = c.decision === "Clear" ? "No issue found" : c.decision;
        const tone = c.decision === "Deny" ? "deny" : c.decision === "Allow" ? "allow" : "none";
        summary.innerHTML = `<b class="iss-name"></b><span class="iss-sep" aria-hidden="true">·</span><span class="iss-sub"></span><span class="iss-sep" aria-hidden="true">·</span><span class="iss-dec ${c.decision ? tone : "missing"}"></span>`;
        summary.querySelector(".iss-name").textContent = issueName;
        summary.querySelector(".iss-sub").textContent = c.subtype || "Subtype not chosen";
        summary.querySelector(".iss-sub").classList.toggle("missing", !c.subtype);
        summary.querySelector(".iss-dec").textContent = c.decision ? decText : "Decision not chosen";
        summary.title = `${issueName}: ${c.subtype || "subtype not chosen"}, ${c.decision ? decText : "decision not chosen"}`;
        submit?.setAttribute("aria-label", `Submit ${issueName}: ${c.subtype || "subtype not chosen"}, ${c.decision ? decText : "decision not chosen"}`);
      };
      // what this issue's Submit will save, and what is still missing
      block.__issueChoice = () => {
        const override = !subBox.checked || !decBox.checked;
        const missing = [];
        // worded as steps to record the decision, not as adding something new (user, 2026-11-03)
        if (!subBox.checked && !subSel.value) missing.push("choose the subtype");
        if (!decBox.checked && !decSel.value) missing.push("choose the decision");
        if (override && !ownText.value.trim()) missing.push("give your reasoning");
        return {
          override, missing,
          subtype: subBox.checked ? subtype : subSel.value,
          decision: decBox.checked ? aiDecision : decSel.value,
          reasoning: override ? ownText.value.trim() : "",
          subtypeAccepted: subBox.checked, decisionAccepted: decBox.checked,
        };
      };
      const syncOverride = () => {
        if (block.dataset.issueSubmitted) return;
        const c = block.__issueChoice();
        syncSummary(c);
        pick.hidden = true;
        row.querySelector("[data-override-subtype-field]").hidden = subBox.checked;
        row.querySelector("[data-override-decision-field]").hidden = decBox.checked;
        row.querySelector('[data-accept-card="subtype"]').classList.toggle("is-changed", !subBox.checked);
        row.querySelector('[data-accept-card="decision"]').classList.toggle("is-changed", !decBox.checked);
        reasoningWrap?.classList.toggle("is-override", c.override);
        own.hidden = !c.override;
        // "To record the decision, choose the subtype, choose the decision and give your reasoning."
        const steps = c.missing.length > 1 ? `${c.missing.slice(0, -1).join(", ")} and ${c.missing[c.missing.length - 1]}` : c.missing[0];
        const todo = c.missing.length ? `To record the decision, ${steps}.` : "";
        if (submit) {
          submit.disabled = c.missing.length > 0;
          submit.title = todo;
        }
        if (note) {
          note.textContent = todo || "Saves the decision for this issue only.";
          note.classList.toggle("is-missing", c.missing.length > 0);
        }
      };
      // "No issue found" + a new subtype means there IS an issue, so a decision must be picked too
      subBox.addEventListener("change", () => { if (aiDecision === "Clear" && !subBox.checked && decBox.checked) decBox.checked = false; });
      [subBox, decBox, subSel, decSel].forEach((el) => el?.addEventListener("change", syncOverride));
      // Change: unticks the card's box (same path as clicking the box, so the log and rules still apply) and focuses the dropdown
      Object.entries(changeBtns).forEach(([key, btn]) => btn.addEventListener("click", () => {
        const box = key === "subtype" ? subBox : decBox;
        if (box.disabled || !box.checked) return;
        box.checked = false;
        box.dispatchEvent(new Event("change", { bubbles: true }));
        (key === "subtype" ? subSel : decSel)?.focus();
      }));
      ownText.addEventListener("input", syncOverride);
      syncOverride();
      row.addEventListener("change", (event) => {
        const box = event.target;
        if (!box.matches("input[type='checkbox']")) return;
        const what = box.matches("[data-accept-subtype]") ? `Accept subtype: ${subtype}` : `Accept decision: ${rec}`;
        const entry = { at: new Date().toISOString(), issue: ai.querySelector("strong")?.textContent.trim() || "Issue", action: `${what}${box.checked ? "" : " (unticked)"}` };
        window.decisionLog.push(entry);
        console.info("[decision-log]", entry);
      });
    });
    refreshIcons();
  })();

  // === Adjudicator Decision — per-issue reasoning & determination text ===
  document.querySelectorAll("[data-decision-issue-block], .decision-issues [data-issue-card]").forEach((block) => {
    const toggle = block.querySelector("[data-decision-issue-toggle], [data-issue-toggle]");
    const body = block.querySelector(".decision-issue-body, .issue-detail");
    toggle?.addEventListener("click", () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      const willExpand = !expanded;
      toggle.setAttribute("aria-expanded", String(willExpand));
      if (body) body.hidden = expanded;
      // for issue-card CSS uses .open class, also toggle it for display
      block.classList.toggle("open", willExpand);
      const label = toggle.querySelector(".issue-toggle-label");
      if (label) {
        label.innerHTML = `<span>${willExpand ? "Show Less" : "Show More"}</span><i data-lucide="${willExpand ? "chevron-up" : "chevron-down"}"></i>`;
      }
      refreshIcons();
    });

    const reasoningText = block.querySelector("[data-decision-reasoning]")?.textContent.trim() || "";
    const determinationTextarea = block.querySelector("[data-determination-text]");
    if (determinationTextarea && !determinationTextarea.value) {
      determinationTextarea.value = reasoningText;
    }

    // Per-issue decision (set by the issue's Submit below) — mirrored in the header status badge (right side)
    const statusBadge = block.querySelector("[data-decision-status]");
    const setStatus = (decision) => {
      if (!statusBadge) return;
      const label = decision === "Allow" ? "Allowed" : decision === "Deny" ? "Denied" : decision === "Clear" ? "Cleared" : "Pending";
      statusBadge.className = `decision-status ${decision ? decision.toLowerCase() : "pending"}`;
      statusBadge.textContent = label;
      statusBadge.title = `Adjudicator decision: ${label}`;
    };
    // Decision log: each issue's Submit is recorded here (in memory, no UI yet; the backend will persist it later)
    window.decisionLog = window.decisionLog || [];
    const logDecision = (action, previous) => {
      const entry = { at: new Date().toISOString(), issue: block.querySelector(".decision-ai strong")?.textContent.trim() || "Issue", action, previous: previous || null };
      window.decisionLog.push(entry);
      console.info("[decision-log]", entry);
    };
    // Per-issue Submit (user, 2026-10-22): replaces Allow / Deny / Clear and saves THIS issue's decision only, so the
    // adjudicator can decide the issues one by one. Both boxes ticked = the AI subtype + decision ("No issue found" saves as
    // Cleared) with the AI reasoning. Either unticked = the subtype / decision picked in the dropdowns plus the adjudicator's
    // own reasoning (all required; see block.__issueChoice). The issue then locks, shows its status and closes.
    const submitBtn = block.querySelector("[data-issue-submit]");
    const submitNote = block.querySelector("[data-issue-submit-note]");
    submitBtn?.addEventListener("click", () => {
      if (block.dataset.issueSubmitted || document.querySelector("[data-decision-card]")?.classList.contains("is-locked")) return;
      const choice = block.__issueChoice?.();
      if (!choice || choice.missing.length) return;
      const decision = choice.decision;
      const previous = block.dataset.decision;
      block.dataset.decision = decision;
      block.dataset.issueSubmitted = "true";
      block.__submitted = choice; // prototype hook: what the backend would receive for this issue
      setStatus(decision);
      updateGlanceStatus();
      logDecision(`Submitted: ${decision} · subtype ${choice.subtype}${choice.override ? " · adjudicator override with own reasoning" : " · AI subtype, decision and reasoning accepted"}`, previous);
      block.querySelectorAll("[data-accept-subtype], [data-accept-recommendation], [data-ai-change], [data-override-subtype], [data-override-decision], [data-override-reasoning], [data-determination-text], [data-determination-reset], [data-reasoning-mode]").forEach((el) => { el.disabled = true; });
      block.classList.add("is-issue-submitted");
      submitBtn.disabled = true;
      submitBtn.title = "";
      submitBtn.innerHTML = '<i data-lucide="circle-check-big"></i> Submitted';
      const label = decision === "Allow" ? "Allowed" : decision === "Deny" ? "Denied" : "Cleared";
      if (submitNote) {
        submitNote.classList.remove("is-missing");
        submitNote.textContent = `${label}${choice.override ? " (override)" : ""} · saved ${new Date().toLocaleString("en-US", { month: "2-digit", day: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}`;
      }
      refreshIcons();
      if (toggle?.getAttribute("aria-expanded") === "true") toggle.click();
      // Notification for each issue Submit (user, 2026-10-22). When the last issue is in, it asks for Complete and stays up.
      const all = Array.from(document.querySelectorAll(".decision-issues [data-issue-card]"));
      const left = all.filter((b) => !b.dataset.issueSubmitted).length;
      const title = block.querySelector(".decision-ai strong")?.getAttribute("title") || block.querySelector(".decision-ai strong")?.textContent.trim() || "Issue";
      const saved = `${title}: ${label}${choice.override ? " (override)" : ""} saved.`;
      if (typeof showTopNotice === "function") {
        if (left) showTopNotice(`${saved} ${left} issue${left === 1 ? "" : "s"} left to decide.`, "success", 6000);
        else showTopNotice(`${saved} All issues are decided. Select Complete to finish the decision.`, "warning", 10 * 60 * 1000);
      }
    });

    // AI reasoning response. The Reasoning box lists every entry one by one: the AI reasoning first, then each addition
    // (with the adjudicator's name and date/time in a badge above their text).
    // Accept keeps the reasoning as it is and locks it: nothing more can be added afterwards.
    // The Determination Text is always the AI-generated reasoning only: the adjudicator's additions are not copied into it.
    const REASONING_USER = "Sarah Johnson";
    const acceptBtn = block.querySelector('[data-reasoning-mode="accept"]');
    const addBtn = block.querySelector('[data-reasoning-mode="add"]');
    const reasonForm = block.querySelector("[data-reasoning-reject-form]");
    const reasonText = block.querySelector("[data-reasoning-new-text]");
    const reasonList = block.querySelector("[data-reasoning-list]");
    const additions = []; // { text, user, at }
    let accepted = false;
    const openReasonForm = (open) => {
      if (reasonForm) reasonForm.hidden = !open;
      addBtn?.classList.toggle("selected", open);
      addBtn?.setAttribute("aria-pressed", String(open));
      if (open && reasonText) { reasonText.value = ""; reasonText.focus(); }
    };
    const renderAdditions = () => {
      reasonList?.querySelectorAll(".reasoning-item.is-added").forEach((n) => n.remove());
      additions.forEach((a) => {
        const item = document.createElement("div");
        item.className = "reasoning-item is-added";
        item.innerHTML = `<span class="reasoning-added-badge"><i data-lucide="user-round"></i> ${escapeHtml(a.user)} · ${escapeHtml(a.at)}</span><p></p>`;
        item.querySelector("p").textContent = a.text;
        reasonList?.appendChild(item);
      });
      refreshIcons();
    };
    addBtn?.addEventListener("click", () => {
      if (accepted) return; // accepted reasoning can't be added to
      openReasonForm(reasonForm?.hidden !== false);
    });
    block.querySelector("[data-reasoning-cancel]")?.addEventListener("click", () => openReasonForm(false));
    const saveReasoning = () => {
      const value = reasonText?.value.trim() || "";
      if (!value) { reasonText?.focus(); return; }
      confirmAction({ message: "Are you sure you want to save this reasoning?", icon: "message-square-plus" }).then((ok) => {
        if (!ok) return;
        additions.push({ text: value, user: REASONING_USER, at: getRoundDateStr() });
        renderAdditions();
        openReasonForm(false);
      });
    };
    block.querySelector("[data-reasoning-save]")?.addEventListener("click", saveReasoning);
    reasonText?.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); saveReasoning(); } });
    acceptBtn?.addEventListener("click", () => {
      if (accepted) return;
      accepted = true;
      block.dataset.reasoningAccepted = "true";
      openReasonForm(false);
      acceptBtn.classList.add("selected");
      acceptBtn.setAttribute("aria-pressed", "true");
      acceptBtn.innerHTML = '<i data-lucide="circle-check" style="width:13px;height:13px"></i> Reasoning Accepted';
      refreshIcons();
    });
    // Reset puts the determination text back to the AI-generated reasoning
    block.querySelector("[data-determination-reset]")?.addEventListener("click", () => {
      if (!determinationTextarea) return;
      if (determinationTextarea.value === reasoningText) { determinationTextarea.focus(); return; } // nothing to reset
      confirmAction({ message: "Are you sure you want to reset the determination text?", tone: "danger", icon: "rotate-ccw" }).then((ok) => {
        if (!ok) return;
        determinationTextarea.value = reasoningText;
        determinationTextarea.focus();
      });
    });
  });

  // Relevant Timeline: one-line events (ellipsis, full text on hover), ~5 visible then scroll;
  // "View more" / "View less" shows every event with its full message
  (function setupTimeline() {
    const widget = document.querySelector("[data-timeline-widget]");
    const toggle = widget?.querySelector("[data-timeline-toggle]");
    if (!widget) return;
    widget.querySelectorAll(".rt-item-text").forEach((p) => { p.title = p.textContent.trim(); });
    toggle?.addEventListener("click", () => {
      const willExpand = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(willExpand));
      widget.classList.toggle("is-expanded", willExpand);
      toggle.innerHTML = `<span>${willExpand ? "View less" : "View more"}</span><i data-lucide="${willExpand ? "chevron-up" : "chevron-down"}"></i>`;
      refreshIcons();
    });
  })();

  // === Section Collapse/Expand — Eligibility, Response & Adjudicator Decision headers ===
  document.querySelectorAll("[data-section-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.sectionToggle;
      const body = target === "overview" ? document.querySelector("[data-overview-body]") : target === "eligibility" ? document.querySelector("[data-eligibility-body]") : target === "response" ? document.querySelector("[data-response-body]") : document.querySelector("[data-adjudicator-body]");
      const label = target === "overview" ? "Overview" : target === "eligibility" ? "Eligibility Recommendation" : target === "response" ? (document.querySelector("[data-response-title]")?.textContent || "Record of Reflection Questions") : "Adjudicator Decision";
      const expanded = btn.getAttribute("aria-expanded") === "true";
      const willExpand = !expanded;
      btn.setAttribute("aria-expanded", String(willExpand));
      btn.setAttribute("aria-label", `${willExpand ? "Collapse" : "Expand"} ${label}`);
      if (body) body.hidden = !willExpand;
      // Overview tabs show only while expanded; opening it always lands on the summary
      if (target === "overview") {
        const tabs = document.querySelector("[data-ov-tabs]");
        if (tabs) tabs.hidden = !willExpand;
        if (willExpand) showOverviewPanel("summary");
      }
      // keep inner response-rq-body in sync for legacy handlers
      if (target === "response") {
        const inner = document.querySelector("[data-response-rq-body]");
        if (inner) inner.hidden = !willExpand;
      }
      btn.innerHTML = `<span>${willExpand ? "Collapse" : "Expand"}</span><i data-lucide="${willExpand ? "chevron-up" : "chevron-down"}"></i>`;
      refreshIcons();
    });
  });
  // Page opens with Eligibility Recommendation EXPANDED (its issue cards stay collapsed) and Adjudicator Decision collapsed
  ["adjudicator"].forEach((name) => {
    const btn = document.querySelector(`[data-section-toggle="${name}"]`);
    if (btn?.getAttribute("aria-expanded") === "true") btn.click();
  });

  // Readiness tile progress bar → open that issue in Eligibility Recommendation
  document.querySelectorAll("[data-ds-tiles] .ds-tile[data-ds-issue] > .ds-meter").forEach((meter) => {
    const issue = meter.closest("[data-ds-issue]").dataset.dsIssue;
    const open = () => {
      const sectionBtn = document.querySelector('[data-section-toggle="eligibility"]');
      if (sectionBtn?.getAttribute("aria-expanded") === "false") sectionBtn.click();
      const card = document.querySelector(`.eligibility-section [data-issue-card][data-issue="${issue}"]`);
      if (!card) return;
      if (!card.classList.contains("open")) card.querySelector("[data-issue-toggle]")?.click();
      card.scrollIntoView({ behavior: "smooth", block: "start" });
      card.classList.remove("is-flash");
      void card.offsetWidth;
      card.classList.add("is-flash");
    };
    meter.setAttribute("tabindex", "0");
    meter.addEventListener("click", open);
    meter.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });

  document.querySelectorAll("[data-toggle]").forEach((toggle) => {
    toggle
      .querySelectorAll("button")
      .forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          String(
            button.classList.contains("selected-yes") ||
              button.classList.contains("selected-no"),
          ),
        ),
      );
    toggle.querySelectorAll("button").forEach((button) =>
      button.addEventListener("click", () => {
        toggle.querySelectorAll("button").forEach((item) => {
          item.className = "";
          item.setAttribute("aria-pressed", "false");
        });
        button.className =
          button.textContent.trim() === "Yes" ? "selected-yes" : "selected-no";
        button.setAttribute("aria-pressed", "true");
      }),
    );
  });

  document
    .querySelector("[data-week-form]")
    ?.addEventListener("submit", (event) => {
      event.preventDefault();
      go("claimant-chat.html");
    });

  document.querySelectorAll("[data-date-picker]").forEach((input) => {
    input.addEventListener("click", () => {
      if (typeof input.showPicker !== "function") return;
      try {
        input.showPicker();
      } catch (error) {
        /* native picker remains available */
      }
    });
  });

  const chatForm = document.querySelector("[data-chat-form]");
  const chatPanel = document.querySelector(".chat-panel");
  // Review & Certify (client, 2026-10-23): no in-chat panel and no /end command any more. The message area's button opens
  // the Claim Transcript, which carries Change Conversation, the certification and Certify and Submit; the journey moves
  // to step 2.
  const revealReview = () => {
    setChangeMode(false);
    const detailsStep = document.querySelector('[data-journey-step="details"]');
    const reviewStep = document.querySelector('[data-journey-step="review"]');
    detailsStep?.classList.remove("active");
    detailsStep?.classList.add("complete");
    detailsStep?.removeAttribute("aria-current");
    const detailsMarker = detailsStep?.querySelector(".journey-marker");
    if (detailsMarker) detailsMarker.innerHTML = '<i data-lucide="check"></i>';
    const detailsStatus = detailsStep?.querySelector("small");
    if (detailsStatus) detailsStatus.textContent = "Fact-finding complete";
    reviewStep?.classList.remove("disabled");
    reviewStep?.classList.add("active");
    reviewStep?.removeAttribute("aria-disabled");
    reviewStep?.setAttribute("aria-current", "step");
    const reviewStatus = reviewStep?.querySelector("small");
    if (reviewStatus) reviewStatus.textContent = "Ready to review";
    refreshIcons();
    document.dispatchEvent(new CustomEvent("chat:open-transcript"));
  };

  // "Review & Certify" (user, 2026-10-23): hidden until the conversation is complete. In development the backend sends a
  // "fact-finding complete" flag with the assistant's reply; in this prototype typing /end stands in for it. It is NOT kept
  // across a page reload (user, 2026-10-23): after a refresh the button is hidden until /end is typed again. Modifying the
  // conversation hides it too.
  const reviewCta = document.querySelector("[data-open-review]");
  // shown all the time, DISABLED until the conversation is complete (user, 2026-10-23: disable instead of hide)
  const reviewBar = document.querySelector("[data-review-bar]"); // claimant-chat-v2: the button lives in a bar above the message box
  const setReviewReady = (ready) => {
    if (reviewBar) reviewBar.hidden = !ready; // v2: the whole bar appears only when the conversation is complete
    if (!ready) document.querySelectorAll("[data-review-inline]").forEach((node) => node.remove()); // v3: button under the reply
    if (!reviewCta) return;
    reviewCta.hidden = false;
    reviewCta.disabled = !ready;
    reviewCta.title = ready ? "Check your claim summary, then certify and submit" : "Available once the assistant has everything it needs for your claim";
  };
  try { localStorage.removeItem("ci_claimant_review_ready"); } catch (e) { /* storage unavailable */ } // old stored flag
  setReviewReady(false);
  document.addEventListener("factfinding:complete", () => {
    setReviewReady(true);
    // keep the last reply fully in view above the message box
    const chatLog = document.querySelector("[data-transcript]");
    window.requestAnimationFrame(() => chatLog?.scrollTo({ top: chatLog.scrollHeight, behavior: "smooth" }));
  });
  document.addEventListener("chat:restore", () => setReviewReady(false));
  reviewCta?.addEventListener("click", () => revealReview());
  // claimant-chat-v3 (user, 2026-10-28): Review & Certify sits under the assistant's reply, like Add Evidence
  const chatV3 = !!document.querySelector('[data-chat-version="v3"]');
  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-review-inline] [data-open-review]")) revealReview();
  });

  // Change Conversation (user, 2026-10-22): closes the Review & Certify panel, goes to the top of the conversation, shows
  // a Restore button left of each claimant message and a notice at the top. Restore = the same checkpoint restore as the
  // Claim Transcript dialog; "Back to review" in the notice reopens the panel; sending a new message ends the mode.
  const liveChat = document.querySelector("[data-transcript]");
  function setChangeMode(on) {
    if (!liveChat) return;
    const wasOn = liveChat.classList.contains("is-changing");
    liveChat.querySelectorAll(".chat-change-notice, .chat-restore-btn").forEach((node) => node.remove());
    liveChat.classList.toggle("is-changing", on);
    if (!on) { if (wasOn) claimantStatus(); return; }
    chatPanel?.classList.remove("is-complete");
    // the instruction lives in the status pill now (user, 2026-10-23); no in-chat notice, no Back to review
    claimantStatus("Modify Conversation · select the edit icon next to a message", {
      tone: "modify", icon: "square-pen",
      tip: "Select the edit icon next to the message you want to modify. That message and everything after it will be removed, so you can answer again.",
    });
    Array.from(liveChat.querySelectorAll(".message")).forEach((message, index) => {
      if (!message.classList.contains("user")) return;
      const bubble = message.querySelector(".message-bubble");
      if (!bubble) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chat-restore-btn";
      button.dataset.chatRestore = String(index);
      button.title = "Modify the conversation from here";
      button.setAttribute("aria-label", "Modify the conversation from this message");
      button.innerHTML = '<i data-lucide="square-pen"></i>';
      bubble.before(button);
    });
    refreshIcons();
    liveChat.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.querySelector("[data-change-conversation]")?.addEventListener("click", () => {
    closeModal(document.querySelector("[data-transcript-modal]"));
    setChangeMode(true);
  });
  liveChat?.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-chat-restore]");
    if (button) await confirmChatRestore(button, Number(button.dataset.chatRestore), () => setChangeMode(false));
  });

  if (chatForm) {
    const input = chatForm.querySelector("[data-chat-input]");
    const transcript = document.querySelector("[data-transcript]");
    const sendButton = chatForm.querySelector(".send-button");
    let conversationEnding = false;
    // Send stays disabled until something is typed (user, 2026-10-21)
    const syncSend = () => { if (sendButton) sendButton.disabled = conversationEnding || input.disabled || !input.value.trim(); };
    input.addEventListener("input", syncSend);
    syncSend();
    chatForm.addEventListener("focusin", () =>
      chatPanel?.classList.remove("is-complete"),
    );
    // Name + time above each bubble, like the DecisionInsights conversation transcript
    const chatTime = () => new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
    const appendAssistantReply = (copy, { upload = false, review = false } = {}) => {
      const reply = document.createElement("div");
      reply.className = "message";
      reply.innerHTML =
        `<span class="message-avatar ci-avatar" aria-label="ClaimInsights">CI</span><div><div class="message-meta"><strong>ClaimInsights Assistant</strong><time>${chatTime()}</time></div><div class="message-bubble"></div></div>`;
      reply.querySelector(".message-bubble").textContent = copy;
      reply.dataset.ts = String(Date.now());
      if (upload) {
        const actions = document.createElement("div");
        actions.className = "quick-replies";
        actions.innerHTML =
          '<button class="button" type="button" data-focus-upload><i data-lucide="upload"></i> Add Evidence</button>';
        reply.lastElementChild.appendChild(actions);
      }
      if (review) {
        const actions = document.createElement("div");
        actions.className = "quick-replies";
        actions.dataset.reviewInline = "";
        actions.innerHTML =
          '<button class="button" type="button" data-open-review title="Check your claim summary, then certify and submit"><i data-lucide="clipboard-check"></i> Review &amp; Certify <i data-lucide="arrow-right" class="review-inline-arrow"></i></button>';
        reply.lastElementChild.appendChild(actions);
      }
      transcript.appendChild(reply);
      refreshIcons();
      transcript.scrollTo({ top: transcript.scrollHeight, behavior: "smooth" });
    };
    window.requestAnimationFrame(() => {
      transcript.scrollTop = transcript.scrollHeight;
    });
    // Checkpoint restore (user, 2026-10-21), started from Change Conversation's Restore buttons: remove the chosen claimant
    // message and everything after it (messages + documents uploaded after it), reopen the conversation and put the
    // message back in the box so the claimant can edit and resend it.
    document.addEventListener("chat:restore", (event) => {
      const { index, cutoff } = event.detail || {};
      const target = Array.from(transcript.querySelectorAll(".message"))[index];
      if (!target) return;
      const text = (target.querySelector(".message-bubble")?.textContent || "").replace(/\s+/g, " ").trim(); // the static HTML wraps lines
      const time = target.querySelector(".message-meta time")?.textContent || "";
      for (let node = target; node; ) { const next = node.nextElementSibling; node.remove(); node = next; }
      transcript.querySelectorAll(".chat-restore-notice").forEach((old) => old.remove());
      const docs = Array.from(document.querySelectorAll("[data-file-list] .file-row")).filter((row) => Number(row.dataset.uploadedAt) >= cutoff);
      docs.forEach((row) => row.remove());
      updateUploadCount();
      // back to fact-finding: hide Review & Certify, reset the journey and the certification
      setChangeMode(false);
      chatPanel?.classList.remove("is-complete");
      const detailsStep = document.querySelector('[data-journey-step="details"]');
      const reviewStep = document.querySelector('[data-journey-step="review"]');
      detailsStep?.classList.add("active");
      detailsStep?.classList.remove("complete");
      detailsStep?.setAttribute("aria-current", "step");
      const detailsMarker = detailsStep?.querySelector(".journey-marker");
      if (detailsMarker) detailsMarker.textContent = "1";
      const detailsStatus = detailsStep?.querySelector("small");
      if (detailsStatus) detailsStatus.textContent = "In progress";
      reviewStep?.classList.remove("active");
      reviewStep?.classList.add("disabled");
      reviewStep?.removeAttribute("aria-current");
      reviewStep?.setAttribute("aria-disabled", "true");
      const reviewStatus = reviewStep?.querySelector("small");
      if (reviewStatus) reviewStatus.textContent = "Complete details first";
      const certifyCheck = document.querySelector("[data-certify-check]");
      if (certifyCheck) certifyCheck.checked = false;
      const submitClaim = document.querySelector("[data-submit-claim]");
      if (submitClaim && !submitClaim.hasAttribute("data-certify-required")) submitClaim.disabled = true;
      document.querySelector(".certify-label.is-required")?.classList.remove("is-required");
      const certifyAlert = document.querySelector("[data-certify-alert]");
      if (certifyAlert) certifyAlert.hidden = true;
      // status pill (user, 2026-10-23): no notice in the conversation; it goes back to "Saved" on the next key or click
      claimantStatus("Conversation restored · type your new answer", {
        tone: "restored", icon: "history", until: "action",
        tip: "Everything after this point was removed. Type your new answer below and send it to continue.",
      });
      transcript.scrollTo({ top: transcript.scrollHeight, behavior: "smooth" });
      // the message box starts empty (user, 2026-10-23: the old text is no longer put back)
      input.disabled = false;
      input.value = "";
      syncSend();
      input.focus({ preventScroll: true });
    });
    chatForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const answer = input.value.trim();
      if (answer) setChangeMode(false);
      if (!answer || conversationEnding) return;
      claimantStatus("Saving…", { tone: "saving", icon: "loader", until: 900, then: ["Saved", { until: 1800 }] });
      if (chatV3) setReviewReady(false); // v3: continuing the conversation takes the Review & Certify button away
      const keyword = answer.toLowerCase();
      const message = document.createElement("div");
      message.className = "message user";
      message.innerHTML =
        `<span class="message-avatar user-initials" aria-label="Jordan Lee">JL</span><div><div class="message-meta"><strong>Jordan Lee</strong><time>${chatTime()}</time></div><div class="message-bubble"></div></div>`;
      message.querySelector(".message-bubble").textContent = answer;
      message.dataset.ts = String(Date.now());
      transcript.appendChild(message);
      input.value = "";
      syncSend();
      refreshIcons();
      transcript.scrollTop = transcript.scrollHeight;

      if (keyword.includes("/upload")) {
        window.setTimeout(
          () =>
            appendAssistantReply("Can you upload the supporting document?", {
              upload: true,
            }),
          350,
        );
        return;
      }

      // prototype stand-in for the API's "fact-finding complete" flag: the Review & Certify button appears
      if (keyword.includes("/end")) {
        window.setTimeout(() => {
          appendAssistantReply("Thanks, Jordan — we have everything we need for this claim. Select Review & Certify to check and submit it.", { review: chatV3 });
          document.dispatchEvent(new CustomEvent("factfinding:complete", { detail: { source: "end-command" } }));
        }, 350);
        return;
      }

      window.setTimeout(() => {
        appendAssistantReply(
          "Thanks — I’ve saved that. Type /upload to add evidence.",
        );
      }, 350);
    });
  }

  const dropzone = document.querySelector("[data-dropzone]");
  const fileInput = document.querySelector("[data-file-input]");
  const fileList = document.querySelector("[data-file-list]");
  const assistantWorkspace = document.querySelector(".assistant-workspace");
  const documentsPanel = document.querySelector("[data-documents-panel]");
  const documentsToggle = document.querySelector("[data-toggle-documents]");
  const documentsClose = document.querySelector("[data-close-documents]");
  let documentsOpen = true;
  const renderDocuments = () => {
    assistantWorkspace?.classList.toggle("documents-collapsed", !documentsOpen);
    documentsPanel?.setAttribute("aria-hidden", String(!documentsOpen));
    documentsToggle?.setAttribute("aria-expanded", String(documentsOpen));
    documentsToggle?.setAttribute(
      "aria-label",
      documentsOpen ? "Close document upload" : "Open document upload",
    );
    if (documentsClose) documentsClose.tabIndex = documentsOpen ? 0 : -1;
  };
  const setDocumentsOpen = (open) => {
    documentsOpen = open;
    renderDocuments();
  };
  renderDocuments();
  documentsToggle?.addEventListener("click", () =>
    setDocumentsOpen(!documentsOpen),
  );
  documentsClose?.addEventListener("click", () => {
    setDocumentsOpen(false);
    documentsToggle?.focus();
  });
  const uploadFiles = (items) => {
    if (!fileList) return;
    if (items.length) claimantStatus("Document uploaded successfully", { tone: "saved", icon: "file-check-2", until: "action" }); // stays until the next key or click (user, 2026-10-23)
    items.forEach(({ file, name }) => {
      const row = createFileRow(file, name);
      row.classList.add("is-new");
      window.setTimeout(() => row.classList.remove("is-new"), 2400);
      fileList.prepend(row);
    });
    bindDocumentActions(fileList);
    updateUploadCount();
    refreshIcons();
  };

  // One document at a time, named first in the shared upload dialog (askDocumentName). Both ways in end here: the drop
  // zone / file picker and the chat's Add Evidence button (it opens the same picker).
  const addFiles = async (files) => {
    if (!fileList) return;
    const list = Array.from(files || []);
    if (fileInput) fileInput.value = ""; // so picking the same file again still fires "change"
    if (!list.length) return;
    const name = await askDocumentName(list[0], { droppedCount: list.length });
    if (!name) return;
    setDocumentsOpen(true);
    uploadFiles([{ file: list[0], name }]);
  };
  fileInput?.addEventListener("change", () => addFiles(fileInput.files));
  if (dropzone) {
    ["dragenter", "dragover"].forEach((type) =>
      dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        dropzone.classList.add("dragging");
      }),
    );
    ["dragleave", "drop"].forEach((type) =>
      dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        dropzone.classList.remove("dragging");
      }),
    );
    dropzone.addEventListener("drop", (event) =>
      addFiles(event.dataTransfer.files),
    );
  }
  document.addEventListener("click", (event) => {
    if (!event.target.closest("[data-focus-upload]")) return;
    setDocumentsOpen(true);
    dropzone?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => fileInput?.click(), 250);
  });
  bindDocumentActions();

  const allDocumentsModal = document.querySelector(
    "[data-all-documents-modal]",
  );
  const allDocumentsList = document.querySelector("[data-all-documents-list]");
  const syncAllDocumentsModal = () => {
    if (!allDocumentsList || !fileList) return;
    allDocumentsList.replaceChildren();
    const rows = Array.from(fileList.querySelectorAll(".file-row"));
    if (!rows.length) {
      allDocumentsList.innerHTML =
        '<div class="all-documents-empty"><div><i data-lucide="files"></i><strong>No documents uploaded</strong><span>Add supporting evidence from the upload panel.</span></div></div>';
      refreshIcons();
      return;
    }
    rows.forEach((row) => {
      const clone = row.cloneNode(true);
      const viewButton = clone.querySelector("[data-view-document]");
      const deleteButton = clone.querySelector("[data-remove-document]");
      if (viewButton) {
        delete viewButton.dataset.bound;
        viewButton.innerHTML = '<i data-lucide="eye"></i><span>View</span>';
      }
      if (deleteButton) {
        deleteButton.dataset.bound = "true";
        deleteButton.innerHTML =
          '<i data-lucide="trash-2"></i><span>Delete</span>';
        const filename = row.querySelector("strong")?.textContent || "document";
        deleteButton.setAttribute("aria-label", `Delete ${filename}`);
        deleteButton.title = "Delete document";
        deleteButton.addEventListener("click", async () => {
          if (!(await confirmDocumentDelete(deleteButton, row))) return;
          row.classList.add("is-removing");
          clone.classList.add("is-removing");
          window.setTimeout(() => {
            row.remove();
            updateUploadCount();
            syncAllDocumentsModal();
          }, 140);
        });
      }
      allDocumentsList.appendChild(clone);
    });
    bindDocumentActions(allDocumentsList);
    refreshIcons();
  };
  document
    .querySelector("[data-open-documents]")
    ?.addEventListener("click", () => {
      syncAllDocumentsModal();
      updateUploadCount();
      openModal(allDocumentsModal);
    });

  const evidenceModal = document.querySelector("[data-evidence-modal]");
  document
    .querySelector("[data-open-evidence]")
    ?.addEventListener("click", () => openModal(evidenceModal));

  const transcriptModal = document.querySelector("[data-transcript-modal]");
  const liveTranscript = document.querySelector("[data-transcript]");
  const fillTranscriptFromChat = () => {
    const body = transcriptModal?.querySelector(".transcript-body");
    if (!body || !liveTranscript) return;
    const lines = Array.from(liveTranscript.querySelectorAll(".message")).map((message, index) => {
      const user = message.classList.contains("user");
      const time = message.querySelector(".message-meta time")?.textContent || "";
      const text = message.querySelector(".message-bubble")?.textContent.trim() || "";
      const line = document.createElement("div");
      line.className = `transcript-line${user ? " user" : ""}`;
      const avatar = user ? '<span class="message-avatar user-initials" aria-label="Jordan Lee">JL</span>' : '<span class="message-avatar ci-avatar" aria-label="ClaimInsights">CI</span>';
      const copy = user
        ? `<div class="ct-user"><div class="ct-who"><strong>Jordan Lee</strong>${time ? `<time>${escapeHtml(time)}</time>` : ""}</div><div class="ct-row"><p>${escapeHtml(text)}</p></div></div>`
        : `<div><strong>ClaimInsights Assistant</strong>${time ? `<span>${escapeHtml(time)}</span>` : ""}<p>${escapeHtml(text)}</p></div>`;
      line.innerHTML = user ? copy + avatar : avatar + copy;
      return line;
    });
    body.replaceChildren(...lines);
    const footer = transcriptModal.querySelector(".transcript-footer");
    if (footer) {
      footer.innerHTML = `<span class="ct-count"><i data-lucide="message-square-text"></i>${lines.length} messages</span><span>Generated ${new Date().toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" })} at ${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</span>`;
      refreshIcons();
    }
  };
  document
    .querySelector("[data-open-transcript]")
    ?.addEventListener("click", () => { fillTranscriptFromChat(); openModal(transcriptModal); });
  document.addEventListener("chat:open-transcript", () => { fillTranscriptFromChat(); openModal(transcriptModal); });
  document
    .querySelectorAll("[data-download-transcript]")
    .forEach((button) =>
      button.addEventListener("click", downloadTranscriptPdf),
    );
  document
    .querySelector("[data-print-transcript]")
    ?.addEventListener("click", () => window.print());

  const restoreModal = document.querySelector("[data-restore-modal]");
  document
    .querySelectorAll("[data-restore]")
    .forEach((button) =>
      button.addEventListener("click", () => openModal(restoreModal)),
    );
  document
    .querySelector("[data-confirm-restore]")
    ?.addEventListener("click", () => {
      closeModal(restoreModal);
      go("claimant-chat.html");
    });

  document
    .querySelectorAll("[data-close-modal]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        closeModal(button.closest(".modal-backdrop")),
      ),
    );
  document.querySelectorAll(".modal-backdrop").forEach((backdrop) =>
    backdrop.addEventListener("click", (event) => {
      if (
        event.target === backdrop &&
        !backdrop.hasAttribute("data-submission-modal") &&
        !backdrop.hasAttribute("data-close-button-only") // e.g. the chat transcript: closes from its X only
      )
        closeModal(backdrop);
    }),
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      const openBackdrops = Array.from(
        document.querySelectorAll(
          ".modal-backdrop.open:not([data-submission-modal])",
        ),
      );
      closeModal(openBackdrops.pop());
    }
  });

  const certify = document.querySelector("[data-certify-check]");
  const submit = document.querySelector("[data-submit-claim]");
  if (certify && submit) {
    // claimant-chat.html (user, 2026-10-28): Submit stays enabled; without the tick the checkbox blinks and a message shows
    const certifyGate = submit.hasAttribute("data-certify-required");
    const certifyLabel = certify.closest(".certify-label");
    const certifyAlert = document.querySelector("[data-certify-alert]");
    certify.addEventListener("change", () => {
      if (!certifyGate) { submit.disabled = !certify.checked; return; }
      if (certify.checked) { certifyLabel?.classList.remove("is-required"); if (certifyAlert) certifyAlert.hidden = true; }
    });
    submit.addEventListener("click", async () => {
      if (certifyGate && !certify.checked) {
        certifyLabel?.classList.remove("is-required");
        void certifyLabel?.offsetWidth; // restart the blink on every click
        certifyLabel?.classList.add("is-required");
        if (certifyAlert) certifyAlert.hidden = false;
        certify.focus({ preventScroll: true });
        return;
      }
      // chat page (Review & Certify inside the conversation): confirm before submitting (user, 2026-10-21)
      if (submit.closest("[data-transcript-modal]") && !(await confirmAt(submit, { message: "Are you ready to certify and submit your claim?", icon: "send", ok: "Confirm" }))) return;
      closeModal(submit.closest(".modal-backdrop"));
      const reviewStep = document.querySelector("[data-review-step]");
      if (reviewStep) {
        reviewStep.classList.remove("active");
        reviewStep.classList.add("complete");
        reviewStep.removeAttribute("aria-current");
        const reviewMarker = reviewStep.querySelector(".journey-marker");
        const reviewStatus = reviewStep.querySelector("small");
        if (reviewMarker)
          reviewMarker.innerHTML = '<i data-lucide="check"></i>';
        if (reviewStatus) reviewStatus.textContent = "Review complete";
      }
      const finalStep = document.querySelector("[data-final-step]");
      if (finalStep) {
        finalStep.innerHTML = '<i data-lucide="check"></i>';
        finalStep.parentElement.classList.add("complete");
        finalStep.parentElement.classList.remove("disabled");
        finalStep.parentElement.removeAttribute("aria-disabled");
        const finalStatus = finalStep.parentElement.querySelector("small");
        if (finalStatus) finalStatus.textContent = "Submitted";
      }
      refreshIcons();
      claimantStatus("Claim submitted", { tone: "saved", icon: "circle-check-big" });
      openModal(document.querySelector("[data-submission-modal]"));
    });
  }

  if (new URLSearchParams(location.search).has("view")) {
    const reviewTitle = document.querySelector("[data-review-title]");
    const reviewSubtitle = document.querySelector("[data-review-subtitle]");
    const reviewBack = document.querySelector("[data-review-back]");
    document.querySelector(".autosave-status")?.remove();
    if (reviewTitle) reviewTitle.textContent = "Submitted Weekly Claim";
    if (reviewSubtitle)
      reviewSubtitle.textContent =
        "View your submitted claim details and records.";
    if (reviewBack) reviewBack.href = "claims.html";
    document.querySelector("[data-certify-card]")?.remove();
    document.querySelector("[data-checkpoints]")?.remove();
    document.querySelectorAll(".flow-step").forEach((step) => {
      step.classList.add("complete");
      step.classList.remove("active");
      const marker = step.querySelector(".journey-marker");
      if (marker) marker.innerHTML = '<i data-lucide="check"></i>';
    });
    refreshIcons();
  }

  document
    .querySelector("[data-profile-form]")
    ?.addEventListener("submit", (event) => {
      event.preventDefault();
      const toast = document.querySelector("[data-save-notice]");
      toast.classList.add("visible");
      window.setTimeout(() => toast.classList.remove("visible"), 2800);
    });

  document.querySelectorAll(".language-options label").forEach((label) =>
    label.addEventListener("click", () => {
      document
        .querySelectorAll(".language-options label")
        .forEach((item) => item.classList.remove("selected"));
      label.classList.add("selected");
    }),
  );
});
