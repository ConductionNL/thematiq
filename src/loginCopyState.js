/**
 * Reads of the sign-in copy block from the page's initial state, shared by the
 * sign-in screens that draw from it.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 */

/**
 * The page's initial state, or null when it cannot load a value.
 *
 * @param {object} win The window
 * @return {object|null} The initial state
 */
function initialState(win) {
	const state = win.OCP && win.OCP.InitialState
	if (!state || typeof state.loadState !== 'function') {
		return null
	}
	return state
}

/**
 * The value when it is an object, otherwise null.
 *
 * @param {*} value The value
 * @return {object|null} The object
 */
export function objectOrNull(value) {
	return value && typeof value === 'object' ? value : null
}

/**
 * The sign-in copy block from the initial state, or null.
 *
 * @param {object} win The window
 * @return {object|null} The copy block
 */
export function readLoginCopy(win) {
	const state = initialState(win)
	if (state === null) {
		return null
	}
	try {
		return objectOrNull(state.loadState('thematiq', 'login-copy', null))
	} catch (e) {
		return null
	}
}
