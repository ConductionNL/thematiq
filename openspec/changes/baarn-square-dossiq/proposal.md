# Proposal: Dossiq is square in the Baarn style, as the baarn boards' shape

## Why
Ruben on the published Baarn movie (5 Dec 2026): the Dossiq screens draw rounded corners. The
baarn design system on identity.conduction.nl/screens declares `shape: "square"`: every corner on
its boards is 0, only circles and pills keep their shape. Dossiq's case page draws many corners in
px of its own (8, 10, 12px: the action buttons, the next-step card, the stage bars, the cards, the
transition dialog's options), which the set's `--border-radius*` tokens (already 0) cannot reach.

## What changes
- `css/token-overrides/baarn.css`, section 9: inside Dossiq's content, its sidebar and the dialogs
  and popovers it opens, every element goes square, except the round marks (avatars, chips, pills,
  badges, counters, dots, status marks, switches, radios, loaders).

## What does not change
No shared stylesheet and no other set: the file loads only with the `baarn` set, and the rule is
scoped to `.app-dossiq`. The app navigation keeps section 4.
