/**
 * css/workplace-apps/mail.css styles no shared navigation or sidebar part on
 * its own: the entry, the caption and the sidebar tab come from the shared
 * rules, and Mail only folds its accounts. A rule that names the caption is
 * part of that fold: it is scoped to a Mail page and sets only `order` or
 * `display`.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md#scenario-mails-sheet-holds-no-shared-rule
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const MAIL_SCOPE = ':is(#content, #content-vue).app-mail'

/**
 * Every rule of a sheet that names a class, with its selector parts and the
 * properties it sets.
 *
 * @param {string} css The sheet.
 * @param {string} name The class, without the dot.
 * @return {Array<{parts: string[], props: string[]}>} The rules.
 */
function rulesNaming(css, name) {
	const pattern = new RegExp('\\.' + name + '(?![\\w-])')
	const found = []
	postcss.parse(css).walkRules((rule) => {
		if (!pattern.test(rule.selector)) {
			return
		}
		const props = []
		rule.each((node) => {
			if (node.type === 'decl') {
				props.push(node.prop)
			}
		})
		found.push({
			parts: rule.selectors.map((part) => part.replace(/\s+/g, ' ').trim()),
			props,
		})
	})
	return found
}

/**
 * Whether a sheet keeps to the rule: no entry or tab rule, and every caption
 * rule is a Mail-scoped fold that sets only `order` or `display`.
 *
 * @param {string} css The sheet.
 * @return {string[]} What breaks the rule; empty when it holds.
 */
function sharedRuleBreaches(css) {
	const breaches = []
	for (const name of ['app-navigation-entry', 'app-sidebar-tabs__tab']) {
		for (const rule of rulesNaming(css, name)) {
			breaches.push(name + ': ' + rule.parts.join(', '))
		}
	}
	for (const rule of rulesNaming(css, 'app-navigation-caption')) {
		for (const part of rule.parts) {
			if (!part.startsWith(MAIL_SCOPE)) {
				breaches.push('caption outside a Mail page: ' + part)
			}
		}
		for (const prop of rule.props) {
			if (prop !== 'order' && prop !== 'display') {
				breaches.push('caption sets ' + prop)
			}
		}
	}
	return breaches
}

describe("Mail's sheet holds no shared rule", () => {
	const mail = fs.readFileSync(
		path.join(ROOT, 'css/workplace-apps/mail.css'),
		'utf8',
	)

	it('styles no navigation entry or sidebar tab, and names the caption only in the account fold', () => {
		expect(sharedRuleBreaches(mail)).toEqual([])
		// The fold is there: the caption is named, by order or display only.
		expect(rulesNaming(mail, 'app-navigation-caption').length).toBeGreaterThan(0)
	})

	it('would catch a shared rule written into the sheet', () => {
		expect(
			sharedRuleBreaches(
				mail + '\n#app-navigation-vue .app-navigation-entry { padding: 0; }',
			),
		).toEqual([
			'app-navigation-entry: #app-navigation-vue .app-navigation-entry',
		])
		expect(
			sharedRuleBreaches(
				mail
					+ '\n'
					+ MAIL_SCOPE
					+ ' .app-navigation-caption { color: red; }',
			),
		).toEqual(['caption sets color'])
		expect(
			sharedRuleBreaches(
				mail + '\n.app-navigation-caption { display: none; }',
			),
		).toEqual(['caption outside a Mail page: .app-navigation-caption'])
	})
})
