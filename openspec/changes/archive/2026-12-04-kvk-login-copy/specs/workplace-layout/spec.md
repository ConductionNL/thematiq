## ADDED Requirements

### Requirement: The KVK Set Carries The Copy Of Its Sign-in Board
The kvk token set MUST carry a `login` block with the words board kvk/SignIn writes, in Dutch and
English: the title, the intro line, the SSO label, the divider, the field and remember labels, the
submit, reset and device labels and the footer line.

#### Scenario: The Dutch copy resolves from the set
- GIVEN the kvk set's `login` block from `token-sets.json`
- WHEN the login copy is resolved for `nl`
- THEN the title MUST be "Inloggen op de werkplek"
- AND the SSO label MUST be "Inloggen met je KVK-account"
- AND the footer MUST be "KVK · werkplek op Nextcloud"
