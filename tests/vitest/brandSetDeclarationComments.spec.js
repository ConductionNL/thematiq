/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The declaration scanner the brand-set generator and the partial role fill
 * read the role layer with ignores comments: prose with an apostrophe or a
 * token named in backticks must not swallow the declarations after it.
 *
 * @spec openspec/specs/token-sets/spec.md#requirement-the-declaration-scanner-ignores-comments
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
	effective,
	readDeclarations,
	withoutComments,
} from '../../scripts/generate-brand-set.mjs'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const roleLayer = readFileSync(join(repoRoot, 'css', 'tokens', 'vng.css'), 'utf8')

describe('withoutComments', () => {
	it('blanks a comment, apostrophes and all, and keeps the declarations around it', () => {
		const css =
			":root {\n\t--a: 1;\n\t/* VNG's own `--b: 2` isn't a declaration */\n\t--c: 3;\n}"
		expect(withoutComments(css)).toBe(':root {\n\t--a: 1;\n\t \n\t--c: 3;\n}')
	})

	it('leaves a comment opener inside a quoted value alone', () => {
		const css =
			"--img: url('data:image/svg+xml;utf8,<svg>/* not a comment */</svg>');"
		expect(withoutComments(css)).toBe(css)
	})

	it('runs an unterminated comment to the end of the sheet', () => {
		expect(withoutComments('--a: 1; /* open')).toBe('--a: 1;  ')
	})
})

describe('readDeclarations', () => {
	// @spec openspec/specs/token-sets/spec.md#scenario-a-comment-with-an-apostrophe-and-a-token-name-swallows-nothing
	it('does not read a token named inside a comment as a declaration', () => {
		const css =
			"/* set further down as `--utrecht-document-background-color: var(--white)`. Nextcloud's LOGIN */\n--nldesign-color-background: #ffffff;\n--nldesign-logo-url: url('../../img/logos/x.svg');"
		expect(readDeclarations(css)).toEqual([
			{ name: '--nldesign-color-background', value: '#ffffff' },
			{ name: '--nldesign-logo-url', value: "url('../../img/logos/x.svg')" },
		])
	})

	it("reads the five --nldesign-* declarations after the role layer's document-surface comment", () => {
		const declared = effective(readDeclarations(roleLayer))
		for (const name of [
			'--nldesign-color-background',
			'--nldesign-color-primary-hover',
			'--nldesign-color-primary-light',
			'--nldesign-color-primary-light-hover',
			'--nldesign-logo-url',
		]) {
			expect(declared.has(name), name).toBe(true)
		}
		expect(declared.get('--nldesign-logo-url')).toBe(
			"url('../../img/logos/vng.svg')",
		)
	})

	it('reads the same declarations from the role layer whether or not the comments were stripped first', () => {
		const stripped = effective(
			readDeclarations(roleLayer.replace(/\/\*[\s\S]*?\*\//g, '')),
		)
		expect(effective(readDeclarations(roleLayer))).toEqual(stripped)
	})
})
