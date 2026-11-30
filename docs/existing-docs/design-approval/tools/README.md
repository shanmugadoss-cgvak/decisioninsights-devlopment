# Design document tools

Scripts that produced version 1.3 of the DecisionInsights Claim File design document: the screenshots, three of the wireframes and the PDF. They drive headless Chrome through the DevTools protocol and need Node 22 or later plus Google Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe` (set in `cdp.mjs`). Nothing to install.

Run them from this folder. The commands below write into this folder, so review each output before copying it over the published file.

| Script | What it does |
|---|---|
| `cdp.mjs` | Shared helper: launches headless Chrome and opens, evaluates, takes screenshots and prints to PDF |
| `shots.mjs` | Retakes the claim file screenshots at 1536×960 from the running prototype. Hides the demo-only "Simulate claimant response" control |
| `gen-wireframes.mjs` | Regenerates `03-eligibility-issue.svg` and `05-decision-issue.svg`, and applies the v1.3 label changes to `06-claimant-history.svg` |
| `svg2png.mjs` | Renders SVG files to PNG so you can check a wireframe |
| `build-pdf.mjs` | Builds the PDF from `adjudicator-claim-file.md` and `D1-adjudicator-dashboard.md`: cover, contents, document, D1, and a footer with page numbers |
| `build-guide-pdf.mjs` | Prints `Decision_Insight_Reading_Guide.html` to PDF in its print layout (`#print`); the page's own `@page` rules set the size, margins and footer |
| `render-pdf-pages.mjs` | Renders chosen PDF pages to PNG for review |
| `pdftext.mjs` | Prints the first words of every PDF page, to check page breaks |

## Rebuild the PDF

After editing the Markdown, run:

```bash
node build-pdf.mjs .. ./DecisionInsights-Claim-File-Design-Document.pdf 1.3 "9 November 2026"
```

Then check the pages and copy the file up one level:

```bash
node pdftext.mjs "file:///D:/symbiosys/poc/docs/design-approval/decisioninsight/tools/DecisionInsights-Claim-File-Design-Document.pdf" 80
```

Pass the new version and date when the document changes. The cover, the footer and the Markdown's version row should all match.

`build-pdf.mjs` loads `marked` from cdnjs, so it needs internet access. It writes a `design-doc.html` next to the PDF; delete it when you're done.

## Rebuild the Reading Guide PDF

The guide's content is the `window.GUIDE` object in `Decision_Insight_Reading_Guide.html`, and its wireframes are PNGs embedded in `window.GUIDE_IMAGES`. These are 1240 px renders of the SVGs, made with `svg2png.mjs`. The footer date is in the `@page` rule in its CSS. After editing, run:

```bash
node build-guide-pdf.mjs ../Decision_Insight_Reading_Guide.html ./Decision_Insight_Reading_Guide.pdf
```

## Retake screenshots

Serve the prototype on port 5501 first: the `static-node` entry in `.claude/launch.json`, or any static server at the repo root. Then run:

```bash
node shots.mjs ./shots overview,elig,rq,decision,history
```

Review `./shots`, then copy the files into `../screenshots/`. Times in the notice centre and on notes are the time of the run.

## Regenerate wireframes

```bash
node gen-wireframes.mjs ../wireframes ./wf
```

```bash
node svg2png.mjs ./wf/03-eligibility-issue.svg ./wf/05-decision-issue.svg ./wf/06-claimant-history.svg
```

Copy the SVGs into `../wireframes/` when they look right.
