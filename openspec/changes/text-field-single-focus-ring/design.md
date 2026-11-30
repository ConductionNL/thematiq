## Context

Measured in a render harness (NcInputField 8.42 and 9.9 markup with their scoped CSS, the NL Design
sheets and the KVK set, Chromium): focused, the field showed a 2px ring in the textbox focus colour,
a 4px ring in the page colour and the 2px focus outline at offset 2px. Both libraries ship the same
input CSS, so a server on either draws the same.

## Decisions

- **One outline, no shadow.** The outline is the ring every other control already uses, in the same
  opaque colour (#896), so a field reads like a button when focused. The shadow is dropped on focus,
  which removes Nextcloud's ring and the NL Design halo at once.
- **Over the edge, not outside it.** `outline-offset: calc(-1 * var(--nldesign-component-textbox-border-width, 1px))`
  lays the ring over the field's border (or the 1px shadow edge Nextcloud draws instead of a border),
  so the field does not grow a second line and the label notch cuts one line.
- **Specificity 0,4,1.** `body`, the doubled class, `:not([disabled])` and `:is(:focus, :active)`
  outrank Nextcloud's 0,4,0 `!important`; `body input:is(...):focus` outranks the sheet's own 0,2,1.
- **Scope: the NL Design system.** The other systems keep their own rings (high contrast draws 3px
  on purpose); this change does not touch them.

## Not verified

A live render on a Nextcloud server: the cloud lane has no server. Ruben checks login, a settings
field and a dialog field on the KvK demo stack.
