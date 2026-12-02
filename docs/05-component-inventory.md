# 05 — Component Inventory

| | |
|---|---|
| **Product** | DecisionInsights — adjudicator workspace for flagged weekly claims |
| **Document** | Design tokens, reusable components, feature components, icon map, prototype-to-React parity map |
| **Version** | 1.4 — Draft |
| **Change log** | 0.1 (30 Nov 2026): initial draft · 0.2 (1 Dec 2026): the claim-file token port moves from M1 (withdrawn) to M5, under the page-by-page order · 0.3 (1 Dec 2026): `DemoAccounts` withdrawn (no Demo accounts panel, project owner) · 0.4 (1 Dec 2026): claim-file palette ported as --pv-cf-* / cf-* (§1, M5a) · 0.5 (1 Dec 2026): issue colours named (§1, M5b) · 0.6 (1 Dec 2026): M6 — Eligibility values --pv-el-* and the shared HoverTip · 0.7 (1 Dec 2026): M7 — Analysis values --pv-an-*; Sheet onEscapeKeyDown · 0.8 (1 Dec 2026): M8a — rail values --pv-rail-*, RailWidget, HoverTip openOnFocus · 0.9 (1 Dec 2026): M8b — MultiSelect and its accessibility contract; --pv-hist-*; optional saving controls · 1.0 (2 Dec 2026): M8c — document viewer components, accessibility contract and security note; --pv-viewer-page-shadow · 1.1 (2 Dec 2026): M9a: reflection and Decision components, accessibility contracts; --pv-rq-* / --pv-dec-*; HoverTip disabled, SectionCard persistentActions · 1.2 (2 Dec 2026): M9b: CallRow, call mode in ReflectionCard and QuestionList, --pv-rq-call-* values; Call Claimant accessibility contract · 1.3 (2 Dec 2026): §4.6 decision components as built (M10a) and the --pv-dec-* values; §8 accessibility contract of a decision issue · 1.4 (2 Dec 2026): M10b: DecisionFooter as built, ConfirmPopover note, HoverTip ref, LaterStepNote and LockTip removed; accessibility contract |
| **Date** | 1 December 2026 |
| **Status** | Draft for review |
| **Based on** | Prototype `css/tokens.css`, `css/components.css`, `css/app-new.css`, `css/ai-analysis-brief.css`, pages and scripts; PRD §7 and Appendix A; Spec §3.1 |
| **Related documents** | [03 UI Workflow](03-ui-workflow.md) · [04 Technical Architecture](04-technical-architecture.md) · [08 Coding Standards](08-coding-standards.md) |

> **In plain words**
>
> A **component** is a reusable building block of the screen, like a Lego brick. We build each brick once (a button, a drawer, an issue row) and reuse it everywhere, so the app looks consistent and is easier to test.
>
> This document lists:
> - the design values (colours, fonts, spacing)
> - every brick
> - the icons
> - a checklist that maps every part of the prototype to its React component
>
> **What to review:** a technical lead checks the lists; you can use Section 6 as the "nothing is missing" checklist.

