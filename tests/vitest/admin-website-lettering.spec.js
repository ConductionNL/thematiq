/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin-website-lettering.js: each website size of the set,
 * named with its pixels and drawn at 60 percent; a set without website sizes
 * gets a message in place of the table.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

async function loadScript() {
	vi.resetModules()
	await import('../../js/admin-website-lettering.js?t=' + Math.random())
}

describe('Website: lettering', () => {
	beforeEach(() => {
		document.body.innerHTML =
			'<section id="thematiq-website-lettering"><table class="thematiq-lettering"><tbody></tbody></table></section>'
		document.body.removeAttribute('style')
	})

	it('lists each size with its role, size, weight and a preview in that weight', async () => {
		document.body.style.setProperty(
			'--nldesign-website-heading-1-font-size',
			'44px',
		)
		document.body.style.setProperty(
			'--nldesign-website-lead-font-size',
			'1.25rem',
		)
		await loadScript()
		const rows = [...document.querySelectorAll('.thematiq-lettering__row')]
		expect(
			rows.map((row) =>
				[...row.children].slice(0, 3).map((cell) => cell.textContent),
			),
		).toEqual([
			['Page title', '44 px', '700'],
			['Introduction', '20 px', '400'],
		])
		expect(rows[0].lastChild.style.fontWeight).toBe('700')
		expect(rows[1].lastChild.style.fontWeight).toBe('400')
	})

	it('says the set gives no sizes in place of an empty table', async () => {
		await loadScript()
		expect(document.getElementById('thematiq-website-lettering').hidden).toBe(
			false,
		)
		expect(document.querySelector('.thematiq-lettering').hidden).toBe(true)
		const note = document.querySelector('.thematiq-lettering__empty')
		expect(note.hidden).toBe(false)
		expect(note.textContent).toBe('The set gives the website no sizes.')
	})

	it('speaks of no sizes in the lead when the set gives none', async () => {
		document.body.innerHTML =
			'<section id="thematiq-website-lettering"><span class="thematiq-card__lead">old</span><table class="thematiq-lettering"><tbody></tbody></table></section>'
		document.body.style.fontFamily = 'system-ui, sans-serif'
		await loadScript()
		expect(document.querySelector('.thematiq-card__lead').textContent).toBe(
			'The portaliq website reads its lettering from the token set and sets its text in system-ui.',
		)
	})

	it('draws again when another set is applied', async () => {
		await loadScript()
		document.body.style.setProperty(
			'--nldesign-website-heading-2-font-size',
			'40px',
		)
		document.dispatchEvent(new CustomEvent('thematiq:theme-applied'))
		expect(document.querySelector('.thematiq-lettering__name').textContent).toBe(
			'Heading 2',
		)
		expect(document.querySelector('.thematiq-lettering').hidden).toBe(false)
		expect(document.querySelector('.thematiq-lettering__empty').hidden).toBe(
			true,
		)
	})

	it('names the face and the button weight in the lead, as TqAdminFonts writes it', async () => {
		document.body.innerHTML =
			'<section id="thematiq-website-lettering"><span class="thematiq-card__lead">old</span><table class="thematiq-lettering"><tbody></tbody></table></section>'
		document.body.style.setProperty(
			'--nldesign-website-heading-1-font-size',
			'44px',
		)
		document.body.style.setProperty(
			'--nldesign-website-button-font-weight',
			'600',
		)
		document.body.style.fontFamily = "'Fira Sans', sans-serif"
		await loadScript()
		expect(document.querySelector('.thematiq-card__lead').textContent).toBe(
			'The portaliq website reads these sizes from the token set and sets its text in Fira Sans, its buttons in weight 600.',
		)
	})

	it('leaves the button weight out of the lead when the set gives none', async () => {
		document.body.innerHTML =
			'<section id="thematiq-website-lettering"><span class="thematiq-card__lead">old</span><table class="thematiq-lettering"><tbody></tbody></table></section>'
		document.body.style.setProperty(
			'--nldesign-website-heading-1-font-size',
			'44px',
		)
		document.body.style.fontFamily = '"Rijksoverheid Sans", Arial'
		await loadScript()
		expect(document.querySelector('.thematiq-card__lead').textContent).toBe(
			'The portaliq website reads these sizes from the token set and sets its text in Rijksoverheid Sans.',
		)
	})
})
