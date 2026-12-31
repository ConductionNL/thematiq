/**
 * The rijkshuisstijl AppMenu rules draw the board with tokens only: no
 * rule that styles the apps menu writes a colour literal.
 *
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-menu-rules
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const sheet = readFileSync(
	resolve(__dirname, '../../css/token-overrides/rijkshuisstijl.css'),
	'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '')

const LITERAL =
	/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|lab|lch)\(|:\s*(?:white|black|red|blue|green|grey|gray)\s*(?:!important)?\s*;/i

describe('rijkshuisstijl: the menu rules', () => {
	it('writes no colour literal in any apps menu rule', () => {
		const rules = [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(
			([, selector]) => selector.includes('app-menu'),
		)
		expect(rules.length).toBeGreaterThan(5)
		const offenders = rules
			.filter(([, , body]) => LITERAL.test(body))
			.map(([, selector]) => selector.trim())
		expect(offenders).toEqual([])
	})
})