**Status labels:** Confirmed · Proposed · Assumption · TBD · Verify · Prototype only ([01 §1.1](01-project-overview.md#11-status-labels-used-in-every-document)). Component **names** are Proposed unless they appear in PRD Appendix A (Confirmed). Prototype elements are Confirmed.

---

## 1. Design tokens

*(Source: `poc-reference/css/tokens.css` — Confirmed. Ported to the Tailwind `@theme` and shadcn CSS variables; no hard-coded values in components — `DI-UI-02`.)*

### 1.1 Colour

| Group | Tokens (value) |
|---|---|
| Brand palette | `--navy-950` #071a3d · `--navy-900` #0b2b5d · `--navy-800` #123b76 · `--brand-700` #24509d · `--brand-600` #3565bd · `--brand-500` #4e7bd1 · `--brand-300` #a8bfee · `--brand-200` #cddbf5 · `--brand-100` #e6edfb · `--brand-50` #f2f6fd · `--accent-700` #08756d · `--accent-600` #0b8b7f · `--accent-100` #dff4f0 |
| Surfaces | `--page` #f4f7fb · `--page-accent` #edf2f9 · `--card` #ffffff · `--surface-raised` #ffffff · `--surface-subtle` #f8fafd · `--surface-hover` #f1f5fb · `--surface-selected` #edf3ff · `--surface-overlay` rgba(6,18,43,.66) |
| Text and lines | `--text` #172238 · `--text-soft` #4f5d72 · `--muted` #748197 · `--text-inverse` #ffffff · `--line` #d6deea · `--line-soft` #e7ecf3 · `--line-strong` #b7c3d5 |
| Controls | `--action-primary-text` (brand-100) · `--checkbox-*` / `--radio-*` (line-strong border, brand-600 checked, brand-50 mark) |
| Feedback | Green #0f8052 / strong #0a6842 / bg #e4f5ec / line #b9e2cc · Red #c83e4d / strong #a92b39 / bg #fdecef / line #f2c6cd · Orange #d17a0c / bg #fff4dd / line #edcf92 · `--info-bg` #eaf1ff |

**Second palette in the claim file — Verify.**
- The claim-file styles (`app-new.css`) and the Analysis styles (`ai-analysis-brief.css`, the `--aib-*` variables) use a further set of colours that are not in `tokens.css`:
  - slate text and lines: #0f172a, #334155, #64748b, #e2e8f0, #cbd5e1
  - blue: #2563eb, #1e40af, #eff6ff
  - emerald / green: #10b981, #059669, #15803d
  - amber: #f59e0b, #d97706, #b45309
  - violet AI: #7c3aed, #f5f3ff
  - the issue colours (Able blue, Available green, Work Refusal amber, as `--ev-able`, `--ev-avail`, `--ev-refusal`)
- Many of these are inline `style=` values.
- `DI-UI-02` names `app-new.css` and `ai-analysis-brief.css` as token sources, so these become **named tokens** (for example `--issue-able`, `--ai`, `--ok`, `--warn`, `--bad`) during the token port for the claim file (M5; M1 was withdrawn in the page-by-page order, [10 §2](10-development-roadmap.md#2-milestones-poc-phase)). The names are Proposed and the values Confirmed from the CSS.
- *As built at M5a:* the claim file's raw colour values (the slate, blue, green, amber and red shades in app-new.css) are named once as `--pv-cf-*` in `styles/prototype-values.css`, unchanged, and exposed to Tailwind as `cf-*` colours; the readiness meter tones and the popover values are named there too. Semantic names (`--issue-able`, `--ok`, …) follow when the issue colours arrive (M6, M7).
- *As built at M5b:* the first semantic issue colours: `--pv-issue-able` (#2563eb / #eff6ff), `--pv-issue-available` (#059669 / #ecfdf5) and `--pv-issue-refusal` (#d97706 / #fffbeb), exposed to Tailwind as `issue-*` (app-new.css 10105, 10219).
- *As built at M6:* the Eligibility values `--pv-el-*` in `styles/prototype-values.css` (header gradient, icon, row accents and gradients per issue, pill and toggle shadows, tab bar, tab and Notes-tab shadows, close button), each with its app-new.css line. New shared `HoverTip` (`components/ui/HoverTip.tsx`): a short visual tip on hover or while its row has keyboard focus, closed with Esc (WCAG 1.4.13), hidden from screen readers because the same text is in the page as a description.
- *As built at M7:* the Analysis values `--pv-an-*` (cyan trace, violet policy, highlight yellows, section and drawer shadows), each with its ai-analysis-brief.css line; the slate, blue, green, amber and red values reuse the `cf-*` palette. `Sheet` gains `onEscapeKeyDown`, so a drawer can use Esc for something else first (the trace drawer clears a selected step, then closes).
- *As built at M8a:* the rail values `--pv-rail-*` (Sent and Answered badges, answer popover shadow and footer, uploaded-document chip), each with its app-new.css line. `RailWidget` is the shared rail card (icon, title, count, subtitle, collapse to the header). `HoverTip` gains `openOnFocus`, so a focusable anchor (an info button) also shows its tip on keyboard focus.
- *As built at M8b:*
  - **`MultiSelect`** (`components/ui/MultiSelect.tsx`): the shared dropdown checklist, following the APG listbox pattern.
    - The trigger's name is the field name plus what is picked.
    - Arrows, Home / End move; Space or Enter ticks; Esc or Tab closes and returns focus to the trigger; a click outside closes it.
    - It supports groups, a footer, and a single-choice mode (Sort by).
    - Inside a drawer, an Esc while a list is open (`[data-listbox-open]`) closes only the list.
  - The history values `--pv-hist-*`.
  - The saving controls (Resolve, the issue and rail note boxes) are left out when their handler is not passed. The read-only previous-week page uses this.

### 1.2 Typography

| Token | Value |
|---|---|
| Font | Manrope 400–800 (`--font`), bundled locally (`@fontsource-variable/manrope`, `DI-UI-04`); fallbacks Segoe UI Variable, Segoe UI, Arial |
| Sizes | xs 12 px · sm 13 px · md 14 px · body 15 px · lg 18 px · xl 23 px · display 34 px. The claim file also uses 10–11 px uppercase labels (e.g. "AI REASONING", "DETERMINATION TEXT") — Verify contrast and size ([11 `CMP-A11Y-08`](11-compliance-requirements-mapping.md#3-w3c--accessibility-wcag-22-level-aa)) |
| Line height | tight 1.2 · body 1.55 |
| Weights | 500 · 600 · 700 (800 in the Lab / brand) |

### 1.3 Spacing, shape, elevation, motion, layout

| Group | Tokens |
|---|---|
| Spacing | `--space-1` 4 · `-2` 8 · `-3` 12 · `-4` 16 · `-5` 20 · `-6` 24 · `-7` 28 · `-8` 32 · `-10` 40 · `-12` 48 · `-16` 64 (px) |
| Radius | xs 7 · sm 10 · default 14 · lg 18 · xl 24 · pill 999 (px) |
| Shadow | `--shadow-xs`, `--shadow-sm`, `--shadow`, `--shadow-lg`, `--inset-highlight`; focus `--focus-ring` 0 0 0 3px rgba(53,101,189,.2) |
| Motion | `--transition-fast` 120 ms ease · `--transition` 180 ms cubic-bezier(.2,.7,.2,1); removed under `prefers-reduced-motion` (`DI-UI-07`) |
| Controls | `--control-height` 46 · `-sm` 38 · `-lg` 52 (px) |
| Layout | `--sidebar-width` 264 px · `--topbar-height` 92 px · `--content-max` 1440 px |

## 2. Shared primitives

*(`components/` — shadcn / Radix restyled to the prototype (`DI-UI-03`).)*

| Component | Responsibility | Prototype source |
|---|---|---|
| `Button` | Variants: primary, secondary, ghost, danger; sizes default, small; icon + label; disabled with a reason | `.button`, `.button.secondary`, `.small` (`components.css`) |
| `IconButton` | Square icon-only button with an accessible name | `.icon-button`, `.close-button`, `.pin-button` |
| `Pill` / `StatusBadge` | Status pills: neutral, progress, success, sent, answered, pending / allowed / denied / cleared | `.pill`, `.decision-status` |
| `SeverityBadge` | High / Medium / Low with icon | `.ds-sev` |
| `ConfidenceBadge` | Whole % with band colour; "--" when null | `.confidence`, `.rec-chip.conf`, `.fact-confidence` |
| `Meter` | `role="meter"` bar with value text and band colour | `.ds-meter`, `.drawer-confidence` |
| `StarRating` | 0–5 stars with a text alternative ("4 out of 5, Good") | `.ds-stars` |
| `Avatar` | Initials avatar | `.profile-avatar`, `.table-avatar`, `.note-avatar` |
| `Tabs` | Icon tabs; `role="tablist"` | `.ov-header-tabs`, `.issue-tabs`, `.claim-filter-tabs` |
| `Collapsible` / `CollapseButton` | "Collapse" / "Expand" with chevron, `aria-expanded` | `.section-collapse-btn`, `.rail-collapse` |
| `Checkbox`, `RadioGroup` | Restyled to `--checkbox-*` / `--radio-*` tokens | Prototype inputs |
| `Select`, `MultiSelect` | Native-feel select; multi-select listbox (Popover + Command) with Any / All, Clear | Dashboard Priority; history `.hc-ms` |
| `SearchInput` | Icon, input, ✕ clear | `.search-input` |
| `DateInput` | Native `type="date"` with placeholder label | `.date-filter-input` |
| `TextareaWithCounter` | Auto-grow, "n / max" counter, required error | Notes (500), Resolve (200), call message (300), reasoning / notes (2000) |
| `Tooltip` | Hover **and focus**; dismissible (1.4.13) | Title attributes and hover popovers |
| `Popover` | Anchored panel that follows on scroll; Esc / outside closes | `.ci-popover` |
| `ConfirmPopover` | Eyebrow "PLEASE CONFIRM" / "THIS CAN'T BE UNDONE", question, Cancel / Confirm | `popoverConfirm()` in `js/prototype-new.js` |
| `Dialog` | Modal (document viewer, idle warning) | `.modal`, `.modal-backdrop` |
| `Sheet` (drawer) | Right-side drawer: focus trap, Esc / backdrop close, no page scroll | `.claim-details-drawer`, `.history-drawer`, Lab `.drawer` |
| `Table` + `SortableHeader` | Table with `aria-sort` and arrow icons | `.adjudicator-table`, `.facts-table`, `.evidence-table` |
| `Pagination` | Previous / numbers / Next | `[data-queue-pagination]` |
| `EmptyState` | Icon + title + text, compact and full variants | `.queue-empty`, `.notes-empty`, `.response-rq-empty` |
| `Skeleton` | Shaped loading placeholders | New (PRD §8.4) |
| `ErrorState` | Message, Retry, request ID | New (`DI-FR-SH-09`) |
| `Toast` | Sonner, restyled | `.save-toast` style |

## 3. Layout components

| Component | Responsibility | Prototype source |
|---|---|---|
| `AppShell` | Sidebar + workspace; collapsed state (localStorage, non-sensitive) | `.app-shell` (`data-app-shell`) |
| `Sidebar` | Brand, collapse toggle, Dashboard link, profile, Sign Out | `.sidebar.adjudicator-sidebar` |
| `TopBar` | Page header (Dashboard) | `.page-topbar.adjudicator-topbar` |
| `ClaimHeader` | Back, name, Week Ending, Filed On, History, notice centre | `.claim-file-topbar` |
| `NoticeCentre` | One message at a time by priority; ✕; live region | `[data-notice-center]` |
| `SectionCard` | Icon header (title, subtitle), actions, collapse, body | `.adjudicator-decision-header` cards |
| `RailWidget` | Rail card with icon header, collapse, footer link | `.rail-widget` |
| `ClaimFileLayout` | Main column + rail; stacks below 1280 px | `.claim-file-grid` |
| `OfflineBanner`, `IdleDialog`, `ForbiddenPage`, `NotFoundPage` | Cross-cutting states (design TBD) | New |

## 4. Feature components

Names from PRD Appendix A are Confirmed; others are Proposed.

### 4.1 Sign in (`features/auth`)

`LoginPage`, `LoginForm` (email, password with Show / Hide, Sign in), `AuthProvider` (JWT now, OIDC later), `RequireAdjudicator` guard.

### 4.2 Dashboard — DEV (`features/queue`)

`QueueHeader`, `MetricCards`, `QueueSearch`, `QueueFilters`, `QueueTabs`, `QueueTable`, `PinToggle`, `Pagination`, `ClaimDrawer`.

### 4.3 Claim file — Overview (`features/claim-file/overview`)

`OverviewSection`, `ClaimInsights`, `CurrentStatusChip`, `ReadinessMeter`, `ReadinessBreakdown`, `AttentionList`, `AttentionItem`, `ResolvePopover`, `ConversationTab`, `FactFilterChips`, `FactLines`, `DocumentsTab`, `ConclusionTab`.

### 4.4 Claim file — Eligibility and Analysis (`features/claim-file/eligibility`, `.../analysis`)

`EligibilitySection`, `IssueRow`, `RecommendationPill`, `ClaimantAnswerPill`, `IssueTabs`, `FactsTable`, `IssueConversation`, `IssueDocuments`, `IssueConclusion`, `IssueNotes`; `AnalysisTab`, `AnalysisSummaryChips`, `AnalysisFacts`, `Findings`, `TraceDrawer`, `TracePath`, `EvidenceChip`, `PolicyLink`.

### 4.5 Claim file — Reflection (`features/claim-file/reflection`)

`ReflectionCard`, `QuestionPreview`, `QuestionChecklist`, `AddQuestionForm`, `SendComposer`, `CallComposer`, `CallOutcome`, `MessageLeft`, `ContactAttempts`, `ClaimantResponseBox`, `SkipQuestions`, `ReflectionStatusLine` (uses `useNow`), `ViewResponsesButton`, `ResponsesCard`.

*As built at M9a* (Call Claimant parts come in 9b):

- `ReflectionCard`: the open card (preview and Send workspace) and the awaiting card with the countdown; `RqCard` is the shared frame (title, AI count, status line, header buttons, chevron)
- `QuestionList` (preview rows, tick boxes, origin badges, the trash with its confirmation) with `RecordItem` (a sent or answered question)
- `AddQuestionForm`, `ResponsesCard`
- `reflectionRules` (which view a state gets, countdown text, spoken countdown, NEW, polling interval)
- hooks in `features/claim-file/hooks/useReflection.ts`: `useReflection`, `useAddQuestion`, `useRemoveQuestion`, `useSendQuestions`, `useProceedWithout`, `useMarkResponsesViewed`, `useNow`

New values: `--pv-rq-*` (card and header background, shadows, mode-button ring, check box, remove hover) and `--pv-dec-*` (notes panel, combo shadow, NEW ring), each with its `app-new.css` line in `styles/prototype-values.css`. `HoverTip` gains `disabled`, so a hint can come and go without replacing the element under it (keyboard focus is kept).

*As built at M9b:*

- `CallRow` (new): the "Call claimant" row — the outcome radio group, the attempt chip, the message left with Additional message, and the list of logged calls
- `ReflectionCard`: the open card now has a mode (`send` / `call`); switching clears entries; the footer depends on the mode and the call outcome (Send to Claimant, Save Responses, Log attempt, or the limit message with Cancel); the status line shows the call window
- `QuestionList` gains a "Claimant response" box under each ticked question in call mode; `RecordItem` shows "(via {adjudicator})" for answers recorded on a call
- `reflectionRules` adds `missedCalls`, `attemptLimitReached`, `currentAttempt` and `callWindowOpen`; hooks add `useLogContactAttempt` and `useSaveCallAnswers`

New values: `--pv-rq-call-*` (outcome pill border, hover and selected border, the answered and missed icon colours, focus colour and ring of the call boxes) and `--pv-rq-answer-*` (focus colour and ring of the response boxes), each with its `app-new.css` line.

### 4.6 Claim file — Decision (`features/claim-file/decision`)

`DecisionSection`, `DecisionIssueRow`, `AiReasoningBadge`, `AcceptCard`, `EditValueButton`, `OverrideSelect`, `ReasoningPanel`, `AddReasoningForm`, `YourReasoning`, `DeterminationText`, `SubmitIssueBar`, `CompletePanel`, `useDecisionDraft`, `useDecisionLock`.

*As built at M9a:* `DecisionSection` (header, View Responses, the step, the rows and the footer), `LockedIssueRows` (the row headers only; the inside of an issue comes in M10) and `DecisionFooter` (Adjudicator Notes and Complete, with `LockTip`). `SectionCard` gains `persistentActions` (header buttons that stay while the section is collapsed, for View Responses).

*As built at M10a:*

- `DecisionIssueRow` replaces `LockedIssueRows`: the row (status pill, Show More / Less) and the open issue. It keeps the issue's unsaved edits and its autosave, and stays mounted while the issue is closed
- `AiReasoningPopover` is the planned `AiReasoningBadge`: a Radix popover on the badge inside the row button, opened on hover and on keyboard focus of the row
- `AcceptCard` includes the planned `EditValueButton` (the pencil) and `OverrideSelect` (the native "New subtype" / "New decision" select)
- `ReasoningPanel` exports `AiReasoning` (with the planned `AddReasoningForm` inside it) and `YourReasoning`
- `DeterminationText` and `SubmitIssueBar` as planned; `SubmitIssueBar` holds the note, the summary and Submit. The planned `AutosaveStatus` is a small part of `DecisionIssueRow` ("Saving…" / "Saved" / "Not saved. Retry")
- `decisionRules` (pure): the AI values, what Submit saves and what is missing, the joined "To record the decision, …" steps, ticking and unticking, issues left. Hooks in `features/claim-file/hooks/useDecision.ts`: `useDecisionDraft`, `useIssueAutosave`, `useSubmitIssue`, `useReasoningAction`
- `ClaimFilePage` feeds the notice centre's `local` slot with the Submit message (green cleared after 6 s; amber kept)
- `CompletePanel` and the notes box come in M10b

*As built at M10b:*

- The planned `CompletePanel` is `DecisionFooter` made real: the notes box with its live counter, Complete inside a `ConfirmPopover`, and the Completed state. `DecisionSection` holds the note, runs the check (`completeCheck`), opens the first pending issue and sends the notices
- `ConfirmPopover` gains an optional `note` line under the question (the prototype's `.rq-confirm-note`, app-new.css 11017, 11178), used for the High-flag warning and linked as the dialog's description
- `HoverTip` now passes `ref` on to its child, so a `ConfirmPopover` around a `HoverTip` is placed against the button (before, such a popover was placed at the top of the page; the M10a Reset confirmation had the same nesting)
- `decisionRules` adds `completeCheck`, `completedOutcomes` and `openHighFlags`; the hook `useCompleteDecision` is in `hooks/useDecision.ts`
- `LaterStepNote` (the "built in a later step" sheet) and `LockTip` are removed: nothing uses them any more
- No new values: the Completed button uses the locked style

New values: `--pv-dec-status-*`, `--pv-dec-card-*`, `--pv-dec-check-focus`, `--pv-dec-select-*`, `--pv-dec-list-shadow`, `--pv-dec-btn-*`, `--pv-dec-accept-*`, `--pv-dec-add-*`, `--pv-dec-text-shadow`, `--pv-dec-reset-hover-text` and `--pv-dec-pop-*` (the AI Reasoning popover), each with its `app-new.css` line.

### 4.7 Right rail and history (`features/claim-file/rail`, `.../history`)

`TimelineWidget`, `EvidenceGapWidget`, `ReflectionWidget`, `AnswerPopover`, `HowWeProceeded`, `NotesWidget`, `NotesFeed`; `HistoryDrawer`, `HistoryFilters`, `HistoryRow`, `HistoryResultsSummary`, `PreviousClaimPage` (`Q15`).

### 4.8 Documents (`features/documents`)

`DocumentGrid`, `DocumentCard`, `DocumentViewer` (react-pdf, lazy), `ImageViewer`, `TranscriptView`.

*As built at M8c:* the document cards stay in `features/claim-file/overview/DocumentsTab.tsx` (used by the Overview and every issue). `features/documents/` holds:

- `DocumentViewer` (lazy, on the first View): the dialog, header, toolbar and states
- `PdfView` (lazy, on the first PDF): react-pdf `Document` / `Page` with the text layer
- `ImageView` and `TranscriptView`
- `useDocumentContent` (the file query) and `useBlobSource` (sets and deletes the in-memory address)
- `viewerRules` (which view a document gets; zoom steps)

New value: `--pv-viewer-page-shadow` (the page sheet's shadow, from the card shadows).

## 5. Icon map

*(Prototype `data-lucide` names → `lucide-react` components, same icon per element — `DI-UI-05`. Confirmed.)*

| Element | Icon |
|---|---|
| Sidebar collapse · Dashboard · Sign Out | `panel-left-close` · `layout-dashboard` · `log-out` |
| Back · History · open claim | `arrow-left` · `calendar-clock` (+ `arrow-up-right`) · `arrow-up-right` |
| Dashboard cards | `inbox` · `calendar-clock` · `timer` · `badge-check` |
| Search · claimant search · general search · filters | `search` · `user-search` · `scan-search` · `sliders-horizontal` |
| Pin · pinned empty · sort | `pin` · `pin-off` · `chevrons-up-down` / `arrow-up` / `arrow-down` |
| Claim Adjudication · Decision · history final decision | `gavel` |
| Overview · Claim Insights · Attention Required | `layout-dashboard` · `scan-eye` · `triangle-alert` |
| Severity High / Medium / Low | `octagon-alert` · `triangle-alert` · `info` |
| Resolve / resolved / no resolution | `circle-check` · `circle-check` · `circle-x` |
| Conversation · Documents · Conclusion | `messages-square` · `paperclip` · `file-check` |
| Facts found · expand | `text-search` · `chevron-down` / `chevron-up` |
| Document types | `file-text` · `image` · `file-x` (none) |
| Issues Able · Available · Work Refusal | `activity` · `calendar-check` · `briefcase-business` |
| Issue tabs Facts · Analysis · Conclusion · Notes | `scan-text` · `sparkles` · `layout-list` · `sticky-note` |
| Eligibility header | `badge-check` |
| AI badge / AI Reasoning | `sparkles` |
| Reflection Questions | `message-circle-question` |
| Send · Call · Skip | `send` · `phone` · `arrow-right` |
| Call answered · No answer / Log attempt | `phone-call` · `phone-missed` |
| Add question · remove | `plus` · `trash-2` |
| Accept Reasoning · Add to Reasoning · Save | `thumbs-up` · `message-square-plus` · `save` |
| Determination text · Reset · edit value | `pencil-line` · `rotate-ccw` · `pencil` |
| Submit issue · Complete / Completed | `send` · `circle-check-big` |
| Notice centre / lock | `bell-ring` · `lock` |
| Rail: Timeline · Evidence Gap · Notes | `history` · `folder-check` · `notebook-pen` |
| Empty states | `inbox` · `notebook` · `forward` (proceeded) |
| Sign in | `mail` · `lock-keyhole` · `eye` / `eye-off` · `shield-check` · `arrow-right` |
| Close | `x` |

## 6. Prototype-to-React parity map

*(PRD Appendix A — Confirmed. Build checklist; every row is ticked before release.)*

| Prototype page / element | React route / component | API | Requirements |
|---|---|---|---|
| `login.html` sign-in card (adjudicator) | `/login` · `LoginPage` | `POST /auth/login` | LG-01…08 |
| Sidebar, collapse, profile, Sign Out | `AppShell`, `Sidebar` | `GET /me` | SH-01 |
| `adjudicator-dashboard.html` header and summary cards | `/dashboard` · `QueueHeader`, `MetricCards` | `GET /queue/summary` | DB-01, 02 |
| Search boxes, Filters panel, Search, Clear all | `QueueSearch`, `QueueFilters` | `GET /queue` | DB-03…05, 14 |
| Status tabs, table, sort, pin, pagination, empty states | `QueueTabs`, `QueueTable`, `PinToggle`, `Pagination` | `GET /queue`, pinned-claims | DB-06…09, 12, 13 |
| Claim drawer, Review claim, Claim Adjudication | `ClaimDrawer` | — | DB-10, 11 |
| `claim-file-process-new.html` claim header, History, notice centre | `/claims/:claimId` · `ClaimHeader`, `NoticeCentre` | `GET {claim}`, reflection | SH-02…04 |
| Confirmation popovers, drawers, lock tooltip | `ConfirmPopover`, `Sheet`, locked tooltip | — | SH-05…07 |
| Overview summary, Claim Insights, current status | `OverviewSection`, `ClaimInsights` | `GET {claim}` | OV-01…04 |
| Readiness bar and breakdown popover | `ReadinessMeter`, `ReadinessBreakdown` | `GET {claim}` | OV-05 |
| Attention Required, Resolve popover, done flags | `AttentionList`, `ResolvePopover` | flags GET / resolve | OV-06…10 |
| Conversation tab, fact lines, issue chips; Documents; Conclusion | `ConversationTab`, `FactLines`, `DocumentsTab`, `ConclusionTab` | conversation, documents | OV-11…14 |
| Eligibility issue rows, pills, rule | `EligibilitySection`, `IssueRow`, `RecommendationPill` | `GET {claim}` | EL-01…06 |
| Facts, Conversation, Documents, Conclusion, Notes tabs | `IssueTabs`, `FactsTable`, `IssueNotes` | notes | EL-07…12 |
| Analysis chips, facts and findings tables | `AnalysisTab`, `AnalysisFacts`, `Findings` | analysis (`Q11`) | AN-01…07 |
| Trace drawer, ◎ chips, related-fact tabs, trace path | `TraceDrawer`, `TracePath` | analysis (`Q11`) | AN-08…11 |
| Reflection preview, Send to Claimant, Add question, Cancel | `ReflectionCard`, `SendComposer` | reflection questions / send | RQ-01…08 |
| Awaiting response countdown, auto-close | `ReflectionStatusLine`, `useNow` | reflection GET (poll) | RQ-09, 17 |
| Call Claimant: outcomes, attempts, message left, Log attempt, Save Responses | `CallComposer`, `ContactAttempts` | contact-attempts, handled | RQ-10…15 |
| Skip Questions, card leaves, View Responses + NEW | `SkipQuestions`, `ViewResponsesButton`, `ResponsesCard` | proceed-without, responses-viewed | RQ-16, 18…21 |
| Decision issue row, AI Reasoning badge, status | `DecisionSection`, `DecisionIssueRow` | decision GET | DC-01, 02 |
| Accept Subtype / Decision cards, edit, dropdowns, hint | `AcceptCard`, `EditValueButton` | decision PUT | DC-03…08 |
| AI REASONING, Accept / Add to Reasoning, YOUR REASONING | `ReasoningPanel`, `AddReasoningForm` | reasoning / accept | DC-09…12 |
| Determination text, Reset, summary, Submit issue | `DeterminationText`, `SubmitIssueBar` | submit | DC-13…17 |
| Draft autosave, Saving / Saved | `useDecisionDraft` | decision PUT | DC-18 |
| Adjudicator Notes, Complete, warnings, completed state | `CompletePanel` | `POST {claim}/determination` | CP-01…08 |
| Relevant Timeline, Evidence Gap | `TimelineWidget`, `EvidenceGapWidget` | `GET {claim}` | RL-01…03 |
| Reflection Questions widget, Answered popover, How we proceeded | `ReflectionWidget`, `AnswerPopover` | reflection GET | RL-04…07 |
| Notes compose and feed | `NotesWidget` | notes GET / POST | RL-08, 09 |
| Claimant History drawer, filters, rows, View | `HistoryDrawer`, `HistoryFilters`, `HistoryRow` | history GET | HI-01…16 |
| Previous week read-only tab | `/claims/:claimId/view` · `PreviousClaimPage` | `GET {claim}` | HI-14 |
| Document viewer | `DocumentViewer` | document content | DV-01…06 |
| Skeletons, empty and error states | `Skeleton*`, `EmptyState`, `ErrorState` | — | SH-08, 09 |
| Offline banner, idle warning | `OfflineBanner`, `IdleDialog` | — | SH-10, LG-05 |

## 7. Prototype code not carried over

| Prototype code | Reason |
|---|---|
| `js/prototype-new.js` (one ~4,500-line `DOMContentLoaded` handler driving every page through `data-*` attributes and `innerHTML`) | Rebuilt as typed components and hooks; dynamic HTML injection is not allowed (SI-10) |
| `js/reflection-channel.js` (`localStorage` bridge) | Replaced by the reflection API |
| `js/prototype-history.js`, `css/app-history.css`, `claim-file-process-history.html` | Out-of-scope variant |
| In-script sample data (`CLAIM_HISTORY`, `CLAIM_FLAGS`, `READINESS_INPUTS`, `followupPool`, `SUB_ISSUES`, `ADJUDICATORS`) | Becomes API data; fictional fixtures in `mocks/` only |
| `downloadTranscriptPdf()` (hand-built PDF) | Claimant-side feature; not used in DecisionInsights |
| `css/app-new.css` (~11.7k lines, ~1,275 `!important`, claimant styles mixed in) and 70 inline `style=` attributes on the claim page | The rendered look is rebuilt with tokens; the CSS is not ported verbatim |
| Pico CSS (CDN), `lucide@latest` (unpkg), Google Fonts `@import` | Bundled replacements (`DI-UI-04`, `-05`, `-09`) |
| The Analysis Lab control panel (layouts, scenarios, display options, ratings, copy feedback) | A design tool; only the chosen "Briefing" layout ships |

## 8. Accessibility contract per component

*(W3C WCAG 2.2 AA and WAI-ARIA 1.2 / APG. IDs: [11 §3](11-compliance-requirements-mapping.md#3-w3c--accessibility-wcag-22-level-aa).)*

| Component | APG pattern / contract |
|---|---|
| `Tabs` (Overview, issue, status) | Tabs pattern: arrow keys between tabs, `aria-selected`, panel `aria-labelledby` (`CMP-A11Y-02`) |
| `Collapsible`, Show More, rail collapse | Disclosure: `aria-expanded`, `aria-controls` |
| `Sheet` (claim, trace, history drawers), `Dialog` (viewer, idle) | Modal dialog: focus trapped, Esc closes, focus returns to the trigger, labelled by its heading (`CMP-A11Y-20`) |
| `Popover` (Resolve, Answered, readiness), `ConfirmPopover` | Non-modal dialog: focus moves in, Esc / outside closes, focus returns; the confirm uses the alertdialog semantics for destructive actions |
| `Tooltip` (pills, AI Reasoning badge, notice text, timeline info) | Shown on hover **and** focus; dismissible with Esc; hoverable (1.4.13, `CMP-A11Y-13`) |
| `MultiSelect` | Listbox with multi-selection; Any / All and Clear are buttons; selection count announced |
| `DocumentViewer` | Modal dialog named by the file name. Toolbar (`role="toolbar"`, "Document controls"); the page and zoom readouts are announced politely; unavailable buttons use `aria-disabled` and stay focusable; Fit to width is a toggle (`aria-pressed`); ← / → and + / − work anywhere in the viewer; the canvas is a focusable scroll region. PDFs keep a text layer for screen readers; an image's text alternative is its name and type; the transcript is an ordered list with speaker and time |
| Reflection Questions card (M9a) | A region named by its title, focused when Review Reflection Questions opens it. Mode buttons are toggles (`aria-pressed`); the chevron is a disclosure (`aria-expanded`). Tick boxes are native checkboxes labelled by the question. The countdown text is hidden from screen readers; a separate polite status says "Response due in about 47 hours" and changes only when the rounded value does. The footer Send stays focusable while unavailable (`aria-disabled`) with the hint as its description. Remove, Cancel and Skip use `ConfirmPopover` |
| Decision issue (M10a) | Each row is one disclosure button (`aria-expanded`, `aria-controls`) described by a hidden summary of its subtype, AI recommendation, status and AI reasoning; keyboard focus on it also shows the AI Reasoning popover (Esc closes). The Accept cards are native checkboxes labelled by the title and the AI value; the dropdowns are native selects named "New subtype" / "New decision", and the pencil moves focus to them. Your reasoning is required (`aria-required`) with its counter as its description; the determination text is described by its help line. Accept Reasoning is a toggle (`aria-pressed`); Add to Reasoning is a disclosure for the form; Save reasoning and Reset use `ConfirmPopover` (Reset in red). Submit is named "Submit {issue}: {subtype}, {decision}", stays focusable while unavailable (`aria-disabled`) and is described by the polite note that says what is missing; after Submit, focus returns to the row. Saving… / Saved is a polite status |
| Decision rows, notes and Complete (M9a) | *Rows until M10a:* each row was one button (`aria-haspopup="dialog"`) described by a hidden summary of its subtype, AI recommendation and "Pending". While locked, the notes box is read-only and Complete is `aria-disabled`; both keep focus and show "Adjudication process locked" on focus. View Responses with NEW is named "View Responses, new claimant response" and shows its tooltip on focus |
| Adjudicator Notes and Complete (M10b) | The notes box has a visible label and its counter as description. While locked or completed, the box and Complete stay focusable (`aria-disabled`) and give "Adjudication process locked" / "Decision submitted" on hover and focus, also as their description. The confirmation is an `alertdialog` named by the question, with the High-flag line as its description; focus starts on Confirm and returns on close. When Complete is turned back, the amber message is announced in the notice centre and focus moves to the opened issue's row |
| Call Claimant (M9b) | The outcomes are a native radio group named "Call outcome"; both radios are disabled at the limit. Each response box is labelled "Claimant response to: {question}" (the visible "CLAIMANT RESPONSE" label is hidden from screen readers so it is not read twice). The message-left checkbox is labelled by its message; Additional message by its own text. Log attempt and Save Responses stay focusable while unavailable (`aria-disabled`) with the hint as their description, shown on hover and focus. The call-window status line and the limit message are polite status regions. The logged calls are a list named "Contact attempts", each with a `time` element |
| `Table` + `SortableHeader` | Native table; sort buttons in headers; `aria-sort` (`CMP-A11Y-18`) |
| Dashboard row | Focusable row; Enter / Space opens the drawer; inner pin and ↗ keep their own names |
| `Meter`, `ConfidenceBadge`, `StarRating` | `role="meter"` with value attributes; text equivalent; colour paired with text (`CMP-A11Y-14`, `-17`) |
| `NoticeCentre`, Saving / Saved, countdown, results summary | `role="status"`, polite; the countdown is announced at sensible intervals (`CMP-A11Y-04`) |
| `AcceptCard` | A real checkbox with a visible label and AI value; the edit button is named "Change the subtype (AI: …)" |
| Disabled actions (Send, Save Responses, Log attempt, Submit, Complete) | The reason is exposed (`aria-describedby` hint); the locked reason "Adjudication process locked" is available on focus |
| `TextareaWithCounter` | Label, counter announced politely near the limit; required errors linked (`CMP-A11Y-05`, `-06`) |
| All interactive elements | Target ≥ 24×24 CSS px (2.5.8, `CMP-A11Y-11`); focus visible and not obscured (`CMP-A11Y-03`) |

## 9. Security notes per component

| Component | Note |
|---|---|
| `ConversationTab`, `FactLines`, `IssueConversation`, `TracePath` | Claimant and AI text rendered as text; highlights built from offsets or strings, never with `dangerouslySetInnerHTML` (SI-10) |
| Notes, reasoning, determination text, call responses | User text rendered as text; length limits enforced client-side and server-side |
| `QueueTable`, `ClaimDrawer` | Only the SSN last four digits are shown (and received); the claimant name is never put in the URL |
| `QueueSearch` | Claimant-name search held in memory only (not in the URL) |
| `DocumentViewer` | Files fetched with the bearer token as a blob; the blob URL is set on the element and revoked on close; the file is not cached after close; pdf.js without eval or XFA, links inactive; no download (`Q16`) |
| `ErrorState` | Safe message and request ID only (SI-11) |
| ~~`DemoAccounts`~~ | **Withdrawn in v0.3** — not built (project owner, 1 Dec 2026; `DI-FR-LG-08` withdrawn) |
