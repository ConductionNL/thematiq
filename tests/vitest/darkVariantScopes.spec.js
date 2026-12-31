/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The scopes of every generated dark variant (css/tokens/dark/*.css), read from
 * the files a page loads. The dark block for the operating system's preference
 * only matches a body that made no explicit theme choice, and the explicit dark
 * block matches a body that chose dark, whatever the operating system says.
 *
 * @spec openspec/specs/dark-mode/spec.md#scenario-auto-theme-follows-a-dark-os
 * @spec openspec/specs/dark-mode/spec.md#scenario-explicit-light-choice-on-a-dark-os-stays-light
 * @spec openspec/specs/dark-mode/spec.md#scenario-explicit-dark-choice-on-a-light-os-renders-dark
 * @spec openspec/specs/dark-mode/spec.md#scenario-anonymous-login-page-follows-the-os
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const DIR = path.resolve(__dirname, '../../css/tokens/dark')
const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.css'))
const read = (f) =>
	fs.readFileSync(path.join(DIR, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

/** The selector list that opens the media block for the OS preference. */
function osScope(css) {
	const at = css.indexOf('@media (prefers-color-scheme: dark)')
	return at === -1
		? null
		: css.slice(
				css.indexOf('{', at) + 1,
				css.indexOf('{', css.indexOf('{', at) + 1),
			)
}

/** The selector list of the first rule after the media block that names the explicit dark scope. */
function explicitScope(css) {
	const m = css.match(/^body\[data-theme-dark\][^{]*\{/m)
	return m ? m[0] : null
}

describe('The generated dark variants', () => {
	it('ship for every dark file', () => {
		expect(files.length).toBeGreaterThan(50)
	})

	it('scope the OS block to a body without an explicit theme, so Auto follows a dark OS and the login page too', () => {
		const wrong = files.filter((f) => {
			const scope = osScope(read(f))
			return !(
				scope
				&& scope.includes(
					'body:not([data-theme-light]):not([data-theme-dark])',
				)
				&& scope.includes(':not([data-theme-light-highcontrast])')
				&& scope.includes(':not([data-theme-dark-highcontrast])')
			)
		})
		expect(wrong).toEqual([])
	})

	it('keep an explicit light choice out of the OS block, on body and on :root', () => {
		const wrong = files.filter((f) => {
			const scope = osScope(read(f)) ?? ''
			return !(
				scope.includes(':not([data-theme-light])')
				&& /:root:is\(:not\(:has\(> body:is\([^)]*\[data-theme-light\]/.test(
					scope,
				)
			)
		})
		expect(wrong).toEqual([])
	})

	it('draw an explicit dark choice at the top level, outside the media query, so a light OS still renders dark', () => {
		const wrong = files.filter((f) => {
			const css = read(f)
			const scope = explicitScope(css)
			const before = scope ? css.slice(0, css.indexOf(scope)) : ''
			const depth = before.split('{').length - before.split('}').length
			return !(
				scope
				&& /body\[data-themes\*=['"]?dark['"]?\]/.test(css)
				&& depth === 0
			)
		})
		expect(wrong).toEqual([])
	})
})
