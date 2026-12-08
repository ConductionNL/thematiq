## ADDED Requirements

### Requirement: The kvk set names the website tokens of its portal boards

The kvk token set SHALL name the website tokens its portal boards draw: a 1212px content column with
24px gutters outside it (1260px with them) and a 1212px header column, square corners, a #d9d9d9 card line, #aa418c under the tab
on screen, a 44/52px page title, and the hero band's 48px and 56px room. A workplace page SHALL not
change.

#### Scenario: The portal's content column
- **GIVEN** a portal on the kvk set at 1440px wide
- **WHEN** a visitor opens its start page
- **THEN** the logo, the title and the task tiles start at x 114

#### Scenario: The workplace is untouched
- **GIVEN** an instance on the kvk set
- **WHEN** a member opens a workplace page
- **THEN** no website token is read and the page renders as before

### Requirement: A set may give its website headings a colour and face of their own

The public bridge SHALL read `--nldesign-website-heading-color` and
`--nldesign-website-heading-font-family` before the heading colour and face it uses today. A set
that names neither SHALL render its website headings as before.

#### Scenario: The kvk portal's headings
- **GIVEN** a portal on the kvk set
- **WHEN** a visitor opens its start page
- **THEN** its headings are set in Ciutadella (Roboto where it is missing) in #00526e
