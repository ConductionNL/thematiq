## ADDED Requirements

### Requirement: Record header buttons follow board DqCase
Under the frankendesk set, the buttons with words in a record page's header SHALL be square, 40px high,
15px medium, without an icon, the primary filled #000091 and a secondary white with a #000091 edge and words.

#### Scenario: Case page header
- GIVEN a case page in the board look under the frankendesk set
- WHEN it renders "Aanvulling vragen" (secondary) and "Intake afronden" (primary)
- THEN both are square 40px buttons with 15px words and no icon, outlined and filled in #000091

#### Scenario: List stepper
- GIVEN the previous and next record buttons (icon only)
- THEN they keep their own look
