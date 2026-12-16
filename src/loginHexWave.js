/**
 * The animated hex grid behind the login page (change login-hex-wave, board
 * conduction/SignInAnimated).
 *
 * lib/Service/LoginCopyService.php adds this bundle (js/vendor/loginHexWave.js) only when the page's
 * set (or the administrator's override) has a `hex_wave` block, which reaches the page as `hexWave`
 * in the initial state `thematiq/login-copy`. The grid itself is nextcloud-vue's framework-free
 * mountHexWave and its stylesheet: one source with CnHexWaveBackground, nothing redrawn here.
 * The set's `--cn-hex-wave-*` tokens colour it.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-hex-wave/specs/login-hex-wave/spec.md
 */

import {
	isolate,
	mountHexWave,
} from '@conduction/nextcloud-vue/src/utils/hexWave.js'
import HEX_WAVE_CSS from '@conduction/nextcloud-vue/src/css/hex-wave.css'

export const GROUND = 'thematiq-login-hexwave'

/**
 * The page's hex wave block, from the initial state, or null.
 *
 * @param {object} [win] The window (a seam for tests).
 * @return {object|null} The block
 */
export function readBlock(win = window) {
	const state = win.OCP && win.OCP.InitialState
	if (!state || typeof state.loadState !== 'function') {
		return null
	}
	try {
		const copy = state.loadState('thematiq', 'login-copy', null)
		const wave = copy && typeof copy === 'object' ? copy.hexWave : null
		return wave && typeof wave === 'object' ? wave : null
	} catch (e) {
		return null
	}
}

/**
 * An app-relative path (`img/…svg`) as a URL under this app's web root.
 *
 * @param {string} path The path
 * @param {object} oc The Nextcloud global
 * @return {string} The URL, empty when there is no path
 */
export function emblemUrl(path, oc = window.OC) {
	if (typeof path !== 'string' || path === '') {
		return ''
	}
	const root =
		(oc && oc.appswebroots && oc.appswebroots.thematiq)
		|| `${(oc && oc.webroot) || ''}/apps/thematiq`
	return `${root}/${path}`
}

/**
 * Draw the grid over the whole page, behind everything on it. Once.
 *
 * @param {object|null} block The hex wave block
 * @param {Document} [doc] The document (a seam for tests).
 * @return {object|null} The mountHexWave handle, null when nothing is drawn
 */
export function drawHexWave(block, doc = document) {
	if (!block || doc.getElementById(GROUND)) {
		return null
	}
	if (!doc.getElementById(`${GROUND}-style`)) {
		const style = doc.createElement('style')
		style.id = `${GROUND}-style`
		style.textContent = HEX_WAVE_CSS
		doc.head.appendChild(style)
	}
	const ground = doc.createElement('div')
	ground.id = GROUND
	ground.className = GROUND
	ground.setAttribute('aria-hidden', 'true')
	ground.style.cssText =
		'position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden'
	doc.body.prepend(ground)
	isolate(doc.body)
	return mountHexWave(ground, {
		cell: block.cell,
		originX: block.originX ?? '20%',
		originY: block.originY ?? '18%',
		emblem: emblemUrl(block.emblem, doc.defaultView && doc.defaultView.OC),
	})
}

/**
 * Read the block and draw the grid when the page is ready.
 *
 * @return {void}
 */
function main() {
	drawHexWave(readBlock())
}

if (typeof window !== 'undefined' && !window.__THEMATIQ_LOGIN_HEXWAVE_TEST__) {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', main)
	} else {
		main()
	}
}
