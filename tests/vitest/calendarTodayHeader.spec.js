/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Calendar draws today's week header as a pill: its own rule paints the fill
 * `--color-primary-element` and the text `--color-primary-element-text`. The
 * forced link colour rules leave that text alone, so the pair stays the one
 * Calendar chose. Under commonground the link colour on that fill read 1.15:1
 * in dark and 2.09:1 in light (thematiq#3905). The other days' headers stay
 * ordinary links and keep the link colour.
 *
 * @spec openspec/changes/token-set-inheritance/
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { beforeAll, describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const sheets = [
	'css/systems/nldesign/theme.css',
	'css/systems/nldesign/element-overrides.css',
	'css/systems/high-contrast/theme.css',
].map((file) => ({
	file,
	ast: postcss.parse(fs.readFileSync(path.join(root, file), 'utf8')),
}))

/**
 * The forced link colours (`!important`, reading a link or surface token) whose rule matches the element.
 *
 * @param {Element} element The element.
 * @return {Array<{file: string, selector: string}>} The matches.
 */
function forcedLinkColours(element) {
	const out = []
	for (const { file, ast } of sheets) {
		ast.walkDecls('color', (decl) => {
			const rule = decl.parent
			if (
				rule.type !== 'rule'
				|| !decl.important
				|| !/link|on-surface|nldesign-color-text/.test(decl.value)
			) {
				return
			}
			if (rule.parent.type === 'atrule' && rule.parent.name !== 'media') {
				return
			}
			const hit = rule.selectors.find((selector) => {
				try {
					return element.matches(
						selector
							.trim()
							.replace(
								/:(hover|visited|focus-visible|focus|active|link)(?![\w-])/g,
								'',
							),
					)
				} catch {
					return false
				}
			})
			if (hit) {
				out.push({ file, selector: hit.trim().slice(0, 80) })
			}
		})
	}
	return out
}

const cell = (date, today) =>
	`<th role="columnheader" data-date="${date}" class="fc-col-header-cell fc-day${today ? ' fc-day-today' : ''}">`
	+ `<div class="fc-scrollgrid-sync-inner"><a data-navlink="" tabindex="0" class="fc-col-header-cell-cushion" href="#">${date}</a></div></th>`

beforeAll(() => {
	document.body.innerHTML = `
		<div id="app"><div id="content"><div class="app-content">
			<div class="fc fc-timeGridWeek-view"><table class="fc-col-header"><thead><tr>
				${cell('2026-12-27', true)}${cell('2026-12-28', false)}
			</tr></thead></table></div>
		</div></div></div>`
})

describe("Calendar's today header keeps its own text colour", () => {
	it('is never painted by a forced link colour rule', () => {
		const today = document.querySelector(
			'.fc-day-today .fc-col-header-cell-cushion',
		)
		expect(forcedLinkColours(today)).toEqual([])
	})

	it("leaves the other days' headers their link colour", () => {
		const other = document.querySelector(
			'[data-date="2026-12-28"] .fc-col-header-cell-cushion',
		)
		expect(forcedLinkColours(other).length).toBeGreaterThan(0)
	})
})
