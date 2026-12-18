## ADDED Requirements

### Requirement: A People Widget Initials Badge Is Drawn As A Button, Not A Prose Link
The body-link colour and underline rules of the NL Design and high-contrast systems MUST leave an
`a.cn-people-widget__initials` out, as they leave out the other links drawn as buttons: the badge
MUST keep the colours CnPeopleWidget gives it and MUST NOT be underlined in any state.

#### Scenario: The kvk team strip draws plain initials
- GIVEN a page whose people widget uses `layout: 'avatars'`
- WHEN the page is drawn under any NL Design set or high contrast
- THEN no forced link colour rule paints the initials badge
- AND no rule underlines it, in its normal, hover, visited or focus state
