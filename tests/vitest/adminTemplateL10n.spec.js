/**
 * The settings template writes no prose of its own: every user-visible string
 * goes through `$l->t()`, and the hint under the tab strip has a Dutch value.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path) => readFileSync(resolve(__dirname, '../..', path), 'utf8')

/** Text left in the template once PHP, script, style and comments are cut out. */
const bareLines = (source) =>
	source
		.replace(/<\?php[\s\S]*?\?>/g, '')
		.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '')
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/<[^>]*>/g, '\n')
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => /[A-Za-z]{2,}/.test(line))

/** Commands, hosts, config lines and product names: nothing a translator reads. */
const LITERAL =
	/^(occ |[\w.-]+@[\w.-]+$|[\w.-]+\.(com|nl)$|--|\.|\/|@import|'thematiq\.|background:)/
const WORDS = new Set([
	'PJ',
	'WOFF2',
	'Dossiq',
	'development',
	'test',
	'acceptance',
	'production',
])

describe('the settings template and l10n', () => {
	it('leaves no prose outside $l->t()', () => {
		const prose = bareLines(read('templates/settings/admin.php')).filter(
			(line) => !LITERAL.test(line) && !WORDS.has(line),
		)
		expect(prose).toEqual([])
	})

	// @spec openspec/specs/admin-settings/spec.md#scenario-all-static-text-uses-l10n
	it('carries no prose in a title, label or placeholder attribute outside PHP', () => {
		const source = read('templates/settings/admin.php').replace(
			/<\?php[\s\S]*?\?>/g,
			'',
		)
		const attrs = [
			...source.matchAll(/\b(?:title|aria-label|alt|label)="([^"<]+)"/g),
		].map((m) => m[1])
		expect(attrs).toEqual([])
	})

	it('writes the hint line through $l->t() and ships it in Dutch', () => {
		const hint =
			"Nextcloud sets the name, the colour and the logo. On top of that, thematiq lays your organisation's house style over the whole workplace: tokens, layout, website and the dark variant."
		expect(read('templates/settings/admin.php')).toContain(
			"p($l->t('" + hint.replace(/'/g, "\\'") + "'))",
		)
		const nl = JSON.parse(read('l10n/nl.json')).translations
		expect(nl[hint]).toBeTruthy()
		expect(nl[hint]).not.toBe(hint)
	})
})
