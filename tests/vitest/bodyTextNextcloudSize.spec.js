/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Body text keeps Nextcloud's size: no stylesheet the app ships moves
 * `--default-font-size` off Nextcloud's own value, and none sizes the page's
 * body text itself.
 *
 * Every shipped token set is a file under css/tokens/ and every design system a
 * folder under css/systems/, so reading all of css/ covers "any shipped token
 * set". The only place the variable is written is the scope layer, which hands
 * the captured global back; the capture reads Nextcloud's own value unless a
 * set declares `--nldesign-nc-default-font-size`, which no shipped file does.
 *
 * @spec openspec/specs/token-editor-ui/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')

/** Every stylesheet under css/, as `[relative path, parsed root]`. */
function stylesheets() {
	const out = []
	const walk = (dir) => {
		for (const entry of fs.readdirSync(path.join(ROOT, dir))) {
			const rel = path.join(dir, entry)
			if (fs.statSync(path.join(ROOT, rel)).isDirectory()) {
				walk(rel)
			} else if (rel.endsWith('.css')) {
				out.push([
					rel,
					postcss.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8')),
				])
			}
		}
	}
	walk('css')
	return out
}

const SHEETS = stylesheets()
const flat = (value) => value.replace(/\s+/g, ' ').trim()

/** Whether a selector list names the page itself (html, :root or body) as its subject, not a pseudo-element of it. */
function targetsThePage(selector) {
	return selector.split(',').some((one) => {
		const compounds = one.trim().split(/\s*[\s>+~]\s*/)
		const subject = compounds[compounds.length - 1]
		// A pseudo-element (the login page's ::after caption) is generated
		// content, not the page's text.
		return (
			/^(html|:root|body)([.#:[]|$)/.test(subject) && !subject.includes('::')
		)
	})
}

describe("body text keeps Nextcloud's size", () => {
	it('reads a stylesheet for every shipped token set', () => {
		const sets = JSON.parse(
			fs.readFileSync(path.join(ROOT, 'token-sets.json'), 'utf8'),
		)
		const files = new Set(SHEETS.map(([rel]) => rel))
		const missing = sets
			.map((set) => set.id)
			.filter(
				(id) =>
					id !== 'nextcloud'
					&& !files.has(path.join('css', 'tokens', id + '.css')),
			)
		expect(missing).toEqual([])
	})

	it('writes --default-font-size only to hand the captured global back', () => {
		const writes = []
		for (const [rel, root] of SHEETS) {
			root.walkDecls('--default-font-size', (decl) => {
				writes.push(rel + ': ' + flat(decl.value))
			})
		}
		expect(writes).toEqual([
			'css/theme-scopes.css: var(--thematiq-global-default-font-size)',
		])
	})

	it("captures Nextcloud's own value, which only an --nldesign-nc-default-font-size token could replace", () => {
		const captures = []
		const declared = []
		for (const [rel, root] of SHEETS) {
			root.walkDecls('--thematiq-global-default-font-size', (decl) => {
				captures.push(rel + ': ' + flat(decl.value))
			})
			root.walkDecls('--nldesign-nc-default-font-size', (decl) => {
				declared.push(rel)
			})
		}
		expect(captures).toEqual([
			'css/component-scopes.css: var(--nldesign-nc-default-font-size, var(--default-font-size))',
		])
		expect(declared).toEqual([])
	})

	it('sizes no text on html, :root or body itself', () => {
		const sized = []
		for (const [rel, root] of SHEETS) {
			root.walkDecls(/^font(-size)?$/, (decl) => {
				const rule = decl.parent
				if (rule.type === 'rule' && targetsThePage(rule.selector)) {
					sized.push(
						rel
							+ ': '
							+ flat(rule.selector)
							+ ' { '
							+ decl.prop
							+ ': '
							+ flat(decl.value)
							+ ' }',
					)
				}
			})
		}
		expect(sized).toEqual([])
	})
})
