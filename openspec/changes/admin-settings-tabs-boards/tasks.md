# Tasks: admin-settings-tabs-boards

- [x] 1.1 `templates/settings/page-header.php`, `js/admin-tabs.js`: the strip draws the eight tabs
      of `TqBeheerKop` in order, each with its fragment (`general`, `nextcloud`, `sets`, `layout`,
      `typography`, `tokens`, `groups`, `log`); the `more` tab and its link list go. REQ-ASET-101.
- [x] 1.2 `templates/settings/admin.php`: every panel moves into the tab panel its board names
      (proposal, What changes); the thematiq heading row goes, the environment chip moves onto the
      version card; the Website: lettering and Dark variant cards move from General to Lettering and
      dark variant; the Layout card's Save and Everything follows the theme sit in the row under the
      head of the Layout tab. REQ-ASET-101.
      (The head keeps Documentation only. Preview in my session sits in General's row under the
      head; an open panel's actions, Everything follows the theme and Save among them, sit in the
      row under the strip, `#thematiq-tab-actions`.)
- [x] 1.3 `js/admin-tabs.js`: a panel's hash (`#layout`, `#fonts`, `#css`, ...) opens the tab that
      holds the panel, and the panel inside it; the old `#appearance` and `#more` fragments open the
      tab that now holds their first card. REQ-ASET-101.
- [x] 1.4 Copy EN and NL for the eight tab labels: General, Name, colour and logo, Own sets and
      gallery, Layout, Lettering and dark variant, Components and tokens, Groups and apps, Changes.
- [x] 2.1 Vitest `tests/vitest/admin-tabs.spec.js`: eight tabs, each fragment opens its tab, a panel
      hash lands on its tab; PHPUnit `PageHeaderTest`.
- [ ] 2.2 E2e `tests/e2e/spec-coverage/admin-settings-tabs.spec.ts`: every tab opens by its
      fragment; `admin-board-panels.spec.ts` opens the tab that holds each panel.
      (Written, runs in the nightly; not run live.)
- [ ] 2.3 compdiff against `TqTheming`, `TqBeheerNaamKleurLogo`, `TqBeheerLetters` and `TqLayout`.
