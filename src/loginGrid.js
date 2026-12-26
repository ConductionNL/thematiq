/**
 * The login page's widget grid (change login-widget-grid).
 *
 * lib/Service/LoginCopyService.php adds this bundle (js/vendor/loginGrid.js) to the login page only
 * with the light workplace and only when the resolved copy has a grid (`grid` in the initial state
 * `thematiq/login-copy`). The form stays Nextcloud's own, in its fixed column; this draws the panel
 * beside it (`aside.thematiq-login-aside`, as change login-aside did) and mounts nextcloud-vue's
 * CnWidgetGrid in it with `host="public"`: only the `login-*` types this bundle registers
 * `public: true` mount, and an unknown key renders an inert placeholder.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

import { createApp, h } from 'vue'
import CnWidgetGrid from '@conduction/nextcloud-vue/dist/esm/components/CnWidgetGrid/CnWidgetGrid.vue.js'
import {
	getWidgetTypeEntry,
	registerDashboardWidget,
} from '@conduction/nextcloud-vue/dist/esm/components/CnWidgetGrid/dashboardWidgetRegistry.js'
import { LOGIN_WIDGETS } from './loginGrid/widgets.js'
import { objectOrNull, readLoginCopy } from './loginCopyState.js'

export const ASIDE = 'thematiq-login-aside'

/**
 * Register the login widget types as public catalogue entries, once.
 *
 * @return {void}
 */
export function registerLoginWidgets() {
	for (const [key, entry] of Object.entries(LOGIN_WIDGETS)) {
		if (getWidgetTypeEntry(key) === null) {
			registerDashboardWidget(key, {
				renderer: entry.component,
				form: null,
				defaultContent: {},
				displayName: entry.displayName,
				icon: entry.icon,
				public: true,
				surfaces: ['login-page'],
			})
		}
	}
}

/**
 * The grid from the initial state, or null.
 *
 * @param {object} [win] The window (a seam for tests).
 * @return {{formSide: string, widgets: Array<object>}|null} The grid.
 */
export function readGrid(win = window) {
	const copy = readLoginCopy(win)
	const grid = objectOrNull(copy && copy.grid)
	return grid && hasWidgets(grid) ? grid : null
}

/**
 * Whether the grid names at least one widget.
 *
 * @param {object} grid The grid
 * @return {boolean} True when it has widgets
 */
function hasWidgets(grid) {
	return Array.isArray(grid.widgets) && grid.widgets.length > 0
}

/**
 * Add the aside panel the grid mounts in, and mark the body for its layout.
 *
 * @param {Document} doc The document.
 * @param {string} side The form side, 'start' or 'end'.
 * @return {HTMLElement} The inner element to mount on.
 */
function addAside(doc, side) {
	const panel = doc.createElement('aside')
	panel.className = ASIDE
	const inner = doc.createElement('div')
	inner.className = ASIDE + '__inner thematiq-login-grid'
	panel.appendChild(inner)
	doc.body.appendChild(panel)
	doc.body.setAttribute('data-thematiq-login-aside', '')
	doc.body.setAttribute('data-thematiq-login-grid', side)
	return inner
}

/**
 * Draw the panel and mount the grid in it, once.
 *
 * @param {{formSide: string, widgets: Array<object>}} grid The grid.
 * @param {Document} [doc] The document (a seam for tests).
 * @return {object|null} The mounted app, or null when there was nothing to do.
 */
export function mountLoginGrid(grid, doc = document) {
	if (
		grid === null
		|| doc.body === null
		|| doc.querySelector('.' + ASIDE) !== null
	) {
		return null
	}
	registerLoginWidgets()
	const inner = addAside(doc, grid.formSide === 'end' ? 'end' : 'start')

	const app = createApp({
		render: () =>
			h(CnWidgetGrid, {
				widgets: grid.widgets,
				slotName: 'body',
				host: 'public',
				columns: 12,
			}),
	})
	app.mount(inner)
	return app
}

/**
 * Read the grid and mount it when the page is ready.
 *
 * @return {void}
 */
function main() {
	mountLoginGrid(readGrid())
}

if (typeof window !== 'undefined' && !window.__THEMATIQ_LOGIN_GRID_TEST__) {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', main)
	} else {
		main()
	}
}
