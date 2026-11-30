## Decisions

1. **Map, do not invent.** Thematiq's rule is that a converted set's token values are upstream's.
   KVK 1.0.0 has no role tokens, so a role mapping is unavoidable; it is written as pins in the
   set's local overrides (`scripts/sync-upstream-tokens.mjs --pin`), each one an upstream basis
   value, and each justified on the reference page with what kvk.nl renders and what the boards
   draw.
2. **Petrol is the primary element, magenta is the action.** Nextcloud has one primary element
   colour for selection, focus and checked controls. Upstream's focus outline and form-control
   focus border are petrol; kvk.nl and the boards draw selection petrol. Upstream's
   `basis.color.selected` is magenta, which is the one departure, written down in the notes.
   Magenta reaches the main button through `--nldesign-color-action`, which every design system
   bridge already reads.
3. **The band is the brand stripe on the top edge.** The stripe's image token carries the
   gradient; the new `brand_stripe_edge: top` (#2386's option) places it. kvk.nl draws it 8px; the
   board, which is the UI canon, draws 6px, so the set uses 6px.
4. **Notes beside the generated page, not inside it.** The reference page is regenerated on every
   token sync, so prose written into it is lost. A notes file per set, included by the generator,
   survives and is still reviewed as Markdown.
