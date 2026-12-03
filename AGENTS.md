# Agent instructions

## UI changes
- Follow the canonical ИИМидж design system (`docs/DESIGN_SYSTEM.md` in the main repository) before editing any UI. Do not invent per-screen typography or reduce text to fit. Use shared `--ui-body` (16px), `--ui-text` (15px), `--ui-control-size` (44px) and `--ui-icon-size` (20px). Reflow narrow layouts, retain shared scrollbar geometry and keyboard accessibility.
- Preserve user-approved layout and explicit later design decisions. Synchronize shared browser changes across the main and release repositories. Do not alter unrelated functionality.
- Add regression checks for changed components. Verify computed styles and actual screenshots at mobile and desktop sizes before claiming visual approval; disclose any unperformed checks.
