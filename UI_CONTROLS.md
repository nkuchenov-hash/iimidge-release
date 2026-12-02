# ИИМидж — common controls

## Shared navigation and contextual controls

- Local tabs on all screens use the same component, 15 px text, 48 px row, 400 inactive / 600 active weight and a 1.5 px underline. Reserve the active-label width; changing selection must not reflow the neighboring tabs.
- Search, filter and add use the common contextual icon button: 44 × 44 logical px, 20 px outline icon, no permanent filled square, border or rounded corners. Hover/focus may use a subtle neutral tint; active toggles use a stronger outline.
- Search is collapsed by default and opens only on request. Reserve the width of the actions area when switching Collection / References. On very narrow screens (350 px or less), move the action group to a second row rather than shrinking text or touch targets.
- No section-specific font or icon sizing for these controls. Validate against Wardrobe and Looks on each release.
