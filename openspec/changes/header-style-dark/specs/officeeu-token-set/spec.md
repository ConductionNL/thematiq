## MODIFIED Requirements

### Requirement: The Tag Line Runs Along The Top Of The Navy Bar
The set MUST declare the brand stripe as the tag line: a 4px navy #020434 line that ends in a 96px
yellow #FFE600 block. Its layout defaults MUST turn on the stripe on the top edge of the bar, a
264px navigation and the rail selected entry (board officeeu/Sidebar: a 4px blue rail on the blue
tint #EFF8FF, the label in 600). The layout block MUST name the light workplace layout with the
header style `dark` (boards officeeu/Header and Main: the workplace bar with the brand block, a
light search field and the person's name and role, drawn on the navy bar), and no other workplace
header style. An administrator's stored choice MUST win.

#### Scenario: The layout block
@e2e exclude Read from token-sets.json: tests/vitest/officeeuTokenSet.spec.js and LayoutOptionsServiceTest resolve the block
- GIVEN the shipped `officeeu` entry
- WHEN its `layout` block is read
- THEN it MUST be the light workplace layout, stripe on, edge `top`, 264px, `rail`, header style `dark`, and nothing else

#### Scenario: The dark workplace bar loads for the set
@e2e exclude Stylesheet resolution only: tests/Unit/Service/LayoutOptionsServiceTest testOfficeEuWearsTheTagLineTheDarkBarAndTheRail
- GIVEN no stored choice and the active set `officeeu`
- WHEN the stylesheets are resolved
- THEN `header-workplace` MUST be among them with `header-dark` right after it

#### Scenario: The tag line on the page
- GIVEN an instance with the `officeeu` set active
- WHEN a signed-in page is drawn
- THEN the bar MUST be navy #020434 with white text on it
- AND the stripe image MUST be navy, ending in a yellow #FFE600 block
