# The kvk set draws a record's header as the boards do

## Why

Lane DQ, item 1 (BUILD-BRIEF "Pixel-perfect rule"): the measurement of 1 Dec 06:30 UTC flagged the case header high on
kvk/DqCaseSoleProprietorship and kvk/DqCaseAnnualAccounts. Every KvK record board (the two cases, DqCompany, PqCompany,
PqContactMoment) draws the header as a white card, square, with a 4px orange line on top and the name at 30px in the
petrol heading face. The library's board look, which Dossiq uses, draws that header on the grey page ground with a 28px
title in the body face.

## What changes

- `css/token-overrides/kvk.css` (loaded only while the kvk set is active) gets a detail header block on the library's own
  class names (`.cn-look-board .cn-detail-page__header--board`): white card, 1px hairline, 4px top line in the set's
  highlight colour, radius 0, padding 22px 24px; row 2 (pills, breadcrumb, step line) above the name; the name in the
  set's heading face and colour at 30px.
- Every colour is a token of the set, so the generated dark variant keeps up.

Generic: the library, Dossiq and Pipelinq are untouched; Zuiddrecht and every other set keep their headers exactly. The
case actions (transition buttons per case type) and "stap n van m" were already in place (Dossiq `transitionActionsFrom`,
`headerFields` step chip).
