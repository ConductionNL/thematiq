# Proposal: KVK's top bar as the kvk/Header board (second part: the bar's end)

## Why
After #2420 the kvk/Header board still differs from the demo bar (compare-report 1 Dec 06:30 UTC): the bar is 68px
(board 75px: a 6px band, a 68px row, a 1px rule), the create button is a 44px round plus (board: a written magenta
"Nieuwe zaak" button, 40px, 4px corners), the search field is a 560px grey pill (board: white, 420px at most, a 1px
grey edge, 4px corners), the bell has a small dot (board: an orange 18px badge) and the avatar is pale (board: petrol,
36px).

## What changes
- Generic: `js/header-create.js` can draw the Quick add button as a written button. A set asks for it with the custom
  property `--thematiq-quick-add-labelled: 1` in its override sheet. The label is the open app's own create button
  (`#app-navigation-vue .app-navigation-new`, "Nieuwe zaak" in Dossiq, "Nieuw contactmoment" in Pipelinq), else the
  menu's title. The label is the accessible name, so the button drops its `aria-label`. Every app with a create
  button in its navigation gets this for free; no app is named in code.
- `css/token-overrides/kvk.css`: the 75px bar with its row under the band, the written button in the set's action
  colour, the white square search field, the orange notification badge and the petrol avatar, all from set tokens.

## Not in this change
The search words ("Zoek op KVK-nummer, naam of zaaknummer") are configuration: thematiq's `search_placeholders` map
(`{"dossiq": "..."}`). The role under the name is the person's profile role (seed data). A notification count inside
the badge needs the notifications API; the badge is drawn without a figure.

## Impact
JS (opt-in, inert without the property) and the kvk override sheet. Zuiddrecht and the other sets are unchanged.
