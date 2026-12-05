## ADDED Requirements

### Requirement: The baarn set draws the launchpad's status tags square
The baarn set MUST draw the status tags of a launchpad record list and the attention card's app tag as square tags,
20px tall, 12px 600 on an 8px side pad, with work in progress in the light blue and the deep blue text.

#### Scenario: Today's My cases card
- GIVEN the baarn set and a Today dashboard with a My cases card and a Today first card
- WHEN the dashboard renders
- THEN every status tag in My cases has radius 0, height 20px and font size 12px
- AND an in-progress tag has background #E8F2F9 and text #156299
- AND the Today first card's app tag has radius 0

### Requirement: The baarn set sets the More button's label at 400
The baarn set MUST draw the launchpad More button's label at font weight 400.

#### Scenario: The page header's More button
- GIVEN the baarn set and any launchpad dashboard
- WHEN the page renders
- THEN the More button's label has font weight 400
