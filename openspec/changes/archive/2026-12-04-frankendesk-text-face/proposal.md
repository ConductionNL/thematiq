---
kind: code
---

## Why

Ruben, 1 December 2026: La Frankendesk must match its boards, like KvK and Zuiddrecht. The first
compdiff run on the demo (ConductionNL/frankendesk, Image run 46629621773) flags the font on every
paired heading: the boards draw Inter, the live page names `Marianne` first. The set's token file
already puts Inter first in `--nldesign-font-family`, but the La Suite body, heading and form rules
read `--lasuite-font-family` directly, and `css/systems/lasuite/fonts.css` declares that as
`Marianne, Inter, sans-serif`. Marianne is the French state's typeface and La Frankendesk must never
name it (the set's own requirement).

## What changes

- **`css/token-overrides/frankendesk.css`** declares `--lasuite-font-family` on `:root` with the
  set's own Inter stack. The override file loads after the design-system stylesheets, so it wins.
- A vitest pins the declaration.

Generic: nothing changes in shared CSS. Only the `frankendesk` set loads this override file, so
`lasuite`, Zuiddrecht, KvK and every other set keep their font stack.
