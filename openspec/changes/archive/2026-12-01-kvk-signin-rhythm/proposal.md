# KVK sign-in form rhythm

## Why
Measured on a local stack (Nextcloud 34.0.6, thematiq development 943356e, the kvk set, user_oidc with one provider) against board kvk/SignIn: the form starts 18px higher than the board ("Inloggen met je KVK-account" at y 306, board 324), field labels are 14px 600 where the board draws 15px 500, the remember-me label is 14px, "Wachtwoord vergeten?" sits 5px in from the column edge with button padding, the intro text and the divider and footer line are #595959 where the board draws #343434 and #757575, the footer links are bold and the footer ends 4px lower.

## What changes
`css/token-overrides/kvk.css` only: 18px extra above the SSO button (36px from the intro), labels 15px 500 on an 18px line with 6px to the field, the remember-me row 20px with a 15px label, "Wachtwoord vergeten?" a bare 18px link at the column edge, the intro in the set's default ink, divider and footer line in its subtle ink, regular footer links, footer 48px above the window edge.

## Impact
Only the kvk set. Zuiddrecht and the other sets load no rule of this file.
