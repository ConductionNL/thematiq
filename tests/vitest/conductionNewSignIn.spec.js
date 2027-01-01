/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Conduction 2026 set draws the workplace sign-in as the design-system
 * board conduction/SignIn does (PR #1509): a 7/12 cobalt brand panel with
 * the hex mesh and a 5/12 white form, light whatever the user's theme.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (f) => fs.readFileSync(path.resolve(__dirname, '../../', f), 'utf8')
const root = postcss.parse(read('css/token-overrides/conduction-new.css'))

const declsFor = (test, media = null) => {
	const out = {}
	root.walkRules((rule) => {
		const m = rule.parent.type === 'atrule' ? rule.parent.params : null
		if (m !== media || !test(rule.selector)) {
			return
		}
		rule.walkDecls((d) => {
			out[d.prop] = d.value
		})
	})
	return out
}

describe('conduction-new sign-in', () => {
	it('draws the brand copy in the panel, in nl and en, and the pitch only beside the form', () => {
		expect(
			declsFor((s) => s === ':root body#body-login::after')['content'],
		).toContain('Cases, documents')
		expect(
			declsFor((s) => s === ':root:lang(nl) body#body-login::after')[
				'content'
			],
		).toContain('Zaken, documenten')
		expect(
			declsFor((s) => s === ':root:lang(nl) body#body-login .wrapper::before')[
				'content'
			],
		).toContain('Welkom terug')
		expect(
			declsFor(
				(s) =>
					s.includes('body#body-login::after')
					&& s.includes('.wrapper::before')
					&& !s.includes(':has(.login-box)'),
				'(max-width: 719px)',
			)['display'],
		).toBe('none')
	})

	it('centres the brand copy on the panel in a 360px column, left of the app ring', () => {
		const shared = declsFor(
			(s) => s === ':root body#body-login::after,\n:root body#body-login .wrapper::before',
		)
		expect(shared['max-width']).toBe('360px')
		expect(
			declsFor((s) => s === ':root body#body-login .wrapper::before')['inset-block'],
		).toBe('auto calc(50% - 29px)')
		expect(
			declsFor((s) => s === ':root body#body-login::after')['inset-block'],
		).toBe('calc(50% + 49px) auto')
	})

	it('draws the eyebrow with the orange hex over the headline, and sizes the copy as the board', () => {
		const panel =
			':root body#body-login:not(:has(> #thematiq-login-hexwave)):not(:has(.body-login-container)) .wrapper::after'
		const eyebrow = declsFor((s) => s === panel)
		expect(eyebrow['content']).toBe("'Workplace · Conduction'")
		expect(eyebrow['inset-block']).toBe('calc(50% - 106px) auto')
		expect(eyebrow['font-size']).toBe('12px')
		expect(eyebrow['background']).toContain('login-eyebrow-hex.svg')
		expect(
			declsFor((s) => s === panel.replace(':root body', ':root:lang(nl) body'))['content'],
		).toBe("'Werkplek · Conduction'")
		expect(declsFor((s) => s === panel, '(max-width: 719px)')['display']).toBe('none')
		expect(read('img/login-eyebrow-hex.svg')).toContain('#F36C21')
		expect(
			declsFor((s) => s === ':root body#body-login .wrapper::before')['font-size'],
		).toBe('44px')
		const lead = declsFor((s) => s === ':root body#body-login::after')
		expect(lead['font-size']).toBe('18px')
		expect(lead['color']).toBe('var(--c-cobalt-100)')
	})

	it('draws the trust line at the foot of the panel when the window is tall enough', () => {
		const trust =
			':root body#body-login:not(:has(> #thematiq-login-hexwave)):not(:has(.body-login-container)) .wrapper > .v-align::before'
		const line = declsFor((s) => s === trust)
		expect(line['content']).toContain('Open source, EUPL-1.2')
		expect(line['inset-block']).toBe('auto 48px')
		expect(line['font-size']).toBe('11px')
		expect(line['display']).toBe('none')
		expect(
			declsFor((s) => s === trust.replace(':root body', ':root:lang(nl) body'))['content'],
		).toContain('Gehost in Nederland')
		expect(
			declsFor((s) => s === trust, '(min-width: 720px) and (min-height: 700px)')['display'],
		).toBe('block')
	})

	it('sets the white emblem before the wordmark in the panel, as the board brand block', () => {
		const logo = declsFor(
			(s) =>
				s
				=== ':root body#body-login:has(.login-box):not(:has(> #thematiq-login-hexwave)) #header.header-guest:not(#x) .logo',
		)
		expect(logo['background-image']).toContain('conduction-new-emblem-white.svg')
		expect(logo['background-image']).toContain('conduction-new-dark.svg')
		expect(logo['background-size']).toContain('35px 40px')
		expect(logo['background-size']).toContain('auto 28px')
		expect(logo['background-position']).toContain('left 47px center')
	})

	it('pins the footer line to the foot of the form column under a square cobalt-200 rule', () => {
		const sel =
			':root body#body-login:has(.login-box):not(:has(> #thematiq-login-hexwave)) footer.guest-box'
		const tall = '(min-width: 720px) and (min-height: 700px)'
		const foot = declsFor((s) => s === sel, tall)
		expect(foot['position']).toBe('fixed')
		expect(foot['inset-block-end']).toBe('32px')
		expect(foot['width']).toBe('358px')
		expect(foot['border-block-start']).toBe('1px solid var(--c-cobalt-200)')
		expect(foot['border-radius']).toBe('0')
		expect(declsFor((s) => s === `${sel} p.info`, tall)['color']).toBe(
			'var(--c-cobalt-400)',
		)
	})

	it('keeps the field radius in every state so the focus ring follows it', () => {
		expect(
			declsFor(
				(s) => s === ':root body#body-login .login-form .input-field__input',
			)['--thematiq-login-field-radius'],
		).toBe('6px')
		// The shared field rule reads the token with !important, so it holds.
		expect(read('css/workplace-login.css')).toMatch(
			/border-radius: var\(\s*--thematiq-login-field-radius,\s*var\(--border-radius-element, 8px\)\s*\) !important;/,
		)
	})

	it('stays light', () => {
		expect(declsFor((s) => s === ':root body#body-login')['color-scheme']).toBe(
			'light',
		)
	})

	it('splits 7/12 and 5/12', () => {
		expect(
			declsFor((s) => s === ':root body#body-login')['--thematiq-login-split'],
		).toBe('58.3333%')
		const wrapper = declsFor((s) => s === ':root body#body-login .wrapper')
		expect(wrapper.width).toBe('calc(100% - var(--thematiq-login-split))')
		expect(wrapper['margin-inline']).toBe('var(--thematiq-login-split) 0')
	})

	it('paints the panel cobalt with the mesh and no gradient', () => {
		const d = declsFor((s) => s === ':root body#body-login::before')
		expect(d['background-color']).toBe('var(--c-blue-cobalt)')
		expect(d['background-image']).toMatch(
			/url\('\.\.\/\.\.\/img\/login-mesh\.svg'\)$/,
		)
		expect(JSON.stringify(d)).not.toMatch(/gradient|rgba/)
	})

	it('ships the mesh with cobalt-600 outlines and the white wordmark', () => {
		expect(read('img/login-mesh.svg')).toContain('#1b3a75')
		expect(read('img/logos/conduction-new-dark.svg')).toContain('#FFFFFF')
		expect(
			declsFor((s) => s === ':root body#body-login')['--nldesign-logo-url'],
		).toContain('conduction-new-dark.svg')
	})

	it('draws 48px fields and button with radius 6', () => {
		expect(
			declsFor((s) => s.endsWith('.input-field__input'))['min-height'],
		).toBe('48px')
		const b = declsFor((s) => s.endsWith("button[type='submit']"))
		expect(b['min-height']).toBe('48px')
		expect(b['border-radius']).toBe('6px')
	})

	it('draws the Inloggen button with 20px sides and 16px words at 500, and a 40px password toggle', () => {
		const b = declsFor((s) => s.endsWith("button[type='submit']"))
		expect(b['padding-inline']).toBe('20px')
		expect(b['font-size']).toBe('16px')
		expect(b['font-weight']).toBe('500')
		// The words come from the shared rule in css/workplace-login.css,
		// whose defaults are 16px at 500; the set only raises the flag.
		expect(read('css/token-overrides/conduction-new.css')).toMatch(
			/--thematiq-login-submit-text-sized: 1;/,
		)
		const toggle = declsFor((s) =>
			s.endsWith('.login-form .input-field__trailing-button'),
		)
		expect(toggle.height).toBe('40px')
		expect(toggle.width).toBe('40px')
	})

	it('shows the arrow after the Inloggen words, 20px', () => {
		const icon = declsFor((s) =>
			s.endsWith("button[type='submit'] .button-vue__icon"),
		)
		expect(icon.display).toBe('inline-flex')
		expect(icon.order).toBe('1')
		const svg = declsFor((s) =>
			s.endsWith("button[type='submit'] .button-vue__icon svg"),
		)
		expect(svg.width).toBe('20px')
	})

	it('draws the key before the device login words, 20px', () => {
		const key = declsFor((s) => s.endsWith('.button-vue__wrapper::before'))
		expect(key.width).toBe('20px')
		expect(key['mask-image']).toContain('M12.65,10')
	})

	it('draws the error banner with a straight 3px red-700 rail', () => {
		const d = declsFor((s) => s.endsWith('.login-form .warning'))
		expect(d['border-inline-start']).toBe('3px solid var(--c-red-700)')
		expect(d['background']).toBe('var(--c-red-50)')
		// The rounded corners follow the logical end side, so the rail stays square in right-to-left.
		expect(d['border-radius']).toBe('0')
		expect(d['border-start-end-radius']).toBe('6px')
		expect(d['border-end-end-radius']).toBe('6px')
	})

	it('draws the failed sign-in banner with its rail on the squared inline-start side', () => {
		const banner = declsFor((s) => s.endsWith('.login-form .thematiq-login-error'))
		expect(banner['border-inline-start']).toBe('3px solid var(--c-red-700)')
		expect(banner['border-radius']).toBe('0')
		expect(banner['border-start-end-radius']).toBe('6px')
		expect(banner['border-end-end-radius']).toBe('6px')
	})

	it('draws the invalid field with a 2px red-700 edge', () => {
		const d = declsFor((s) =>
			s.endsWith(".login-form .input-field__input[aria-invalid='true']"),
		)
		expect(d['border']).toBe('2px solid var(--c-red-700)')
	})

	it('draws the board app ring in the panel only where it fits', () => {
		const d = declsFor((s) => s === ':root body#body-login::before')
		expect(d['background-image']).toBe(
			"url('../../img/login-app-ring.svg'), url('../../img/login-mesh.svg')",
		)
		expect(d['background-position']).toBe('left 440px center, right center')
		expect(d['background-size']).toBe('312px 300px, auto 100%')
		const narrow = declsFor(
			(s) => s === ':root body#body-login::before',
			'(max-width: 1299px), (max-height: 759px)',
		)
		expect(narrow['background-image']).toBe("url('../../img/login-mesh.svg')")

		// The ring is the board's geometry: the white emblem hex and six app hexes.
		const svg = read('img/login-app-ring.svg')
		expect(svg).toContain('viewBox="0 0 312 300"')
		expect(svg.match(/<polygon points=[^>]*fill="#1b3a75"/g)).toHaveLength(6)
		for (const app of [
			'Dossiq',
			'Filinq',
			'Pipelinq',
			'Open Register',
			'Integriq',
			'Open Catalogi',
		]) {
			expect(svg).toContain(`>${app}</text>`)
		}
	})

	it('draws the phone panel of the board: eyebrow and headline in a 176px band, the form under it', () => {
		const signIn =
			':root body#body-login:has(.login-box):not(:has(> #thematiq-login-hexwave))'
		const phone = '(max-width: 719px)'
		expect(declsFor((s) => s === `${signIn}::before`, phone)['height']).toBe(
			'176px',
		)
		const wrapper = declsFor((s) => s === `${signIn} .wrapper`, phone)
		expect(wrapper['align-items']).toBe('flex-start')
		expect(wrapper['padding-block-start']).toBe('176px')
		expect(
			declsFor((s) => s === `${signIn}::after`, phone)['content'],
		).toContain('Workplace · Conduction')
		expect(
			declsFor(
				(s) =>
					s
					=== `:root:lang(nl) body#body-login:has(.login-box):not(:has(> #thematiq-login-hexwave))::after`,
				phone,
			)['content'],
		).toContain('Werkplek · Conduction')
		const shown = declsFor((s) => s.startsWith(`${signIn}::after,`), phone)
		expect(shown['display']).toBe('block')
		expect(shown['position']).toBe('absolute')
		expect(
			declsFor((s) => s === `${signIn} .wrapper::before`, phone)['font-size'],
		).toBe('26px')
	})

	it('goes to one column under 720px', () => {
		const d = declsFor(
			(s) => s === ':root body#body-login .wrapper',
			'(max-width: 719px)',
		)
		expect(d.width).toBe('100%')
		expect(d['margin-inline']).toBe('0')
	})

	it('draws the form column white and the brand copy flush left', () => {
		expect(
			declsFor((s) => s === ':root body#body-login')[
				'--color-background-plain'
			],
		).toBe('var(--c-white)')
		expect(
			declsFor(
				(s) =>
					s.includes('body#body-login::after')
					&& s.includes('.wrapper::before')
					&& !s.includes(':lang('),
			)['text-align'],
		).toBe('start')
	})

	it("draws the device login as the board's 48px secondary button", () => {
		const device = (s) =>
			s.includes('.login-box__wrapper')
			&& s.includes('.button-vue--vue-tertiary:not(#lost-password)')
		const box = declsFor((s) => device(s) && !s.includes('.button-vue__text'))
		expect(box.height).toBe('48px')
		expect(box['min-height']).toBe('48px')
		expect(box.border).toBe('1px solid var(--c-cobalt-300)')
		expect(box['border-radius']).toBe('6px')
		const text = declsFor((s) => device(s) && s.includes('.button-vue__text'))
		expect(text['font-size']).toBe('16px')
		expect(text['font-weight']).toBe('500')
		expect(text['text-decoration']).toBe('none')
		expect(box['padding-inline']).toBe('20px')
	})

	it('draws the eyebrow above the form title, in nl and en', () => {
		expect(
			declsFor(
				(s) => s === ':root body#body-login .thematiq-login-intro::before',
			).content,
		).toBe("'Sign in'")
		expect(
			declsFor(
				(s) =>
					s
					=== ':root:lang(nl) body#body-login .thematiq-login-intro::before',
			).content,
		).toBe("'Inloggen'")
	})
})
