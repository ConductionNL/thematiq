/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The light workplace layout sheet draws with Nextcloud's own colour variables,
 * and only the sets that carry the newer layout defaults ask for another bar.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const css = fs.readFileSync(path.join(ROOT, 'css/workplace-layout.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const sets = JSON.parse(fs.readFileSync(path.join(ROOT, 'token-sets.json'), 'utf8'))

const SETS_WITH_LAYOUT_DEFAULTS = ['frankendesk', 'zuiddrecht', 'conduction-new', 'baarn', 'zeeland', 'kvk', 'zuidwaard', 'rijkshuisstijl', 'commonground', 'officeeu', 'proxyservices']

describe('Requirement: The light workplace layout', () => {
	it('Scenario: The light layout uses the scheme\'s own colours, the bar reads the main background and main text and no declaration holds a colour literal', () => {
		const literals = [...css.matchAll(/:[^;{}]*?(#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\()[^;{}]*;/g)].map((match) => match[0])

		expect(literals).toEqual([])
		expect(css).toContain('--nldesign-color-header-background: var(--color-main-background);')
		expect(css).toContain('--nldesign-color-header-text: var(--color-main-text);')
	})
})

describe('Requirement: The header style follows the set', () => {
	it('Scenario: Every other shipped set keeps Nextcloud\'s bar, only the sets with the newer layout defaults name a header style', () => {
		const named = sets.filter((set) => set.layout && set.layout.header_style)

		expect(named.length).toBeGreaterThan(0)
		for (const set of named) {
			expect(SETS_WITH_LAYOUT_DEFAULTS, set.id).toContain(set.id)
			expect(['workplace', 'hairline'], set.id).toContain(set.layout.header_style)
		}
		for (const set of sets.filter((candidate) => !SETS_WITH_LAYOUT_DEFAULTS.includes(candidate.id))) {
			expect(set.layout?.header_style, set.id).toBeUndefined()
		}
	})
})

describe('Requirement: Every app\'s standard structures', () => {
	const raw = fs.readFileSync(path.join(ROOT, 'css/workplace-layout.css'), 'utf8')
	const start = raw.indexOf("EVERY APP'S STANDARD STRUCTURES")
	const end = raw.indexOf('The navigation rail (REQ-TQSS-004)')
	const section = postcss.parse(raw.slice(raw.lastIndexOf('/*', start), raw.lastIndexOf('/*', end)))

	// @spec openspec/specs/workplace-layout/spec.md#scenario-the-shared-rules-name-no-app
	it('Scenario: The shared rules name no app, every selector starts at the content element', () => {
		expect(start).toBeGreaterThan(0)
		expect(end).toBeGreaterThan(start)
		const selectors = []
		section.walkRules((rule) => {
			if (rule.parent.type === 'root') {
				selectors.push(rule.selector)
			}
		})
		expect(selectors.length).toBeGreaterThan(0)
		// The one flag js/workplace-apps.js reads is declared on :root, outside the rules.
		for (const selector of selectors.filter((candidate) => candidate !== ':root')) {
			for (const part of selector.split(/,\s*(?![^()]*\))/)) {
				expect(part.trim(), part).toMatch(/^:where\(body:not\(#body-login\)\)\s+:is\(#content, #content-vue\)/)
			}
		}
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-the-shared-rules-name-no-app
	it('Scenario: The shared rules name no app, no selector holds an .app-<id> class of one app', () => {
		const offenders = []
		section.walkRules((rule) => {
			if (/\.app-(mail|calendar|deck|contacts|notes|tasks|talk|forms|photos|files|dashboard)\b(?!-)/.test(rule.selector)) {
				offenders.push(rule.selector)
			}
		})
		expect(offenders).toEqual([])
	})
})
