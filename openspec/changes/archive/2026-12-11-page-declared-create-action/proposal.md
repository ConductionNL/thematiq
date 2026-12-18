# Proposal: the create action a page declares

## Why

The zuidwaard start pages (boards zuidwaard/LpSales, LpPlanner, LpFinance) write the top bar's create button as the role's object: Nieuwe lead, Nieuwe klus, Nieuwe factuur. The written button takes its label from the open app's create button (`#app-navigation-vue .app-navigation-new`), and with the set's own-only option it is hidden where there is none. A Launchpad start page has no app navigation, so on every start page the button is missing. Launchpad now declares a start page's create action as a hidden `[data-page-create]` link (launchpad change dashboard-create-action, REQ-DCA-003).

## What changes

- js/header-create.js and js/app-menu.js read `[data-page-create]` as the open page's own create button where the app navigation has none: the written button carries its text, the own-only option shows the button, and the menu's own entry follows the link. The app navigation's button keeps precedence.

## What does not change

Pages without the declaration, every set's options, the menu's other entries.
