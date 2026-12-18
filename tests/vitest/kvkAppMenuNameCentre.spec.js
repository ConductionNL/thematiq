/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KVK app menu tile centres its name over the purpose line (board kvk/AppMenu),
 * also against app-menu.css, which loads after kvk.css.
 *
 * @spec openspec/specs/kvk-token-set/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const kvk = strip(
	fs.readFileSync(path.join(ROOT, 'css/token-overrides/kvk.css'), 'utf8'),
)
const shared = strip(fs.readFileSync(path.join(ROOT, 'css/app-menu.css'), 'utf8'))

const rules = (sheet) =>
	[...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, raw, body]) => ({
		selectors: raw
			.trim()
			.split(/,\s*(?![^()]*\))/)
			.map((s) => s.replace(/\s+/g, ' ').trim()),
		body,
	}))

const beats = (a, b) => {
	for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]
	return false
}

/**
 * Specificity [ids, classes, types] of a selector. :is/:has/:not count as their most
 * specific argument, :where as nothing (no nesting inside them in these sheets).
 */
const specificity = (selector) => {
	const total = [0, 0, 0]
	const add = (s) => s.forEach((v, i) => (total[i] += v))
	const rest = selector.replace(
		/:(is|has|not|where)\(([^()]*)\)/g,
		(all, fn, args) => {
			if (fn !== 'where') {
				const best = args
					.split(',')
					.map(specificity)
					.sort((a, b) => (beats(a, b) ? -1 : 1))[0]
				add(best)
			}
			return ' '
		},
	)
	add([
		(rest.match(/#[\w-]+/g) || []).length,
		(rest.match(/\.[\w-]+/g) || []).length
			+ (rest.match(/\[[^\]]+\]/g) || []).length
			+ (rest.match(/:[\w-]+/g) || []).length,
		(rest.replace(/\[[^\]]*\]|[.#:][\w-]+/g, ' ').match(/\b[a-z]+\b/g) || [])
			.length,
	])
	return total
}
describe('the KVK app menu tile name', () => {
	it('is centred by a rule more specific than the shared name-at-the-end rule', () => {
		const sharedEnd = rules(shared).find(
			(r) =>
				/align-self: end;/.test(r.body)
				&& r.selectors.some((s) => s.includes('.app-item__label')),
		)
		expect(sharedEnd).toBeDefined()
		const centred = rules(kvk).filter(
			(r) =>
				/align-self: center;/.test(r.body)
				&& r.selectors.some((s) => s.includes('.app-item__label')),
		)
		const best = centred.flatMap((r) => r.selectors).map(specificity)
		const theirs = specificity(sharedEnd.selectors[0])
		expect(best.some((mine) => beats(mine, theirs))).toBe(true)
	})
})
