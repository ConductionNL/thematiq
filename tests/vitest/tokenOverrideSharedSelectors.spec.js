// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * A token-overrides/<set>.css holds what is truly that set's brand. A rule whose selector
 * targets an app or a shared component (.app-*, #app-*, #content.app-*, .header-menu*,
 * .modal-*, .button-vue*, #notifications, .unified-search*) belongs in the shared layer,
 * driven by tokens, so every set gets the fix.
 *
 * The existing rules are baselined in tests/fixtures/token-override-shared-selectors.json,
 * so this fails only on a NEW one. A selector that must stay in a set goes in
 * css/token-overrides/shared-selector-allowlist.json with a reason.
 * TOKEN_OVERRIDE_BASELINE_WRITE=1 rewrites the baseline (to shrink it after a move).
 */
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const dir = join(root, 'css', 'token-overrides')
const baselinePath = join(
	root,
	'tests',
	'fixtures',
	'token-override-shared-selectors.json',
)
const allowlistPath = join(dir, 'shared-selector-allowlist.json')

const SHARED =
	/(\.app-|#app-|\.header-menu|\.modal-|\.button-vue|#notifications|\.unified-search)/

/** Every selector of every style rule in a stylesheet, normalised, de-duplicated and sorted. */
export function sharedSelectors(css) {
	const found = new Set()
	postcss.parse(css).walkRules((rule) => {
		if (
			rule.parent
			&& rule.parent.type === 'atrule'
			&& /keyframes$/.test(rule.parent.name)
		) {
			return
		}
		for (const raw of rule.selectors) {
			const selector = raw.replace(/\s+/g, ' ').trim()
			if (SHARED.test(selector)) {
				found.add(selector)
			}
		}
	})
	return [...found].sort()
}

function current() {
	const sets = {}
	for (const file of readdirSync(dir)
		.filter((f) => f.endsWith('.css'))
		.sort()) {
		sets[file.replace(/\.css$/, '')] = sharedSelectors(
			readFileSync(join(dir, file), 'utf8'),
		)
	}
	return sets
}

describe('token-overrides do not add app or shared-component rules', () => {
	const now = current()
	if (process.env.TOKEN_OVERRIDE_BASELINE_WRITE === '1') {
		writeFileSync(baselinePath, JSON.stringify(now, null, '\t') + '\n')
	}
	const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
	const allowed = new Set(
		JSON.parse(readFileSync(allowlistPath, 'utf8')).map(
			(entry) => entry.selector,
		),
	)

	for (const [set, selectors] of Object.entries(now)) {
		it(`${set}.css adds no such selector`, () => {
			const known = new Set(baseline[set] ?? [])
			const added = selectors.filter((s) => !known.has(s) && !allowed.has(s))
			expect(
				added,
				`${set}.css targets an app or shared component. Put the rule in the shared layer `
					+ '(css/component-scopes.css, workplace-layout.css, header-workplace.css, '
					+ 'workplace-apps/*) driven by tokens, or list the selector with a reason in '
					+ 'css/token-overrides/shared-selector-allowlist.json.',
			).toEqual([])
		})
	}

	it('every allowlist entry carries a reason', () => {
		for (const entry of JSON.parse(readFileSync(allowlistPath, 'utf8'))) {
			expect(
				typeof entry.reason === 'string' && entry.reason.length > 10,
			).toBe(true)
		}
	})

	it('flags an added app rule and passes a token-only change', () => {
		expect(sharedSelectors('.app-files .x { color: red }')).toEqual([
			'.app-files .x',
		])
		expect(
			sharedSelectors('#content.app-files .files-list, .foo { a: b }'),
		).toEqual(['#content.app-files .files-list'])
		expect(sharedSelectors(':root { --thematiq-menu-radius: 8px }')).toEqual([])
		expect(
			sharedSelectors(
				'@media (max-width: 600px) { #notifications .x { a: b } }',
			),
		).toEqual(['#notifications .x'])
	})
})
