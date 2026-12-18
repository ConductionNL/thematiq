/**
 * Open token set and Download token overview under Active token set are drawn as
 * the actions they are: outlined like the buttons beside them, each with an icon (#2523).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-reference/spec.md
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '../..')
const template = readFileSync(resolve(root, 'templates/settings/admin.php'), 'utf8')
const css = readFileSync(resolve(root, 'css/admin-page.css'), 'utf8')

/** The opening tag of the element with this id. */
function tag(id) {
	const found = template.match(new RegExp('<a id="' + id + '"[^>]*>'))
	return found === null ? '' : found[0]
}

describe('the actions under Active token set', () => {
	it('gives Open token set an open-in-new icon and says it opens a new tab', () => {
		expect(tag('nldesign-token-reference-link')).toContain(
			'data-thematiq-icon="open-in-new"',
		)
		expect(template).toMatch(
			/Open token set'\)\); \?><span class="hidden-visually">/,
		)
		expect(css).toContain("[data-thematiq-icon='open-in-new'] {")
	})

	it('gives Download token overview the download icon', () => {
		expect(tag('nldesign-token-reference-download')).toContain(
			'data-thematiq-icon="download"',
		)
	})

	it('outlines both links like the buttons beside them', () => {
		const rule = css.match(
			/\.nldesign-token-set-actions\s+\.nldesign-token-reference-link \{([^}]*)\}/,
		)
		expect(rule).not.toBeNull()
		expect(rule[1]).toContain(
			'border: 1px solid var(--color-border-maxcontrast)',
		)
		expect(rule[1]).toContain('height: 40px')
	})
})
