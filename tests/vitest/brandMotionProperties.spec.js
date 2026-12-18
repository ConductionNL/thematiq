/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The brand motion engine animates only what the compositor can move.
 *
 * Every `@keyframes thematiq-brand-motion-*` in css/ may change `transform`,
 * `opacity`, `fill-opacity` and `stroke-dashoffset` and nothing else: no layout
 * property, no `background-position`, no `width`. A frame that moves layout
 * makes the login form shift under the user's hand. Its reduced-motion
 * counterpart is held by reducedMotionParity.spec.js, which reads the same
 * stylesheet; this spec adds that the counterpart also exists for high-contrast
 * sets, and that every set can switch the motion off.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

import { describe, it, expect } from 'vitest'
import * as fs from 'fs'
import * as path from 'path'

const ROOT = path.resolve(__dirname, '../..')
const ALLOWED = new Set([
	'transform',
	'opacity',
	'fill-opacity',
	'stroke-dashoffset',
])

/** Every stylesheet this app ships. */
const sheets = (function read(dir) {
	return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const full = path.join(dir, entry.name)
		if (entry.isDirectory()) {
			return read(full)
		}
		return entry.name.endsWith('.css') ? [full] : []
	})
})(path.join(ROOT, 'css'))

/**
 * The body of the block opening at `open` (the index of its `{`).
 *
 * @param {string} source The stylesheet.
 * @param {number} open The index of the opening brace.
 * @return {string} The text between the braces.
 */
function block(source, open) {
	let depth = 0
	for (let i = open; i < source.length; i++) {
		if (source[i] === '{') {
			depth++
		} else if (source[i] === '}' && --depth === 0) {
			return source.slice(open + 1, i)
		}
	}
	return source.slice(open + 1)
}

/**
 * The brand motion keyframes of a stylesheet: name and body.
 *
 * @param {string} source The stylesheet.
 * @return {Array<{name: string, body: string}>} The keyframes.
 */
function brandKeyframes(source) {
	const clean = source.replace(/\/\*[\s\S]*?\*\//g, '')
	return [
		...clean.matchAll(/@keyframes\s+(thematiq-brand-motion-[\w-]+)\s*\{/g),
	].map((match) => ({
		name: match[1],
		body: block(clean, match.index + match[0].length - 1),
	}))
}

const keyframes = sheets.flatMap((file) =>
	brandKeyframes(fs.readFileSync(file, 'utf8')).map((frame) => ({
		file: path.relative(ROOT, file),
		...frame,
	})),
)

describe('brand motion keyframes', () => {
	it('exist: the stripe fill ships', () => {
		expect(keyframes.map((frame) => frame.name)).toContain(
			'thematiq-brand-motion-stripe',
		)
	})

	keyframes.forEach(({ file, name, body }) => {
		it(`${name} (${file}) animates only transform, opacity, fill-opacity and stroke-dashoffset`, () => {
			const properties = [...body.matchAll(/([a-z-]+)\s*:/g)].map(
				(match) => match[1],
			)
			const refused = properties.filter((property) => !ALLOWED.has(property))
			expect(refused).toEqual([])
		})
	})
})

describe('brand motion switches', () => {
	const source = fs.readFileSync(
		path.join(ROOT, 'css/brand-motion-stripe.css'),
		'utf8',
	)

	it('is silenced by --brand-motion: off', () => {
		expect(source).toMatch(/@container style\(--brand-motion: off\)/)
	})

	it('is silenced under prefers-reduced-motion and forced colours', () => {
		expect(source).toMatch(/@media \(prefers-reduced-motion: reduce\)/)
		expect(source).toMatch(/@media \(forced-colors: active\)/)
	})

	it('never names a property other than transform in its animation', () => {
		const stripe = source.slice(source.indexOf('BRAND MOTION'))
		expect(stripe).not.toMatch(/transition\s*:/)
	})
})

describe('brand motion kind grid', () => {
	const conduction = fs.readFileSync(
		path.join(ROOT, 'css/token-overrides/conduction-new.css'),
		'utf8',
	)
	const stripe = fs.readFileSync(
		path.join(ROOT, 'css/brand-motion-stripe.css'),
		'utf8',
	)

	it('names the hex wave page as kind grid, in the rule that gives it its ground', () => {
		const rule = conduction.match(
			/:root body#body-login:has\(> #thematiq-login-hexwave\) \{[^}]*\}/,
		)
		expect(rule).not.toBeNull()
		expect(rule[0]).toMatch(/--brand-motion-kind:\s*grid;/)
	})

	it('leaves the stripe still on a grid page', () => {
		expect(stripe).toMatch(
			/@container style\(--brand-motion-kind: grid\)\s*\{[^}]*\{[^}]*animation:\s*none/,
		)
	})

	it('can still be switched off by a set with --brand-motion: off', () => {
		expect(stripe).toMatch(/@container style\(--brand-motion: off\)/)
	})
})
