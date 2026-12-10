/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Summer Breeze draws Nextcloud's solid status fills (`--color-element-*`,
 * such as a done step's dot) in its own status colours, and the check on
 * each fill stays at 3:1 (WCAG 1.4.11), in the light set and its dark variant.
 *
 * Resolves the real bundle: the design system's stylesheets in
 * design-systems.json order, then tokens/summer-breeze.css, then the dark
 * variant. Only rules that reach `<body>` (or the root above it) count.
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { compact } from './support/cssText.js'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const SYSTEM = JSON.parse(read('design-systems.json')).find(
	(s) => s.id === 'summer-breeze',
)
const BUNDLE = [
	...SYSTEM.stylesheets.map((s) => `css/${s}.css`),
	'css/tokens/summer-breeze.css',
	'css/tokens/dark/summer-breeze.css',
]
const STATUSES = ['error', 'warning', 'success', 'info']
const NON_TEXT = 3

/** The selectors that reach body: always, and in each dark environment. */
const ALWAYS = [':root', 'body']
const ENVIRONMENTS = {
	light: { selectors: ALWAYS, media: false },
	'system dark preference': {
		selectors: [
			...ALWAYS,
			':root:is(:not(:has(> body:is([data-theme-light], [data-theme-dark], [data-theme-light-highcontrast], [data-theme-dark-highcontrast]))))',
		],
		media: true,
	},
	'explicit dark theme': {
		selectors: [
			...ALWAYS,
			':root:is(:has(> body[data-theme-dark]), :has(> body[data-themes*=dark]))',
		],
		media: false,
	},
}

/**
 * The custom properties on body in an environment, `!important` first,
 * then source order.
 *
 * @param {object} env The environment.
 * @return {Record<string, string>} Property to raw value.
 */
function vars(env) {
	const wanted = env.selectors.map(compact)
	const won = {}
	for (const file of BUNDLE) {
		postcss.parse(read(file)).walkRules((rule) => {
			const inMedia = rule.parent.type === 'atrule'
			if (
				(inMedia && !env.media)
				|| !rule.selectors.some((s) => wanted.includes(compact(s)))
			) {
				return
			}
			rule.walkDecls(/^--/, (d) => {
				if (won[d.prop]?.important && !d.important) {
					return
				}
				won[d.prop] = { value: d.value, important: d.important }
			})
		})
	}
	return Object.fromEntries(Object.entries(won).map(([k, v]) => [k, v.value]))
}

/**
 * A custom property's literal value, every var() resolved.
 *
 * @param {Record<string, string>} all The custom properties on body.
 * @param {string} name The property.
 * @return {string} The literal.
 */
function value(all, name) {
	let v = all[name]
	expect(v, `${name} is not declared`).toBeDefined()
	for (let i = 0; i < 20 && /var\(/.test(v); i++) {
		v = v.replace(/var\(\s*(--[\w-]+)\s*(?:,[^()]*)?\)/g, (m, n) => all[n] ?? m)
	}
	return v.trim().toLowerCase()
}

/**
 * WCAG contrast ratio of two #rrggbb colours.
 *
 * @param {string} a First colour.
 * @param {string} b Second colour.
 * @return {number} The ratio.
 */
function ratio(a, b) {
	const lum = (hex) => {
		const [r, g, bl] = [1, 3, 5].map((i) => {
			const s = parseInt(hex.slice(i, i + 2), 16) / 255
			return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
		})
		return 0.2126 * r + 0.7152 * g + 0.0722 * bl
	}
	const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
	return (hi + 0.05) / (lo + 0.05)
}

describe('Summer Breeze solid status fills', () => {
	for (const [name, env] of Object.entries(ENVIRONMENTS)) {
		describe(name, () => {
			const all = vars(env)

			it("maps each fill to the set's status colour", () => {
				for (const status of STATUSES) {
					expect(value(all, `--color-element-${status}`), status).toBe(
						value(all, `--summer-color-${status}`),
					)
				}
			})

			it('keeps the check on each fill at 3:1', () => {
				const check = value(all, '--color-primary-element-text')
				for (const status of STATUSES) {
					const fill = value(all, `--color-element-${status}`)
					expect(
						ratio(check, fill),
						`${check} on ${fill}`,
					).toBeGreaterThanOrEqual(NON_TEXT)
				}
			})
		})
	}
})
