/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A set that defines the lint tokens gets a coloured lint behind the header
 * logo in that colour and size. The ribbon is `#nextcloud::before` in
 * systems/nldesign/theme.css; it reads `--nldesign-color-logo-background`,
 * `--nldesign-size-lint` and `--nldesign-size-lint-height`, which
 * systems/nldesign/defaults.css leaves at 0px and transparent. Resolved here
 * over the defaults and a set's own :root block, in cascade order.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const parse = (rel) => postcss.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))

/** The declarations of the header ribbon rule (postcss keeps `!important` apart). */
function ribbon() {
	const out = {}
	parse('css/systems/nldesign/theme.css').walkRules((rule) => {
		if (rule.selector.trim() === '#nextcloud::before') {
			rule.walkDecls((decl) => {
				out[decl.prop] = decl.value.trim()
			})
		}
	})
	return out
}

/** The custom properties a stylesheet declares on :root. */
function rootOf(rel) {
	const out = {}
	parse(rel).walkRules(':root', (rule) => {
		rule.walkDecls(/^--/, (decl) => {
			out[decl.prop] = decl.value.trim()
		})
	})
	return out
}

/** A value with its var() resolved against the declarations, else its fallback. */
function resolve(value, declared) {
	const match = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.*))?\)$/.exec(value.trim())
	if (match === null) {
		return value.trim()
	}
	return declared[match[1]] !== undefined
		? resolve(declared[match[1]], declared)
		: resolve(match[2], declared)
}

/** What the ribbon paints for a set declaring these tokens. */
function painted(setTokens) {
	const declared = {
		...rootOf('css/systems/nldesign/defaults.css'),
		...setTokens,
	}
	const rule = ribbon()
	return {
		width: resolve(rule.width, declared),
		height: resolve(rule.height, declared),
		background: resolve(rule.background, declared),
		content: rule.content,
		display: rule.display,
	}
}

describe('the lint behind the header logo', () => {
	it('is drawn by the ribbon rule from the three lint tokens', () => {
		const rule = ribbon()
		expect(rule.width).toBe('var(--nldesign-size-lint, 0px)')
		expect(rule.height).toBe('var(--nldesign-size-lint-height, 0px)')
		expect(rule.background).toBe(
			'var(--nldesign-color-logo-background, transparent)',
		)
	})

	it('takes the colour and size a set defines', () => {
		expect(
			painted({
				'--nldesign-color-logo-background': '#154273',
				'--nldesign-size-lint': '44px',
				'--nldesign-size-lint-height': '120px',
			}),
		).toEqual({
			width: '44px',
			height: '120px',
			background: '#154273',
			content: "''",
			display: 'block',
		})
	})

	it('stays invisible on a set that defines none of them', () => {
		const ribbonOfDefaults = painted({})
		expect(ribbonOfDefaults.width).toBe('0px')
		expect(ribbonOfDefaults.height).toBe('0px')
	})
})
