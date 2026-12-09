# Design: La Frankendesk text face everywhere

## Decisions

- **Override file, not token file.** The token file is one flat `:root` block of the set's
  `--nldesign-*` tokens, compared one-to-one with `lasuite.css`. `--lasuite-font-family` is a design
  system variable, so it goes in the set's override file, which already redeclares other
  `--lasuite-*` values (the surfaces).
- **A literal stack, not `var(--nldesign-font-family)`.** The bridge derives
  `--nldesign-font-family` from `--lasuite-font-family`; pointing back would make the value depend on
  which layer won, and a cycle resolves to nothing. The literal equals the token file's stack.
- **The Marianne gate is untouched.** With `marianne_enabled` on, the `@font-face` still loads, but
  La Frankendesk does not name the family, as its requirement already says.
