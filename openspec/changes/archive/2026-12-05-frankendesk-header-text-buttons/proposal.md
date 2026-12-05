# La Frankendesk draws a list page's text buttons as board DqCases

## Why
Board frankendesk/DqCases draws Kolommen and Exporteren beside the title as text buttons (.f-btn-3): 40px, 16px in,
square, no edge, on the grey ground, blue 15px medium words beside the icon. nextcloud-vue#2819 lets a page declare a
header button `variant: "tertiary"`; Dossiq's frankendesk example set does so for My cases. The set has no rule for a
tertiary header button yet, so it renders as NcButton's default text button (radius 8, 14px, grey words).

## What changes
`css/token-overrides/frankendesk.css` styles `.cn-index-page__header-buttons .button-vue--tertiary` on a board-look
page. Only the frankendesk set, and only a header button a page declares tertiary: every other set and every page
that keeps secondary buttons is unchanged.
