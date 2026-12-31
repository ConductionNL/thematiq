/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The role layer's public-site logo slots read the set's own logo, so a
 * converted set never shows another organisation's mark.
 *
 * @spec openspec/specs/token-sets/spec.md#requirement-the-role-layers-logo-slots-read-the-sets-own-logo
 */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { effective, readDeclarations } from '../../scripts/generate-brand-set.mjs'
import { partialRoleFill } from '../../scripts/lib/partial-role-fill.mjs'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const tokensDir = join(repoRoot, 'css', 'tokens')

const SLOTS = [
	'--conduction-logo-header-background-image',
	'--conduction-logo-navbar-background-image',
	'--conduction-logo-footer-background-image',
]
const HEADER_VALUE = 'var(--nldesign-logo-url, none)'
const FOOTER_VALUE =
	'var(--nldesign-logo-inverse-url, var(--nldesign-logo-url, none))'

/** The set's declarations, last one wins, comments stripped first (an apostrophe in a comment would swallow the next declarations). */
function declarationsOf(id) {
	const css = readFileSync(join(tokensDir, `${id}.css`), 'utf8').replace(
		/\/\*[\s\S]*?\*\//g,
		'',
	)
	return effective(readDeclarations(css))
}

/**
 * Resolves a value the way a page does: a `var(--name, fallback)` reads the
 * set's own declaration of `--name`, else its fallback; a missing name with no
 * fallback is invalid and treated as `none`.
 */
function resolve(value, declared) {
	const trimmed = value.trim()
	const match = /^var\((--[\w-]+)\s*(?:,\s*([\s\S]+))?\)$/.exec(trimmed)
	if (match === null) {
		return trimmed
	}
	if (declared.has(match[1]) === true) {
		return resolve(declared.get(match[1]), declared)
	}
	return match[2] === undefined ? 'none' : resolve(match[2], declared)
}

function slotsOf(id) {
	const declared = declarationsOf(id)
	return Object.fromEntries(
		SLOTS.map((slot) => [
			slot,
			declared.has(slot) ? resolve(declared.get(slot), declared) : undefined,
		]),
	)
}

const shippedSets = readdirSync(tokensDir)
	.filter((name) => name.endsWith('.css'))
	.map((name) => name.slice(0, -4))

describe("the role layer's logo slots", () => {
	it("reference the set's logo instead of carrying one", () => {
		const roleLayer = declarationsOf('vng')
		expect(roleLayer.get('--conduction-logo-header-background-image')).toBe(
			HEADER_VALUE,
		)
		expect(roleLayer.get('--conduction-logo-navbar-background-image')).toBe(
			HEADER_VALUE,
		)
		expect(roleLayer.get('--conduction-logo-footer-background-image')).toBe(
			FOOTER_VALUE,
		)
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-the-vng-set-keeps-its-own-mark
	it('give the VNG set its own mark, and a page-named light mark on the footer', () => {
		const slots = slotsOf('vng')
		expect(slots['--conduction-logo-header-background-image']).toBe(
			"url('../../img/logos/vng.svg')",
		)
		expect(slots['--conduction-logo-navbar-background-image']).toBe(
			"url('../../img/logos/vng.svg')",
		)
		expect(slots['--conduction-logo-footer-background-image']).toBe(
			"url('../../img/logos/vng.svg')",
		)
		// The role layer names no inverse itself (the fill never copies an --nldesign-* name);
		// a portal that names one gets it on the footer.
		const declared = declarationsOf('vng')
		expect(declared.has('--nldesign-logo-inverse-url')).toBe(false)
		declared.set('--nldesign-logo-inverse-url', "url('/light.svg')")
		expect(
			resolve(
				declared.get('--conduction-logo-footer-background-image'),
				declared,
			),
		).toBe("url('/light.svg')")
	})

	it('are filled into a converted set as references, never as an image', () => {
		const fill = new Map(partialRoleFill(new Map(), {}))
		expect(fill.get('--conduction-logo-header-background-image')).toBe(
			HEADER_VALUE,
		)
		expect(fill.get('--conduction-logo-navbar-background-image')).toBe(
			HEADER_VALUE,
		)
		expect(fill.get('--conduction-logo-footer-background-image')).toBe(
			FOOTER_VALUE,
		)
		for (const [name, value] of fill) {
			if (name.includes('-logo-') === true) {
				expect(value, name).not.toContain('data:')
			}
		}
	})
})

describe("a shipped set's public-site logo", () => {
	// @spec openspec/specs/token-sets/spec.md#scenario-a-converted-sets-public-site-shows-its-own-logo
	it("is the set's own file when it names one (amsterdam)", () => {
		const slots = slotsOf('amsterdam')
		expect(slots['--conduction-logo-header-background-image']).toBe(
			"url('../../img/logos/amsterdam.svg')",
		)
		expect(slots['--conduction-logo-navbar-background-image']).toBe(
			"url('../../img/logos/amsterdam.svg')",
		)
		// No light mark named: the footer falls back to the set's logo.
		expect(slots['--conduction-logo-footer-background-image']).toBe(
			"url('../../img/logos/amsterdam.svg')",
		)
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-a-converted-set-without-a-logo-shows-none
	it('is none when the set names no logo (kvk)', () => {
		for (const id of ['kvk']) {
			const slots = slotsOf(id)
			for (const slot of SLOTS) {
				expect(slots[slot], `${id} ${slot}`).toBe('none')
			}
		}
	})

	it('is never an inline image another set also carries', () => {
		const owners = new Map()
		for (const id of shippedSets) {
			const declared = declarationsOf(id)
			for (const slot of SLOTS) {
				const value = declared.get(slot)
				if (value === undefined || value.includes('data:') === false) {
					continue
				}
				const payload = value.replace(/\s+/g, '')
				const list = owners.get(payload) ?? []
				list.push(id)
				owners.set(payload, list)
			}
		}
		for (const [payload, ids] of owners) {
			expect(
				new Set(ids).size,
				`inline logo shared by ${ids.join(', ')}: ${payload.slice(0, 60)}`,
			).toBe(1)
		}
	})
})
