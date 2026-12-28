## MODIFIED Requirements

### Requirement: The renderer loads La Frankendesk as one self-contained file

`extends` is a load instruction (token-set-inheritance). A page with `frankendesk` active MUST load
the `lasuite` design-system stylesheets in the order `design-systems.json` declares, then
`tokens/lasuite`, `tokens/frankendesk`, `token-overrides/frankendesk`, then `tokens/dark/lasuite`
and `tokens/dark/frankendesk` when dark variants are on. The set file carries only what differs
from `lasuite`, and the parent's tokens come first in the cascade.

#### Scenario: Selecting frankendesk loads the lasuite bundle and one token file

- GIVEN an administrator has applied the `frankendesk` token set
- WHEN an authenticated page renders
- THEN the Thematiq stylesheets MUST include, in this order, every `lasuite` bundle stylesheet,
  `tokens/lasuite`, `tokens/frankendesk`, `token-overrides/frankendesk`, `tokens/dark/lasuite`
  and `tokens/dark/frankendesk`
- AND `tokens/lasuite` MUST be loaded once, before `tokens/frankendesk`
