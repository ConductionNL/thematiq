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
 * @spec openspec/specs/login-hex-wave/spec.md
 */

import {
	isolate,
	mountHexWave,
} from '@conduction/nextcloud-vue/src/utils/hexWave.js'
import HEX_WAVE_CSS from '@conduction/nextcloud-vue/src/css/hex-wave.css'
import { objectOrNull, readLoginCopy } from './loginCopyState.js'

export const GROUND = 'thematiq-login-hexwave'

/** The width under which the narrow origin applies, as the sign-in's one-column layout. */
export const NARROW = '(max-width: 719px)'

/**
 * A reader of one origin value by its wide key (`originX` or `originY`): the
 * narrow value in a narrow window when the block has it.
 *
 * @param {object} block The hex wave block
 * @param {boolean} isNarrow Whether the window is narrow
 * @return {function(string): (number|string|undefined)} The reader
 */
function originReader(block, isNarrow) {
	return (key) => {
		const narrow = block[key + 'Narrow']
		return isNarrow && narrow !== undefined ? narrow : block[key]
	}
}

/**
 * The origin for the window: the narrow pair under 720px when the block has one.
 *
 * @param {object} block The hex wave block
 * @param {boolean} isNarrow Whether the window is narrow
 * @return {{originX: (number|string), originY: (number|string)}} The origin
 */
export function originFor(block, isNarrow) {
	const originValue = originReader(block, isNarrow)
	const x = originValue('originX')
	const y = originValue('originY')
	return { originX: x ?? '20%', originY: y ?? '18%' }
}

/**
 * The page's hex wave block, from the initial state, or null.
 *
 * @param {object} [win] The window (a seam for tests).
 * @return {object|null} The block
 */
export function readBlock(win = window) {
	const copy = readLoginCopy(win)
	return objectOrNull(copy && copy.hexWave)
}

/**
 * The web root this app is served under, from the apps' web roots or the server's.
 *
 * @param {object} oc The Nextcloud global
 * @return {string} The root
 */
function webRoot(oc) {
	return appRoot(oc) || `${(oc && oc.webroot) || ''}/apps/thematiq`
}

/**
 * The web root the server names for this app, or null.
 *
 * @param {object} oc The Nextcloud global
 * @return {string|null} The root
 */
function appRoot(oc) {
	return (oc && oc.appswebroots && oc.appswebroots.thematiq) || null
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
	return `${webRoot(oc)}/${path}`
}

/**
 * Mount the wave on its ground layer and keep it in step with the narrow-screen query.
 *
 * @param {object} block The hex wave block
 * @param {HTMLElement} ground The ground element
 * @param {Window|null} view The window of the document
 * @return {object} The mountHexWave handle
 */
function mountOn(block, ground, view) {
	const narrow = narrowQuery(view)
	const options = () => originFor(block, narrow !== null && narrow.matches)
	const wave = mountHexWave(ground, {
		cell: block.cell,
		emblem: emblemUrl(block.emblem, view && view.OC),
		...options(),
	})
	followNarrow(narrow, () => wave.update(options()))
	return wave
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
	addWaveStyle(doc)
	return mountOn(block, addGround(doc), doc.defaultView)
}

/**
 * Add the wave's stylesheet to the head once.
 *
 * @param {Document} doc The document.
 * @return {void}
 */
function addWaveStyle(doc) {
	if (doc.getElementById(`${GROUND}-style`)) {
		return
	}
	const style = doc.createElement('style')
	style.id = `${GROUND}-style`
	style.textContent = HEX_WAVE_CSS
	doc.head.appendChild(style)
}

/**
 * Put the fixed, hidden ground layer at the start of the body.
 *
 * @param {Document} doc The document.
 * @return {HTMLElement} The ground element.
 */
function addGround(doc) {
	const ground = doc.createElement('div')
	ground.id = GROUND
	ground.className = GROUND
	ground.setAttribute('aria-hidden', 'true')
	ground.style.cssText =
		'position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden'
	doc.body.prepend(ground)
	isolate(doc.body)
	return ground
}

/**
 * The narrow-screen media query of the window, when it has one.
 *
 * @param {Window|null} view The window.
 * @return {MediaQueryList|null} The query, or null.
 */
function narrowQuery(view) {
	if (!view || typeof view.matchMedia !== 'function') {
		return null
	}
	return view.matchMedia(NARROW)
}

/**
 * Call back when the narrow query flips.
 *
 * @param {MediaQueryList|null} narrow The query.
 * @param {Function} onChange The callback.
 * @return {void}
 */
function followNarrow(narrow, onChange) {
	if (narrow !== null && typeof narrow.addEventListener === 'function') {
		narrow.addEventListener('change', onChange)
	}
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
