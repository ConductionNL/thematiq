# workplace-app-sheets Specification

## Purpose
How the light layout's app sheets and their small script draw Mail, Calendar and Deck as the MlInbox, MlThreadList, MlThread, ClWeek, ClMonth, ClEventPopover, TbBoard and TbCard boards, in detail.

## Requirements

### Requirement: Mail's folders fold to a rail while a conversation is open (REQ-TQAS-001)
On a Mail page in the light layout, the folders MUST be 34 px rows in body text under a 34 px New
message button with a pencil. From 1024 px wide, while a conversation is open, the folder column MUST
fold to a 64 px rail of icons with a small label under each, as MlThread draws it. Keyboard focus in
the column, or an open folder menu, MUST unfold the full column over the list at once; the pointer MUST
unfold it after 200 ms, so crossing the rail does not flash it. A row without an icon ("Show all
folders") MUST NOT show in the rail. A browser without style queries MUST keep the column unfolded.

#### Scenario: Opening a conversation folds the folders
- GIVEN Mail in a 1440 px window
- WHEN a conversation is opened
- THEN the folder column MUST be 64 px wide with an icon and a label per folder

#### Scenario: The keyboard unfolds at once
@e2e exclude covered by tests/vitest/workplaceLayout.spec.js::workplace layout: every app's standard structures unfolds the rail at once for keyboard focus, with no timer in the way (vitest)
- GIVEN the folded rail
- WHEN a folder receives keyboard focus
- THEN the full column MUST show without delay

### Requirement: Mail's list and conversation follow MlInbox and MlThread (REQ-TQAS-002)
The conversation list MUST be one 410 px white column of rows with a hairline between them: a 32 px
initials circle in the primary's light tint, then sender, subject and a one-line preview. The selected
row MUST be in the primary's light tint with a 3 px primary edge. Unread MUST be an 8 px primary dot
before the avatar. A row MUST mark an attachment with the paperclip only. The list's date groups MUST
stay for screen readers only. The conversation MUST be white cards on the grey surface under a white
subject bar with the subject at 20 px. Attachments MUST be rows with a typed badge, the name as a link
and the size at the end; Reply MUST start its row. With no conversation open, the pane MUST show an
envelope in a white circle over the words "Select a conversation", centred, without Mail's paragraph
and second New message button.

#### Scenario: The empty reading pane
@e2e exclude covered by tests/vitest/mailSheet.spec.js::shows the envelope and the translated "Select a conversation" in the empty reading pane (vitest)
- GIVEN Mail with no conversation open and a Dutch user
- WHEN the pane renders
- THEN it MUST show the envelope and the translated "Select a conversation"

#### Scenario: An unread row
@e2e exclude covered by tests/vitest/mailSheet.spec.js::draws an unread conversation as an 8px primary dot standing before the avatar (vitest)
- GIVEN an unread conversation in the list
- WHEN the list renders
- THEN an 8 px dot in the primary MUST stand before the avatar

### Requirement: Calendar follows ClWeek, ClMonth and ClEventPopover (REQ-TQAS-003)
On a Calendar page in the light layout, the grid MUST be white with hairlines and the weekend a shade
darker; a day heading MUST be the day in muted text and today the primary. Pointing at the grid MUST
NOT grey a whole row. An entry MUST be its calendar's colour at 14 % with a 3 px edge in that colour,
the title semibold over the time in muted text. In the week view a day heading MUST read the weekday
and the day of the month ("Mon 12"), taken from the column's own date. In the month view day numbers
MUST be plain, today's in a filled primary badge, and a timed entry a chip in its calendar's tint with
a 3 px edge. The navigation MUST be 34 px rows in 14 px, and the new event button MUST read "New
event". The event popover MUST have a 1 px border, a 10 px radius and no focus ring round the whole
box.

#### Scenario: A week day heading
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::names a week day "Mon 23" from the column's own date, also after a re-render (vitest)
- GIVEN the week view with a column dated 2026-11-23
- WHEN the heading renders
- THEN it MUST read the weekday the app wrote and "23"

#### Scenario: The month view keeps its weekday heads
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::leaves the month view's weekday heads alone (vitest)
- GIVEN the month view
- WHEN the script runs
- THEN the weekday heads MUST stay as the app wrote them

### Requirement: Deck follows TbBoard and TbCard (REQ-TQAS-004)
On a Deck page in the light layout, the board MUST be a white canvas with a 60 px title row (the title
at 20 px) and a hairline under it, and one grey 224 px column per stack, 10 px apart on a 12 px margin,
each with a 32 px small uppercase heading. A column MUST scroll as a whole. A card MUST be white with a
hairline and the control radius, its labels above the title as coloured capitals without a chip, the
title at 14 px, then the person first and the due date in 12 px. The card menu MUST show when the card
is pointed at or has focus. The navigation MUST be 34 px rows in 14 px. An open card in the sidebar MUST
sit in the shared sidebar panel of workplace-layout, its tabs as a strip of folder tabs in text.

#### Scenario: The columns of TbBoard
- GIVEN a Deck board with five stacks
- WHEN it renders in a 1440 px window
- THEN each stack MUST be a grey 224 px column of white cards

### Requirement: The app layer script acts only with its sheet (REQ-TQAS-005)
The app parts of `js/workplace-apps.js` MUST act only on their own app's page while that app's sheet is
on it: the sheet sets `--thematiq-app-layer` to its app on the root (`mail`, `calendar` or `deck`),
which replaces `--thematiq-workplace-apps`. On a Mail page the script MUST set "Select a conversation"
and on a Calendar page "New event", translated, as quoted CSS variables the sheets show in place of the
app's own text; on a Calendar page it MUST name week day headings as REQ-TQAS-003 says and keep doing so
after the app renders again; on a Deck page it MUST draw the card faces of REQ-TQAS-004. The input-mode
mark `data-thematiq-pointer` is no longer an app part: workplace-layout REQ-TQSS-005 sets it on every
page with the light layout. The script MUST write text only.

#### Scenario: Without the sheet
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::the workplace app layer script leaves the week day headings as the app wrote them without Calendar's sheet (vitest)
- GIVEN a Calendar page whose root does not name `calendar` in `--thematiq-app-layer`
- WHEN the script runs
- THEN the week day headings MUST stay as the app wrote them

#### Scenario: Another app's sheet does not wake Mail's words
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::does not wake Mail's words on a Deck page, nor without Mail's sheet (vitest)
- GIVEN a Deck page with the Deck sheet
- WHEN the script runs
- THEN `--thematiq-mail-empty-title` MUST NOT be set

#### Scenario: The keyboard brings the focus ring back
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::marks pointer use and clears the mark on a key press (vitest)
- GIVEN the root is marked `data-thematiq-pointer`
- WHEN a key is pressed
- THEN the mark MUST be cleared

### Requirement: Calendar fades entries that have passed (REQ-TQAS-101)
On a Calendar page in the light layout, an entry that has ended (FullCalendar's `fc-event-past`) MUST be
drawn faded in the week and the month view, as ClWeek draws it, while its title and time keep at least
4.5:1 against what they sit on. The rule MUST read tokens only and MUST start at the app's content
element.

#### Scenario: Yesterday's meeting
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::fades a past entry in the week and the month view, from tokens and the content element (vitest)
- GIVEN the week view on a Wednesday with a meeting on Monday
- WHEN the week renders
- THEN Monday's meeting MUST be faded and today's MUST NOT

#### Scenario: The text stays readable
@e2e exclude Computed in the test: the faded text colour against the entry's tint on white
- GIVEN a faded entry under the Zuiddrecht set
- WHEN its colours are computed
- THEN the title MUST reach 4.5:1

### Requirement: Calendar draws an entry not answered yet with a dashed frame (REQ-TQAS-102)
An entry Calendar marks as tentative, or as waiting for the person's answer, MUST be drawn with a
dashed 1 px frame and a dashed 3 px edge in its calendar's colour on a white ground, as ClWeek draws
Thursday's rollout review. When Calendar marks neither state on the entry's element, the requirement
applies to the tentative state alone and the builder MUST note that in the task.

#### Scenario: A tentative meeting
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::draws an entry not answered yet, or tentative, with a dashed frame and a dashed 3px edge on white (vitest)
- GIVEN a meeting the person accepted tentatively
- WHEN the week renders
- THEN the entry MUST have a dashed frame and edge

### Requirement: Deck lifts a card mid-move (REQ-TQAS-103)
While a Deck card is dragged in the light layout, the card under the pointer MUST be drawn lifted, with
a shadow and a slight tilt, as TbBoard draws it. With reduced motion asked for, the tilt MUST be left
out. The rules MUST read tokens only and start at Deck's content element. When the dragged copy is
drawn outside that element, the lift MUST be left out rather than styled from the body. TbBoard's
dashed slot where the card will land is not drawn: Deck passes no `dropPlaceholder` to smooth-dnd, so
no element marks the place, and drawing one would take a change to Deck's own code (see the proposal's
"Not in this change").

#### Scenario: A card between two columns
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::lifts the dragged card from Deck's content element, the tilt only without reduced motion (vitest)
- GIVEN a Deck board
- WHEN a card is dragged towards another column
- THEN the card MUST be lifted

#### Scenario: Reduced motion
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::lifts the dragged card from Deck's content element, the tilt only without reduced motion (vitest)
- GIVEN the person asks for reduced motion
- WHEN a card is dragged
- THEN the card MUST NOT tilt
