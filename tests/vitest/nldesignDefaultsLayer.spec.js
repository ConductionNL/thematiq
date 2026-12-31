/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The defaults layer of the NL Design System bundle: defaults.css gives a value
 * for the tokens a token set leaves out, a token set's own value wins over it,
 * and the bundle declares its stylesheets in the order the cascade needs.
 *
 * @spec openspec/specs/nextcloud-variable-mapping/spec.md#scenario-token-has-no-organization-specific-override
 * @spec openspec/specs/nextcloud-variable-mapping/spec.md#scenario-token-is-overridden-by-organization
 * @spec openspec/specs/nextcloud-variable-mapping/spec.md#scenario-css-files-load-in-correct-order
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

/**
 * The value a stylesheet gives a custom property in its first declaration.
 *
 * @param {string} css The stylesheet text.
 * @param {string} token The custom property name.
 * @return {string|null} The declared value, or null when it is not declared.
 */
function declared(css, token) {
	const match = css.match(
		new RegExp(`${token.replace(/-/g, '\\-')}\\s*:\\s*([^;]+);`),
	)
	return match ? match[1].trim() : null
}

describe('Requirement: Defaults CSS Layer', () => {
	const defaults = read('css/systems/nldesign/defaults.css')

	it('Scenario: Token has no organization-specific override, the default stays', () => {
		const tokenSetIds = fs
			.readdirSync(path.join(ROOT, 'css/tokens'))
			.filter((file) => file.endsWith('.css'))
		const leavingItOut = tokenSetIds.filter(
			(file) =>
				declared(read(`css/tokens/${file}`), '--nldesign-color-favorite')
				=== null,
		)

		expect(
			leavingItOut.length,
			'some shipped set does not define the favourite colour',
		).toBeGreaterThan(0)
		expect(declared(defaults, '--nldesign-color-favorite')).toBe('#e17000')
	})

	it('Scenario: Token is overridden by organization, the set wins over the default', () => {
		const fromDefaults = declared(defaults, '--nldesign-color-primary')
		const fromSet = declared(
			read('css/tokens/amsterdam.css'),
			'--nldesign-color-primary',
		)

		expect(fromSet).toBe('#004699')
		expect(fromDefaults).not.toBeNull()
		expect(fromDefaults).not.toBe(fromSet)
	})

	it('refuses a token that defaults.css does not declare, so the check can fail', () => {
		expect(declared(defaults, '--nldesign-no-such-token')).toBeNull()
	})
})

describe('Requirement: CSS Load Order', () => {
	it('Scenario: CSS files load in correct order, the bundle declares defaults before the theme and the overrides', () => {
		const systems = JSON.parse(read('design-systems.json'))
		const nldesign = systems.find((system) => system.id === 'nldesign')

		expect(nldesign.stylesheets).toEqual([
			'systems/nldesign/fonts',
			'systems/nldesign/defaults',
			'systems/nldesign/utrecht-bridge',
			'systems/nldesign/theme',
			'systems/nldesign/overrides',
			'systems/nldesign/element-overrides',
		])
		for (const sheet of nldesign.stylesheets) {
			expect(
				fs.existsSync(path.join(ROOT, 'css', `${sheet}.css`)),
				`${sheet}.css exists`,
			).toBe(true)
		}
	})
})
