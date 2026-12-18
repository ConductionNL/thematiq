## ADDED Requirements

### Requirement: The list page's state tabs and segment switch follow board DqCases v2
The frankendesk set SHALL leave a quick-filter strip drawn as tabs to the library's tab styling and SHALL
colour it and the segment switch from its workplace tokens.

#### Scenario: Quick filters drawn as tabs
- GIVEN an index page in the board look with `quickFilterStyle: "tabs"` under the frankendesk set
- WHEN the page renders
- THEN the tabs draw underlined on the hairline with their counts in pills, the current tab in #000091 with a 2px indicator

#### Scenario: Quick filters drawn as chips
- GIVEN an index page in the board look with chip quick filters under the frankendesk set
- THEN they draw as joined 36px buttons as before

#### Scenario: Segment switch
- GIVEN an index page with `segmentFilters` under the frankendesk set
- THEN the buttons are square with a 1px edge in the text colour, 14px, and the pressed one is filled #000091 with white words
