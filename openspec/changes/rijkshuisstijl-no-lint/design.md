# Design: the Rijkshuisstijl set hangs no lint

- **Not setting beats setting to zero.** `css/systems/nldesign/defaults.css` already declares the
  three lint tokens as transparent and 0px, and `theme.css` reads them with the same fallbacks. The
  override layer leaves them out, so the set is in the same state as amsterdam, denhaag or any set
  that never had a ribbon, and the vitest spec checks absence rather than a value.
- **The dark block loses one line per scope.** `--nldesign-color-logo-background` was the only
  lint token the dark block set; it goes, both scopes stay identical (the spec compares them).
- **The logo geometry is core's.** Without a ribbon nothing overrides `--nldesign-logo-width`,
  `--nldesign-logo-inset`, `--nldesign-logo-top` or `--nldesign-logo-bottom`, so the logo fills the
  header height at 12px from the left, as `theme.css` documents for every set.
- **Verification.** Vitest `tests/vitest/rijkshuisstijlTokenSet.spec.js` (the three tokens absent
  in both blocks, every other check unchanged), stylelint on the layer, `npm run lint`,
  `npm run audit:token-sets -- --check`. No PHP class is touched. Live check on a Nextcloud with the
  set active (coordinator): the header shows the logo at the left on white, no ribbon, in the
  light and in the dark.
