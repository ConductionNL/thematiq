/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Mail sheet's own marks (MlInbox): the unread dot before the avatar and
 * the empty reading pane, an envelope over Mail's own translated heading.
 *
 * @spec openspec/specs/workplace-app-sheets/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const root = postcss.parse(
	fs.readFileSync(path.join(ROOT, 'css/workplace-apps/mail.css'), 'utf8'),
)

/**
 * The declarations of every top-level rule whose folded selector ends with the tail.
 *
 * @param {string} tail The end of the selector.
 * @return {Record<string, string>} The declarations, later rules winning.
 */
function declsFor(tail) {
	const out = {}
	root.walkRules((rule) => {
		const selector = rule.selector.replace(/\s+/g, ' ').trim()
		if (!selector.endsWith(tail)) {
			return
		}
		rule.walkDecls((d) => {
			out[d.prop] = d.value + (d.important ? ' !important' : '')
		})
	})
	return out
}

/** The pixels of a length like '7px'. */
const px = (value) => Number.parseFloat(String(value).replace('px', ''))

describe('Mail sheet', () => {
	// @spec openspec/specs/workplace-app-sheets/spec.md#scenario-an-unread-row
	it('draws an unread conversation as an 8px primary dot standing before the avatar', () => {
		const dot = declsFor(
			'.envelope-list .list-item-content__inner__details__extra__indicator',
		)
		expect(dot.width).toBe('8px')
		expect(dot.height).toBe('8px')
		expect(dot['border-radius']).toBe('50%')
		expect(dot['background-color']).toBe('var(--color-primary-element)')
		expect(dot.position).toBe('absolute')
		// The row keeps 22px at its start for the dot; the avatar starts there.
		const row = declsFor('.app-mail .envelope-list .list-item')
		expect(row.position).toBe('relative')
		const start = px(row.padding.split(' ')[3])
		expect(px(dot['inset-inline-start']) + px(dot.width)).toBeLessThan(start)
		// Nextcloud's own circle beside the date goes.
		expect(
			declsFor(
				'.envelope-list .list-item-content__inner__details__extra__indicator svg',
			).display,
		).toBe('none')
	})

	// @spec openspec/specs/workplace-app-sheets/spec.md#scenario-the-empty-reading-pane
	it('shows the envelope and the translated "Select a conversation" in the empty reading pane', () => {
		const icon = declsFor('.app-mail .no-message-selected__heading::after')
		// The envelope path of the Material "email-outline" icon.
		expect(icon.mask).toContain('M22 6C22 4.9 21.1 4 20 4H4')
		// Under the guard js/workplace-apps.js sets, Mail's own heading text goes
		// and the pane writes the translated words after the envelope.
		const guard = ":root[style*='--thematiq-mail-empty-title']"
		const guarded = (tail) => {
			const out = {}
			root.walkRules((rule) => {
				const s = rule.selector.replace(/\s+/g, ' ').trim()
				if (s.startsWith(guard) && s.endsWith(tail)) {
					rule.walkDecls((d) => {
						out[d.prop] = d.value + (d.important ? ' !important' : '')
					})
				}
			})
			return out
		}
		expect(guarded('.app-mail .no-message-selected__heading')['font-size']).toBe(
			'0 !important',
		)
		expect(
			guarded('.app-content-details:has(.no-message-selected__heading)::after')
				.content,
		).toBe('var(--thematiq-mail-empty-title)')
		const nl = JSON.parse(
			fs.readFileSync(path.join(ROOT, 'l10n/nl.json'), 'utf8'),
		).translations
		expect(nl['Select a conversation']).toBe('Selecteer een gesprek')
	})
})
