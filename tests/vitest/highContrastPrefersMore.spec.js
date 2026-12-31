/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * prefers-contrast:more strengthens the hoog-contrast theme. The
 * high-contrast design system's `@media (prefers-contrast: more)` branch
 * reassigns Nextcloud's border and muted-text variables; resolved against the
 * hoog-contrast set's own values, each reassigned variable must reach at
 * least the contrast on the background it had by default, and the focus ring
 * must be at least as wide.
 *
 * @spec openspec/specs/high-contrast-token-set/spec.md
 * @spec openspec/specs/high-contrast-token-set/spec.md#scenario-prefers-contrastmore-strengthens-the-theme
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const parse = (rel) => postcss.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))

const inMore = (node) =>
	node.parent?.type === 'atrule'
		? /prefers-contrast:\s*more/.test(node.parent.params)
		: node.parent?.parent?.type === 'atrule'
			&& /prefers-contrast:\s*more/.test(node.parent.parent.params)
const inAnyMedia = (node) => {
	for (let parent = node.parent; parent; parent = parent.parent) {
		if (parent.type === 'atrule') {
			return true
		}
	}
	return false
}

/** The set's own :root values. */
function setTokens() {
	const out = {}
	parse('css/tokens/hoog-contrast.css').walkRules(':root', (rule) => {
		rule.walkDecls(/^--/, (decl) => {
			out[decl.prop] = decl.value.trim()
		})
	})
	return out
}

/** The token a Nextcloud variable reads in theme.css, by default and under prefers-contrast:more. */
function readsOf(variable) {
	const out = { base: null, more: null }
	parse('css/systems/high-contrast/theme.css').walkDecls(variable, (decl) => {
		const token = /var\(\s*(--[\w-]+)/.exec(decl.value)?.[1] ?? null
		if (inMore(decl.parent)) {
			out.more = token
		} else if (!inAnyMedia(decl.parent)) {
			out.base = token
		}
	})
	return out
}

/** WCAG relative luminance of a #rrggbb colour. */
function luminance(hex) {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255
		return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
	})
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a, b) => {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
	return (hi + 0.05) / (lo + 0.05)
}

describe('prefers-contrast:more on the hoog-contrast set', () => {
	const tokens = setTokens()
	const background = tokens['--nldesign-color-background']

	it('is the set of the high-contrast design system', () => {
		const set = JSON.parse(
			fs.readFileSync(path.join(ROOT, 'token-sets.json'), 'utf8'),
		).find((entry) => entry.id === 'hoog-contrast')
		expect(set.design_system).toBe('high-contrast')
	})

	for (const variable of [
		'--color-border',
		'--color-border-dark',
		'--color-text-maxcontrast',
	]) {
		it(`keeps ${variable} at least as strong on the background`, () => {
			const reads = readsOf(variable)
			expect(reads.base, variable + ' default').not.toBeNull()
			expect(reads.more, variable + ' under prefers-contrast').not.toBeNull()
			const base = contrast(tokens[reads.base], background)
			const more = contrast(tokens[reads.more], background)
			expect(more).toBeGreaterThanOrEqual(base)
		})
	}

	it('widens the focus ring rather than narrowing it', () => {
		const widths = { base: [], more: [] }
		parse('css/systems/high-contrast/element-overrides.css').walkDecls(
			/^outline(-width)?$/,
			(decl) => {
				const px = /(\d+)px/.exec(decl.value)
				if (px === null || !/focus/.test(decl.parent.selector)) {
					return
				}
				if (inMore(decl.parent)) {
					widths.more.push(Number(px[1]))
				} else if (!inAnyMedia(decl.parent)) {
					widths.base.push(Number(px[1]))
				}
			},
		)
		expect(widths.more.length).toBeGreaterThan(0)
		expect(Math.min(...widths.more)).toBeGreaterThanOrEqual(
			Math.max(...widths.base),
		)
	})
})
