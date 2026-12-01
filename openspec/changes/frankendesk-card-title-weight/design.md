# Design: La Frankendesk widget title weight

- **Override file.** The rule sits next to the set's other widget rules (hairline, corners, no bar).
- **Read the existing token.** `--frankendesk-card-heading-weight` (600) is in the token file and was
  unused; the rule reads it with 600 as fallback, so the token is the one place to change it.
- **Size untouched.** The board's title sizes differ per widget (17px) and the live sizes already
  differ per widget type; the weight is the flag that holds on every card, so only that changes.
