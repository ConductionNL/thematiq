# Design: Dossiq is square in the Baarn style

The boards square every inline corner except 50%, 999px and 100% (design-system
`preview/screens/screens.css`, `html[data-sc-shape="square"]`). A stylesheet cannot read another
rule's radius, so the set names the round marks by class instead: `:not()` excludes images, radios
and every element whose class carries avatar, chip, pill, badge, bubble, counter, dot, status-mark,
marker, switch, radio, loading or spinner. Everything else under `:is(#content, #content-vue).app-dossiq`
`:is(#app-content-vue, #app-content, #app-sidebar-vue, .app-sidebar)`, and under `.modal-container`
and `.v-popper__inner` while Dossiq is the open app (`body:has(.app-dossiq)`), takes
`border-radius: 0 !important` at `:root body:not(#x)` strength.

Checked in headless Chromium on a synthetic page: a 10px button, card, stage bar, dialog and its
option go to 0; a 999px chip and an avatar keep their radius; the same markup under `.app-pipelinq`
keeps 10px.
