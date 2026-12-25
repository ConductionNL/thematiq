/**
 * The La Suite violet override names where its values come from: the
 * published blue base package, the deployed source repository at a fixed
 * commit (vendored), and the date the file was generated.
 *
 * @spec openspec/specs/lasuite-stack/spec.md
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const header = readFileSync(
	resolve(__dirname, '../../css/systems/lasuite/brand-override.css'),
	'utf8',
).split('*/')[0]

describe('lasuite brand override: provenance', () => {
	it('names the base package, the deployed source commit and the generation date', () => {
		expect(header).toMatch(
			/Base package:\s+@openfun\/cunningham-tokens@\d+\.\d+\.\d+/,
		)
		expect(header).toMatch(
			/Deployed source:\s+suitenumerique\/docs @ [0-9a-f]{40}/,
		)
		expect(header).toContain(
			'scripts/sources/lasuite-deployed-cunningham-tokens.css (vendored)',
		)
		expect(header).toMatch(/Generated:\s+\d{4}-\d{2}-\d{2}/)
	})
})
