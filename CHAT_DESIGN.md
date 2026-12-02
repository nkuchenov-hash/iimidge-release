# ИИМидж — chat design

## Stylist conversation

- Use a single root scroll, with a bottom-sticky composer above the shared mobile navigation. Do not introduce a second vertical scroll or a fixed-height message placeholder.
- Welcome suggestions are a compact two-column grid shown only for an empty conversation. Existing messages take priority once conversation begins.
- User messages sit to the right on a neutral square surface; assistant responses are left-aligned text with source and copy action. No fictional sample messages in the live application.
- Use shared 44 px contextual icon buttons. Composer supports multiline text, send, and explicitly selected wardrobe context. Do not expose unsupported actions as working AI features. Keep the local/server mode visible.
- New conversation archives the current thread. Local conversations are retained with the wardrobe; server preview conversations remain in the current client session unless persistence is implemented.
