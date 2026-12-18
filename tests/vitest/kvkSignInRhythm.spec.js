/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KVK sign-in form keeps board kvk/SignIn's vertical rhythm and type.
 *
 * @spec openspec/specs/kvk-token-set/spec.md
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const sheet = read('css/token-overrides/kvk.css').replace(/\/\*[\s\S]*?\*\//g, '')

/** The first rule whose selector contains each part (a part ending in "$" ends the selector). */
const rule = (...parts) => {
	const found = [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([, raw]) => {
		const selector = raw.trim()
		return parts.every((part) =>
			part.endsWith('$')
				? selector.endsWith(part.slice(0, -1))
				: selector.includes(part),
		)
	})
	expect(found, `rule with ${parts.join(' ')}`).toBeDefined()
	return found[2]
}

describe('the KVK sign-in rhythm', () => {
	it('leaves 36px between the intro and the SSO button', () => {
		expect(rule('[data-thematiq-sso]', '> #alternative-logins$')).toMatch(
			/margin-top: 18px !important;/,
		)
	})

	it('draws the field labels 15px 500 on an 18px line', () => {
		const labels = rule('.login-form .input-field__label')
		expect(labels).toMatch(/font-size: 15px !important;/)
		expect(labels).toMatch(/font-weight: 500 !important;/)
		expect(labels).toMatch(/line-height: 18px !important;/)
		expect(rule('.login-form .input-field__main-wrapper')).toMatch(
			/padding-top: 24px !important;/,
		)
	})

	it('draws "Wachtwoord vergeten?" as a bare 18px link', () => {
		expect(sheet).toMatch(/--thematiq-login-lost-link-fixed: 1;/)
		const shared = read('css/workplace-login.css')
		expect(shared).toMatch(
			/@container style\(--thematiq-login-lost-link-fixed: 1\)[\s\S]*?height: 18px !important;[\s\S]*?padding-block: 0 !important;/,
		)
		expect(shared).toMatch(
			/#lost-password\s+\.button-vue__text \{\s*padding: 0 !important;/,
		)
	})

	it('keeps the footer links regular and the muted lines in the set ink', () => {
		expect(rule('footer.guest-box :is(a.thematiq-login-device')).toMatch(
			/font-weight: 400 !important;/,
		)
		expect(
			rule('.thematiq-login-divider, .thematiq-login-divider > span'),
		).toMatch(/var\(--kvk-basis-color-default-color-subtle\)/)
	})
})
