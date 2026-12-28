## Decisions

- The design system's stylesheets are the child's. A chain may cross design systems, and the child's wins; only token, override and dark layers are inherited.
- A parent id that names no known set, or a cycle, ends the chain. A bad manifest never breaks a page.
- Depth is capped at 4 ancestors.
- The generated dark variant, the contrast report and the token gate still read one file per set. frankendesk's own files already declare every parent token (checked: zero parent-only declarations in light and dark), so they were left whole; reducing them to deltas needs the generators to resolve the chain and is a follow-up.
