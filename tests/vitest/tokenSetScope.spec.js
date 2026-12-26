/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Token sets only override on `:root` (css-architecture: "Token set only
 * overrides `:root` scope"). An element-level rule in a set would beat the
 * Layer 2 defaults by specificity instead of by load order.
 */
import { describe, expect, it } from 'vitest'
import fs from 'fs'
import path from 'path'

const dir = path.resolve(__dirname, '..', '..', 'css/tokens')

/** A stylesheet without its comments, which may quote selectors as examples. */
function withoutComments(css) {
	return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

/** The selector of every rule: the text in front of each opening brace. */
function selectors(css) {
	const found = []
	let before = ''
	for (const char of withoutComments(css)) {
		if (char === '{') {
			found.push(before.trim())
			before = ''
		} else if (char === '}' || char === ';') {
			before = ''
		} else {
			before += char
		}
	}
	return found
}

describe('token set files', () => {
	const files = fs.readdirSync(dir).filter((name) => name.endsWith('.css'))

	it('ships token sets to check', () => {
		expect(files.length).toBeGreaterThan(50)
	})

	it('declare their custom properties on :root and on nothing else', () => {
		const offenders = {}

		for (const file of files) {
			const others = selectors(
				fs.readFileSync(path.join(dir, file), 'utf8'),
			).filter((selector) => selector !== ':root')
			if (others.length > 0) {
				offenders[file] = others
			}
		}

		expect(offenders).toEqual({})
	})

	it('read selectors correctly: a rule on an element is found', () => {
		expect(
			selectors(':root { --a: 1; }\n/* h1 { } */ body { color: red; }'),
		).toEqual([':root', 'body'])
	})
})
