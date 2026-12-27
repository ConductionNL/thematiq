/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * css-architecture: "Defaults serve as fallback for incomplete token sets".
 * A token set that leaves `--nldesign-color-error` out is cascaded the way
 * the app loads it (defaults first, the set's tokens after) and the error
 * colour must still be the Rijkshuisstijl default `#d52b1e`.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')

/** The `--nldesign-*` declarations of every `:root` rule of a stylesheet, in order. */
function rootTokens(css) {
	const tokens = {}
	postcss.parse(css).walkRules(/^:root$/, (rule) => {
		rule.walkDecls(/^--nldesign-/, (decl) => {
			tokens[decl.prop] = decl.value.trim()
		})
	})
	return tokens
}

/** What the browser ends with: the defaults, overridden by the set's own tokens. */
function cascaded(setFile) {
	return {
		...rootTokens(read('css/systems/nldesign/defaults.css')),
		...rootTokens(read(setFile)),
	}
}

const sets = fs.readdirSync(path.join(root, 'css/tokens')).filter((file) => file.endsWith('.css'))
const incomplete = sets.filter((file) => !('--nldesign-color-error' in rootTokens(read(`css/tokens/${file}`))))

describe('defaults serve as fallback for incomplete token sets', () => {
	it('has token sets that leave the error colour out, so the check is not empty', () => {
		expect(incomplete.length).toBeGreaterThan(0)
	})

	it('loads the defaults before the token set, which is kept out of the bundle', () => {
		const systems = JSON.parse(read('design-systems.json'))
		const nldesign = systems.find((system) => system.id === 'nldesign')
		expect(nldesign.stylesheets).toContain('systems/nldesign/defaults')
		expect(nldesign.stylesheets.some((sheet) => sheet.startsWith('tokens/'))).toBe(false)
	})

	it.each(incomplete)('%s resolves the error colour to the Rijkshuisstijl default', (file) => {
		expect(cascaded(`css/tokens/${file}`)['--nldesign-color-error']).toBe('#d52b1e')
	})
})
