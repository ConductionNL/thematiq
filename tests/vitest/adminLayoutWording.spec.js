/**
 * The Layout tab and its panel speak one language: "colour", "login page",
 * and a slogan option worded like its neighbours, with a description.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/hide-slogan/spec.md#requirement-admin-settings-panel-integration
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const template = readFileSync(
	resolve(__dirname, '../../templates/settings/admin.php'),
	'utf8',
)

/**
 * The text between two markers of the template.
 *
 * @param {string} from Where the part starts.
 * @param {string} to Where it ends, after `from`.
 * @return {string} The part.
 */
function part(from, to) {
	const start = template.indexOf(from)
	expect(start).toBeGreaterThan(-1)
	return template.slice(start, template.indexOf(to, start))
}

/**
 * The English strings the part translates.
 *
 * @param {string} markup The part.
 * @return {Array<string>} The strings.
 */
function strings(markup) {
	return [...markup.matchAll(/\$l->t\('((?:[^'\\]|\\.)*)'\)/g)].map(
		(match) => match[1],
	)
}

describe('Layout tab wording', () => {
	const layout =
		part('data-thematiq-tab="layout"', 'data-thematiq-tab="typography"')
		+ part('data-thematiq-panel="layout"', '<!-- Dark variant (TqDark)')

	it('spells colour one way', () => {
		const texts = strings(layout)
		expect(texts.length).toBeGreaterThan(20)
		expect(texts.filter((text) => /\bcolors?\b/i.test(text))).toEqual([])
	})

	it('calls the login page one name', () => {
		expect(strings(layout).filter((text) => /sign-in/i.test(text))).toEqual([])
		expect(strings(layout)).toContain('Brand stripe and login page')
	})

	it('gives the slogan option a plain label and a description', () => {
		const option = part('id="nldesign-hide-slogan"', '</div>')
		expect(option).toContain('aria-describedby="nldesign-hide-slogan-help"')
		expect(strings(option)).toEqual([
			'Hide the Nextcloud slogan on the login page',
			'The slogan line at the foot of the login page. Off: the login page shows it.',
		])
		expect(option).toContain('id="nldesign-hide-slogan-help"')
	})
})
