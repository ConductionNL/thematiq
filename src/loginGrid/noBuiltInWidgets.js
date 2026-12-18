/**
 * Stands in for nextcloud-vue's `CnWidgetGrid/builtInWidgets.js` in the login grid's bundle
 * (webpack.login-grid.config.js). Under `host="public"` CnWidgetGrid never reads the built-ins, so
 * the login page does not load them: they reach for `@nextcloud/*` and a session the page has not.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-widget-grid/design.md#d3-one-bundle-loaded-only-when-there-is-a-grid
 */

export const BUILT_IN_WIDGETS = Object.freeze({})
