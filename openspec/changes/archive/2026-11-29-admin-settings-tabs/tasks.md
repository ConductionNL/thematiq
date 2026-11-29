# Tasks: admin-settings-tabs

- [x] 1.1 `templates/settings/page-header.php`: the tab strip (General, Name, colour and logo, Layout
      and dark variant, More settings) under the header; the buildiq square removed. REQ-ASET-101.
- [x] 1.2 `templates/settings/admin.php`: the overview in three tab panels (`general`, `appearance`,
      `more`), the panels unchanged. REQ-ASET-101.
- [x] 1.3 `js/admin-tabs.js`: the open tab follows the fragment, Nextcloud's form is the `nextcloud`
      panel, a panel's hash lands on the tab that links to it, arrow keys, Home and End. REQ-ASET-101.
- [x] 1.4 `js/playground.js`: the Preview's first tab in full view leaves the fragment alone.
- [x] 1.5 `css/admin-page.css`: the underline strip as launchpad's admin page draws it.
- [x] 1.6 `lib/Settings/PageHeader.php`, `js/admin-panels.js`: no buildiq square.
- [x] 1.7 Copy EN and NL.
- [x] 2.1 Vitest `tests/vitest/admin-tabs.spec.js`; PHPUnit `PageHeaderTest`.
- [x] 2.2 E2e `tests/e2e/spec-coverage/admin-settings-tabs.spec.ts`: each tab opens by its fragment.
