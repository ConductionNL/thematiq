// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>

/**
 * frankendesk and kvk each styled the date line and the sentence of the
 * greeting band (a launchpad title widget with figures beside it) in their own
 * token-overrides file. That is one shared rule now, behind
 * `--thematiq-title-band-text: 1` in css/component-scopes.css, with the sizes,
 * weight and colours as tokens. A set without the flag gets nothing from it.
 */
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(__dirname, '..', '..')
const overrides = join(root, 'css', 'token-overrides')
const read = (file) => readFileSync(join(overrides, file), 'utf8')
const sets = readdirSync(overrides).filter((file) => file.endsWith('.css'))
const scopes = readFileSync(join(root, 'css', 'component-scopes.css'), 'utf8')

describe('the greeting band text is shared', () => {
	it('only frankendesk and kvk turn the flag on', () => {
		const on = sets.filter((file) =>
			/--thematiq-title-band-text:\s*1;/.test(read(file)),
		)
		expect(on).toEqual(['frankendesk.css', 'kvk.css'])
	})

	it('the shared layer reads each token with a default for an unset one', () => {
		expect(scopes).toMatch(/@container style\(--thematiq-title-band-text: 1\)/)
		expect(scopes).toMatch(/--thematiq-title-band-date-size,\s*14px/)
		expect(scopes).toMatch(/--thematiq-title-band-summary-weight,\s*400/)
	})

	it('neither set keeps its own date or sentence rule', () => {
		for (const file of ['frankendesk.css', 'kvk.css']) {
			expect(read(file)).not.toMatch(/\.lp-title-widget__date\s*\{/)
			expect(read(file)).not.toMatch(/\.lp-title-widget__summary\s*\{/)
		}
	})

	it('kvk gives its own sizes and weight, frankendesk keeps the defaults', () => {
		expect(read('kvk.css')).toMatch(/--thematiq-title-band-date-size:\s*15px;/)
		expect(read('kvk.css')).toMatch(
			/--thematiq-title-band-summary-weight:\s*300;/,
		)
		expect(read('frankendesk.css')).not.toMatch(
			/--thematiq-title-band-date-size:/,
		)
	})
})
