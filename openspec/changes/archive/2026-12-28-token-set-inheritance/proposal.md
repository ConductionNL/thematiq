## Why

Every shipped token set carries its own full token, override and dark file. The `extends` field in token-sets.json (frankendesk extends lasuite) was read by no PHP, so a set could not build on another one. Sets that differ from a base by a few tokens had to copy the rest.

## What Changes

- A token set may declare `"extends": "<parent set id>"`. The cascade emits the parent chain first, then the child.
- New `TokenSetChain` resolves the chain (cycle-safe, at most 4 ancestors).
- `TokenSetLayers::forSet()` emits tokens, token-overrides and dark files root first, takes the logo and dark logo from the nearest set that ships one, and the shell value from the nearest set that declares one.
- The admin set panel shows "Builds on" for a set that extends another.
- conduction-new keeps NL Design directly and does not extend anything.

## Impact

No set changes its render: a set without `extends` emits exactly the layers it did. frankendesk (extends lasuite) now also loads the lasuite token and dark files first; its own files declare every parent token, so the result is the same.
