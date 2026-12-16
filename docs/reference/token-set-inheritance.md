---
sidebar_position: 6
---

# Token set inheritance

A token set can build on another set. Add `"extends": "<parent set id>"` to its entry in `token-sets.json`.

## What loads, and in which order

For a set `c` that extends `b`, which extends `a`:

1. The design system stylesheets of `c` (the child's design system wins, even if `a` uses another one).
2. `tokens/a`, `tokens/b`, `tokens/c`.
3. The logo of the nearest set that ships one.
4. `token-overrides/a`, `token-overrides/b`, `token-overrides/c` (the ones that exist).
5. `tokens/dark/a`, `tokens/dark/b`, `tokens/dark/c` (the ones that exist), then the dark logo of the nearest set that ships a pair.

The child always comes last, so its values win. A child file only needs its deltas.

## Limits

- At most 4 ancestors. A cycle or an unknown parent id ends the chain.
- `conduction-new` stays on NL Design directly and extends nothing.
- The dark generator resolves the chain: it derives a child's dark file from the light tokens of the whole chain, root first, and keeps the ancestors' hand-written dark values unless the child sets its own. A parent edit makes the child's dark file stale, so `scripts/generate-dark-variants.php` regenerates it.
- The contrast report measures a set on its whole chain too (defaults, then the ancestors' token files root first, then its own).
- The token gate's per-set tests still read one file per set. A set that wants to shrink to deltas needs those to resolve the chain first.
