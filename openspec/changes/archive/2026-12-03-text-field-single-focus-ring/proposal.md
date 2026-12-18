---
kind: code
---

## Why

Ruben, 30 November 2026, on `/login` with only the KVK set: a focused text field draws two lines,
and where they meet the floating label they end in rounded stubs. NcInputField and NcTextArea draw
their own focus ring (`0 0 0 2px var(--input-border-color), 0 0 0 4px var(--color-main-background)`,
0,4,0 `!important`). The NL Design `*:focus-visible` rule then adds a 2px outline at offset 2px on
top. The label's background cuts through both, so the top edge shows two broken lines with rounded
ends. A plain input gets a third line from the sheet's own `:focus` shadow.

## What changes

- **Generic, NL Design system:** a focused text field (NcInputField, NcTextArea, a plain text-type
  input, a plain textarea) draws one ring: the 2px outline in the opaque focus colour, laid over the
  field's own edge (`outline-offset` minus the textbox border width), and no shadow. The outline
  follows the field's radius, so a set's control radius (4px for KVK) shapes the ring, and the label
  notch meets it with straight ends.
- **A vitest** pins the rule: one field ring rule, it outranks each ring it replaces, its values,
  and no set sheet draws a field outline or shadow of its own on top.

## Capabilities

### Modified capabilities
- `nl-design`: a focused text field draws one ring.
