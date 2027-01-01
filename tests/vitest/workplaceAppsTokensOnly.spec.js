/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The per-app workplace sheets use tokens only: no declaration holds a literal
 * colour (a sheet's own custom properties and var() fallbacks excepted), and
 * every selector starts at a root the spec names.
 *
 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-sheets-use-tokens-only
 */
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const DIR = path.resolve(__dirname, '../../css/workplace-apps')
const CONTENT = ':is(#content, #content-vue)'
const ROOTS = [
	CONTENT,
	'body:not(#body-login) #header',
	'#openregister-mail-sidebar',
	'.event-popover',
	':root',
	'.modal-mask',
	'.file-picker',
	'.calendar-edit-full',
	'.action-item__popper',
]
const COLOUR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/

const normal = (selector) => selector.replace(/\s+/g, ' ').trim()

/**
 * Whether a selector starts at one of the named roots, as a whole token.
 *
 * @param {string} selector A selector.
 * @return {boolean} Whether it starts at an allowed root.
 */
function startsAtRoot(selector) {
	return ROOTS.some(
		(root) =>
			selector.startsWith(root)
			&& !/[A-Za-z0-9_-]/.test(selector.charAt(root.length)),
	)
}

/**
 * The value with every var() call removed, so a fallback colour is not read.
 *
 * @param {string} value A declaration value.
 * @return {string} The value without var() calls.
 */
function withoutVar(value) {
	let previous
	let out = value
	do {
		previous = out
		out = out.replace(/var\([^()]*\)/g, '')
	} while (out !== previous)
	return out
}

/**
 * Every rule and declaration of the sheets, with where it sits.
 *
 * @return {{rules: object[], decls: object[]}} The rules and declarations.
 */
function readSheets() {
	const rules = []
	const decls = []
	for (const file of fs.readdirSync(DIR).filter((f) => f.endsWith('.css'))) {
		const root = postcss.parse(fs.readFileSync(path.join(DIR, file), 'utf8'))
		root.walkRules((rule) => {
			let parent = rule.parent
			while (parent && parent.type !== 'root') {
				if (parent.type === 'atrule' && /keyframes$/.test(parent.name)) {
					return
				}
				parent = parent.parent
			}
			rules.push({ file, line: rule.source.start.line, rule })
		})
		root.walkDecls((decl) => {
			decls.push({ file, line: decl.source.start.line, decl })
		})
	}
	return { rules, decls }
}

describe('The workplace-apps sheets use tokens only', () => {
	const { rules, decls } = readSheets()

	it('reads the sheets', () => {
		expect(rules.length).toBeGreaterThan(100)
		expect(decls.length).toBeGreaterThan(100)
	})

	it('holds no literal colour outside a custom property of its own', () => {
		const found = decls
			.filter(({ decl }) => !decl.prop.startsWith('--'))
			.filter(({ decl }) => COLOUR.test(withoutVar(decl.value)))
			.map(({ file, line, decl }) => `${file}:${line} ${decl.prop}`)
		expect(found).toEqual([])
	})

	it('starts every selector at a root the spec names', () => {
		const found = []
		for (const { file, line, rule } of rules) {
			for (const selector of rule.selectors.map(normal)) {
				if (!startsAtRoot(selector)) {
					found.push(`${file}:${line} ${selector}`)
				}
			}
		}
		expect(found).toEqual([])
	})

	it('starts a selector with :has( at the content root or at :root', () => {
		const found = []
		for (const { file, line, rule } of rules) {
			for (const selector of rule.selectors.map(normal)) {
				if (
					selector.includes(':has(')
					&& !selector.startsWith(CONTENT)
					&& !selector.startsWith(':root')
				) {
					found.push(`${file}:${line} ${selector}`)
				}
			}
		}
		expect(found).toEqual([])
	})

	it('fails on a colour or an unscoped selector when one is added', () => {
		const sheet = postcss.parse(
			'.stray { color: #fff } :root { --tok: #fff } .x { color: var(--a, #fff) }',
		)
		const strays = []
		sheet.walkDecls((decl) => {
			if (!decl.prop.startsWith('--') && COLOUR.test(withoutVar(decl.value))) {
				strays.push(decl.prop)
			}
		})
		expect(strays).toEqual(['color'])
		expect(startsAtRoot('.stray')).toBe(false)
		expect(startsAtRoot('.action-item__popper .action-button')).toBe(true)
	})
})
