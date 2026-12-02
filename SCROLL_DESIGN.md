# ИИМидж — scroll design standard

## Scroll and layout stability

- All sections use the same vertical scrolling model. The page reserves its scrollbar gutter continuously, including on short pages, empty states, loading states and filtered results. No section-specific override of the root gutter or scrollbar width is permitted.
- Switching tabs, filtering, opening dialogs and loading images must not change the horizontal coordinates or available width of the content solely because overflow appears or disappears.
- Use native scrolling with a 6 px rectangular neutral-gray thumb (#A6A6A6), transparent track, darker active/hover thumb (#747474), no rounded ends, borders, shadows, gradients or JavaScript-driven scrollbar. Firefox uses the native thin equivalent; touch/overlay-scrollbar platforms may use their native indicator.
- Dialogs and independently scrolling lists use the same stable gutter and visual tokens. Horizontal swipe galleries may deliberately hide their indicators without disabling scrolling.
- Never use a second vertical scroll container for the main screen or 100vw for content that must align to the available viewport. Respect native keyboard, wheel and touch input.
- Regression checks: compare horizontal positions and widths before/after short/long content, tab changes, filter results, and modal open/close at 320, 360, 390, 430 and desktop widths. No horizontal geometry shift attributable to the scrollbar.
