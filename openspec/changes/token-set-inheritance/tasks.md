## 1. Cascade
- [x] 1.1 TokenSetChain resolves the extends chain
- [x] 1.2 TokenSetLayers emits the chain root first
- [x] 1.3 Unit tests: 3-level chain, cycle, depth cap, logo owner

## 2. Admin and docs
- [x] 2.1 Set panel shows "Builds on"
- [x] 2.2 docs/reference/token-set-inheritance.md

## 3. Follow-up
- [x] 3.1a Dark generator resolves the chain (light tokens and dark blocks root first; a parent edit makes the child's dark file stale)
- [x] 3.1b Contrast audit (report, portal cascade) resolves the chain through ManifestTokenSetChain, shared with the dark generator
- [x] 3.1a2 Vocabulary audit (`TokenSetVocabularyAuditService`) and frankendesk's spec judge the resolved chain; frankendesk's file drops the 3 tokens that repeated lasuite's value (header and nav fills stay: the converter repair reads the set's own file)
- [ ] 3.1 Browser/axe proof for frankendesk (needs a Nextcloud stack)
- [ ] 3.2 Dark palette generator derives workspace surface and status tints (second PR)
  - [x] 3.2a Workspace and page: a set whose theming background equals its literal workspace colour, and whose derived dark workspace is not below Nextcloud's dark cards, gets #121315 for the workspace and `--color-background-plain` (main text on it); the hand patches in 7 override files go
  - [x] 3.2b Status tints: `DarkPaletteService::withStatusTints()` darkens each `--nl-color-<hue>-light` (lightness only) until the badge text, the hue mixed 65% into the dark ink and the set's own pill text, reads at AA; a tint in the set's own dark block is kept; the purple, teal (and warmtepompacademie's blue) patches in 6 override files go
  - [ ] 3.2c Browser proof (core-apps, axe, screenshots) for the ten sets whose dark file changed
