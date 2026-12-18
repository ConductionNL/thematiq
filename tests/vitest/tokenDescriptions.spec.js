/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The token editor shows a settable row's `description` from variable-status.json, not its
 * developer `note` (#2556). Each description is plain text for an administrator and has a
 * translation key, translated into Dutch.
 *
 * @spec openspec/specs/token-editor-ui/spec.md#requirement-each-row-shows-nextclouds-own-value-and-the-tokens-note
 */

import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(__dirname, '..', '..')
const json = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'))

const status = json('scripts/mapping/variable-status.json').variables
const internal = json('scripts/mapping/internal-tokens.json').tokens
const en = json('l10n/en.json').translations
const nl = json('l10n/nl.json').translations

// The rows TokenRegistry::getSettableTokens() puts in the editor.
const editorRows = Object.entries(status).filter(
	([, entry]) =>
		entry.status === 'settable'
		&& typeof entry.token === 'string'
		&& internal[entry.token] === undefined,
)

describe('token descriptions in the editor', () => {
	it('has editor rows to check', () => {
		expect(editorRows.length).toBeGreaterThan(40)
	})

	it.each(editorRows)('%s has a description for administrators', (name, entry) => {
		expect(typeof entry.description).toBe('string')
		expect(entry.description).not.toBe(entry.note)
		// No Markdown, and none of the developer shorthand the notes use.
		expect(entry.description).not.toMatch(/[`*_#]/)
		expect(entry.description).not.toMatch(
			/\bNC\b|NC-specific|intentionally not overridden|theme dependent|layout dependent/,
		)
		// Nextcloud's PHP t() runs the text through vsprintf.
		expect(entry.description).not.toContain('%')
	})

	it.each(editorRows)('%s has its description translated', (name, entry) => {
		expect(en[entry.description]).toBe(entry.description)
		expect(typeof nl[entry.description]).toBe('string')
		expect(nl[entry.description]).not.toBe(entry.description)
	})

	it('gives no description to a row the editor does not show', () => {
		const shown = new Set(editorRows.map(([name]) => name))
		const stray = Object.keys(status).filter(
			(name) => status[name].description !== undefined && !shown.has(name),
		)
		expect(stray).toEqual([])
	})
})
