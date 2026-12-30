/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The sign-in screens read the login copy block from the page's initial
 * state: an object when the state holds one, null otherwise, and never a
 * throw when the state is missing or cannot load the value.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-login-copy
 */

import { describe, it, expect, vi } from 'vitest'
import { objectOrNull, readLoginCopy } from '../../src/loginCopyState.js'

/**
 * A window whose initial state answers `loadState` with `answer`.
 *
 * @param {Function} answer The loadState implementation
 * @return {object} The window
 */
function windowWith(answer) {
	return { OCP: { InitialState: { loadState: vi.fn(answer) } } }
}

describe('objectOrNull', () => {
	it('keeps an object or an array and turns anything else into null', () => {
		const copy = { title: 'Welkom' }
		expect(objectOrNull(copy)).toBe(copy)
		expect(objectOrNull([])).toEqual([])
		expect(objectOrNull(null)).toBeNull()
		expect(objectOrNull(undefined)).toBeNull()
		expect(objectOrNull('Welkom')).toBeNull()
		expect(objectOrNull(0)).toBeNull()
	})
})

describe('readLoginCopy', () => {
	it('reads the login-copy key of thematiq with null as its default', () => {
		const copy = { title: 'Welkom bij Zuiddrecht' }
		const win = windowWith(() => copy)
		expect(readLoginCopy(win)).toBe(copy)
		expect(win.OCP.InitialState.loadState).toHaveBeenCalledWith('thematiq', 'login-copy', null)
	})

	it('answers null when the state holds no object', () => {
		expect(readLoginCopy(windowWith(() => null))).toBeNull()
		expect(readLoginCopy(windowWith(() => 'Welkom'))).toBeNull()
	})

	it('answers null when the page has no initial state to read', () => {
		expect(readLoginCopy({})).toBeNull()
		expect(readLoginCopy({ OCP: {} })).toBeNull()
		expect(readLoginCopy({ OCP: { InitialState: {} } })).toBeNull()
		expect(readLoginCopy({ OCP: { InitialState: { loadState: 'not a function' } } })).toBeNull()
	})

	it('answers null instead of throwing when the state cannot load the value', () => {
		const win = windowWith(() => {
			throw new Error('Could not find initial state login-copy of thematiq')
		})
		expect(readLoginCopy(win)).toBeNull()
	})
})
