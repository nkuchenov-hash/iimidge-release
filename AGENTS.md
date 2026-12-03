# Agent instructions

## UI changes
- Follow the canonical ИИМидж design system (`docs/DESIGN_SYSTEM.md` in the main repository) before editing any UI. Do not invent per-screen typography or reduce text to fit. Use shared `--ui-body` (16px), `--ui-text` (15px), `--ui-control-size` (44px) and `--ui-icon-size` (20px). Reflow narrow layouts, retain shared scrollbar geometry and keyboard accessibility.
- Preserve user-approved layout and explicit later design decisions. Synchronize shared browser changes across the main and release repositories. Do not alter unrelated functionality.
- Add regression checks for changed components. Verify computed styles and actual screenshots at mobile and desktop sizes before claiming visual approval; disclose any unperformed checks.

## Mandatory outfit review: natural garment occlusion
- Natural coverage of a selected base garment by selected outerwear or weather accessories is not a blocking defect. Never open a winter coat, remove a scarf or regenerate solely to expose hidden fabric for inspection.
- Visible mismatch, substitution or invented details remain blocking. Never label visible mismatch or invalid sampling as occlusion.
- For a naturally covered base item, require the matching approved indoor image with identical garment ID and asset revision, passed identity and measured color review for that item, and passed outdoor pair review. Record inherited evidence with the indoor image hash and source revision; do not fabricate measurements or claim independent outdoor measurement.
- If evidence is absent, obtain/verify the matching indoor image first. Missing evidence is a dependency, not an outdoor image defect. Shoes and visible items are not exempt. Apply to all generation routes and manual reviews. Keep existing single-image, resolution, alpha, identity and weather gates.

## Universal entity navigation
- Every displayed garment photo and name must open its canonical garment card by ID. Keep replace/remove/select as separate explicit actions. Read-only card navigation must not be blocked by unrelated async actions. Preserve origin view and read-only dialog on back. Context/atmosphere outfit photographs are supplemental, collapsed by default; never delete or mix them into canonical outfit images.
