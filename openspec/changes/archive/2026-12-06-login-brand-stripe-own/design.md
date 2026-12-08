# Design: the login card may wear a stripe of its own

A per-element custom property (`--thematiq-stripe-image`) holds what the shared rule used to put in
`background-image`, so the login rule can say "the login token, else the bar's image" without
repeating the three-band gradient. Comments in the sheet were condensed to stay under the layout
byte budget (tests/vitest/layoutBudget.spec.js).
