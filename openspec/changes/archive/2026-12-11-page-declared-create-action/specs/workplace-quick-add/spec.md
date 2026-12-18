## ADDED Requirements

### Requirement: A page without app navigation declares its own create action
A page MAY declare its own create action as an element with `data-page-create` (a hidden link whose text is the
label). Where the open app's navigation has no create button, the top bar MUST take the first such element as the
open app's own create button: a written button MUST carry its text, the own-only option MUST show the button, and the
create menu's own entry MUST follow it. The app navigation's create button MUST win over a declared one.

#### Scenario: The sales start page
- GIVEN the zuidwaard set (written button, own-only) and Joost Hermans' Launchpad start page, which declares "Nieuwe lead"
- THEN the bar MUST show the create button labelled "Nieuwe lead"
- AND the create menu's first entry "Nieuwe lead" MUST open pipelinq's leads with the create dialog

#### Scenario: The owner's start page declares nothing
- GIVEN the same set on Marloes Verbrugge's start page, which declares no create action
- THEN the bar MUST NOT show the create button
