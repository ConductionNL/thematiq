---
kind: code
---

# The Theming admin page follows its boards: eight tabs on the fleet head

## Why

thematiq#2338 (29 Nov 2026) gave `/settings/admin/theming` four tabs in its own strip: General, Name,
colour and logo, Layout and dark variant, More settings. The last tab is a list of links to twenty
panels. Ruben's review of the same day (REVIEW-THEMATIQ item 20) found the boards still drew the
buildiq square and no tabs, and asked for one tab list for thematiq, drawn on the fleet admin pattern.

The boards are the canon (design-system, 29 Nov 2026: `TqBeheerKop`, `TqBeheer`, every Tq admin
board). They draw eight tabs, so that every panel has a tab and no tab is a link list. This change
aligns the page to them.

## What changes

- **Eight tabs, the fleet head.** The strip is the one `NcBeheerKop` draws for every Conduction admin
  page (nextcloud-vue `CnAdminSettingsShell` with `tabsVariant="underline"`, `tabInFragment`,
  `lazyTabs`, `look="board"`), in this order and with these fragments:
  1. General `#general`: the version card first, then Active token set (preview, download, keep the
     Nextcloud theme in line with the set) and the Token sets table.
  2. Name, colour and logo `#nextcloud`: Nextcloud's own theming form.
  3. Own sets and gallery `#sets`: Own token sets (upload, start from your colours), Theme gallery
     and updates, Scheduled switches, Configuration bundle.
  4. Layout `#layout`: the Layout cards (Workspace, Menu, Brand stripe and sign-in page, Icons,
     colour and website, Changes in this session), Environment marker, AI assistant.
  5. Lettering and dark variant `#typography`: Website: lettering, Fonts, Dark variant, Contrast
     report.
  6. Components and tokens `#tokens`: Components and tokens (with Motion, Custom tokens, Own
     component), Custom CSS.
  7. Groups and apps `#groups`: House style per group, Brand per app, Email and documents.
  8. Changes `#log`: Changes (the log), Restore.
- **More settings goes.** Every panel that the `#more` tab linked to is a card on one of the eight
  tabs. A panel's hash (`#layout`, `#fonts`) still opens its content, now as the tab that holds it.
- **The thematiq heading moves into the version card.** The environment chip sits on the version
  card; no separate Thematiq heading row.
- **No buildiq square, no page-local head actions.** Preview in my session sits in the row under
  the head on General; Everything follows the theme and Save sit in the row under the head on
  Layout, as TqLayout draws them; Documentation is the head's one action.

## Not in this change

- Moving the page onto nextcloud-vue's `CnAdminSettingsShell` is the hydra change
  `admin-settings-tabs`, row 1; this change fixes the tab list that work builds to. Until the Vue
  root exists, `js/admin-tabs.js` draws the eight tabs the way it draws the four today.
- The content of the cards: every card keeps the structure its board draws.

## Boards

design-system, merged 29 Nov 2026: `TqBeheerKop` (the head with the eight tabs), `TqBeheer` (the
generic page), `TqTheming` (General), `TqBeheerNaamKleurLogo` (Name, colour and logo), `TqEigenSets`,
`TqSetUploaden`, `TqMerkenKiezen`, `TqGalerij`, `TqWissels`, `TqBundel` (Own sets and gallery),
`TqLayout`, `TqOmgevingsmarkering`, `TqAiAssistent` (Layout), `TqBeheerLetters`, `TqLettertypen`,
`TqDonker`, `TqContrastrapport` (Lettering and dark variant), `TqComponenten`, `TqBeweging`,
`TqEigenTokens`, `TqTokenToevoegen`, `TqTokenUitfaseren`, `TqEigenComponent`, `TqBasistokens`,
`TqNieuwThema`, `TqOverridesOpslaan`, `TqOverridesUploaden`, `TqEigenCss` (Components and tokens),
`TqGroepen`, `TqMerkPerApp`, `TqEmailDocumenten` (Groups and apps), `TqLogboek`, `TqVersieHerstellen`
(Changes), `TqTokenSet`, `TqSetupOpnieuw`, `TqTokensetToepassen`, `TqThemingBijwerken`,
`TqTerugNaarNextcloud` (General).
