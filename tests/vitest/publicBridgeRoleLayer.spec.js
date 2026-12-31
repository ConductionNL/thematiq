/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The public bridge carries the whole role layer the portal site reads, the
 * accent and the brand stripe (openspec/changes/brand-motif-on-portals).
 *
 * Measured before this change: a portal on `wilgenboom` resolved 116 of the
 * 489 component roles the site reads, against 489 on `example-basisschool`,
 * so the header, the logo and the DigiD button drew in browser defaults. The
 * tests below resolve a set the way a portal page does: the bridge first,
 * then the set, `var()` followed to its end.
 *
 * @spec openspec/specs/brand-motif-on-portals/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const SITE_ROLES = JSON.parse(
	read('tests/vitest/fixtures/portal-site-roles.json'),
).roles
const SCHOOLS = ['wilgenboom', 'vaartveld', 'esdoornveen', 'warmtepompacademie']
/** The page title each school board draws (school-sets-type-scale). */
const SCHOOL_TITLES = {
	wilgenboom: '44px',
	vaartveld: '48px',
	esdoornveen: '44px',
	warmtepompacademie: '48px',
}

/**
 * Custom properties declared on a stylesheet's top-level `:root` rules.
 *
 * @param {string} css The stylesheet.
 * @return {Record<string, string>} Property to raw value.
 */
function rootTokens(css) {
	const tokens = {}
	postcss.parse(css).walkRules((rule) => {
		if (rule.parent.type === 'root' && rule.selector.trim() === ':root') {
			rule.walkDecls(/^--/, (d) => {
				tokens[d.prop] = d.value.replace(/\s+/g, ' ').trim()
			})
		}
	})
	return tokens
}

const BRIDGE = rootTokens(read('css/public-bridge.css'))

/**
 * The tokens a portal page ends up with: the bridge, then the set on top.
 *
 * @param {string} set The set id.
 * @return {Record<string, string>} The merged declarations.
 */
function pageTokens(set) {
	return { ...BRIDGE, ...rootTokens(read(`css/tokens/${set}.css`)) }
}

/**
 * Follow `var()` to its end, the way a browser computes a custom property.
 * An undeclared name without a fallback is the guaranteed-invalid value,
 * returned as null.
 *
 * @param {Record<string, string>} tokens The declarations.
 * @param {string} value A raw value.
 * @param {number} depth Recursion guard.
 * @return {string|null} The resolved value, or null.
 */
function resolve(tokens, value, depth = 0) {
	if (depth > 20) {
		return null
	}
	const start = value.indexOf('var(')
	if (start === -1) {
		return value
	}
	let level = 0
	let end = start + 4
	for (; end < value.length; end++) {
		if (value[end] === '(') level++
		if (value[end] === ')') {
			if (level === 0) break
			level--
		}
	}
	const inner = value.slice(start + 4, end)
	const comma = inner.indexOf(',')
	const name = (comma === -1 ? inner : inner.slice(0, comma)).trim()
	const fallback = comma === -1 ? null : inner.slice(comma + 1).trim()
	let replacement = null
	if (tokens[name] !== undefined) {
		replacement = resolve(tokens, tokens[name], depth + 1)
	}
	if (replacement === null && fallback !== null) {
		replacement = resolve(tokens, fallback, depth + 1)
	}
	if (replacement === null) {
		return null
	}
	return resolve(
		tokens,
		value.slice(0, start) + replacement + value.slice(end + 1),
		depth + 1,
	)
}

const token = (set, name) => {
	const tokens = pageTokens(set)
	return tokens[name] === undefined ? null : resolve(tokens, tokens[name])
}

describe('the bridge names every role the portal site reads', () => {
	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-a-school-set-paints-the-whole-site
	it('declares each of them, so a set with only --nldesign-* paints the whole site', () => {
		const missing = SITE_ROLES.filter((role) => BRIDGE[role] === undefined)
		expect(missing).toEqual([])
	})

	it('holds at least the roles that were missing on 5 October (the control)', () => {
		expect(SITE_ROLES.length).toBeGreaterThan(350)
		for (const role of [
			'--conduction-logo-header-background-image',
			'--tilburg-navigation-background-color',
			'--utrecht-button-primary-action-border-color',
			'--tilburg-space-row-elephant',
		]) {
			expect(SITE_ROLES, role).toContain(role)
		}
	})
})

describe.each([...SCHOOLS, 'zuiddrecht'])('%s on a portal', (set) => {
	const primary = token(set, '--nldesign-color-primary')

	it('draws the primary button and the header account button in its primary', () => {
		expect(token(set, '--utrecht-button-primary-action-background-color')).toBe(
			primary,
		)
		expect(token(set, '--tilburg-navigation-background-color')).toBe(primary)
	})

	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-the-school-logo-carries-the-name
	it('shows its own logo in the header and a light one on the footer band', () => {
		expect(token(set, '--conduction-logo-header-background-image')).toContain(
			`img/logos/${set}.svg`,
		)
		expect(token(set, '--conduction-logo-header-block-size')).toBe('50px')
		// The portal names the light logo in --nldesign-logo-inverse-url; with it
		// absent the footer falls back to the set's own logo.
		expect(token(set, '--conduction-logo-footer-background-image')).toContain(
			`img/logos/${set}.svg`,
		)
		expect(token(set, '--thematiq-logo-text-font-size')).toBe('0')
	})

	it('reads its accent through the three vocabulary tokens', () => {
		expect(token(set, '--thematiq-accent-color')).toBe(
			token(set, '--nldesign-color-accent'),
		)
		expect(token(set, '--thematiq-accent-light-color')).toBe(
			token(set, '--nldesign-color-accent-light'),
		)
		expect(token(set, '--thematiq-accent-text-color')).toBe(
			token(set, '--nldesign-color-accent-text'),
		)
		expect(token(set, '--nldesign-color-accent')).not.toBe(primary)
	})

	it('hands its brand stripe to the site under the library names', () => {
		expect(token(set, '--cn-brand-stripe-height')).toBe(
			token(set, '--nldesign-brand-stripe-height'),
		)
		expect(token(set, '--cn-brand-stripe-color-1')).toBe(
			token(set, '--nldesign-brand-stripe-color-1'),
		)
	})
})

describe.each(SCHOOLS)('%s accent agrees with its own palette', (set) => {
	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-the-school-accents
	it('declares the palette entries as the vocabulary values', () => {
		for (const step of ['', '-light', '-text']) {
			expect(token(set, `--nldesign-color-accent${step}`)).toBe(
				token(set, `--${set}-color-accent${step}`),
			)
		}
	})
})

describe('the stripe and the motif', () => {
	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-a-school-motif-and-its-inverse
	it('draws the motif image on the portal, and its inverse on a dark band', () => {
		expect(token('wilgenboom', '--cn-brand-stripe-image')).toMatch(
			/^url\("data:image\/svg\+xml,/,
		)
		expect(token('wilgenboom', '--cn-brand-stripe-image-inverse')).toContain(
			'%235F9A78',
		)
		expect(token('esdoornveen', '--cn-brand-stripe-image-inverse')).toContain(
			'238deg',
		)
		// No inverse of its own: the one image again.
		expect(token('warmtepompacademie', '--cn-brand-stripe-image-inverse')).toBe(
			token('warmtepompacademie', '--cn-brand-stripe-image'),
		)
	})

	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-zuiddrecht-keeps-its-three-bands
	it('keeps zuiddrecht at three bands: red, blue, red, 6 : 3 : 1, 5px, no image', () => {
		expect(token('zuiddrecht', '--cn-brand-stripe-image')).toBeNull()
		expect(
			[1, 2, 3].map((n) =>
				token('zuiddrecht', `--cn-brand-stripe-color-${n}`),
			),
		).toEqual(['#CC0000', '#3669A5', '#CC0000'])
		expect(
			[1, 2, 3].map((n) =>
				token('zuiddrecht', `--cn-brand-stripe-ratio-${n}`),
			),
		).toEqual(['6', '3', '1'])
		expect(token('zuiddrecht', '--cn-brand-stripe-height')).toBe('5px')
	})

	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-a-set-without-a-stripe-draws-none
	it('draws nothing for a set that declares no stripe', () => {
		expect(token('vng', '--cn-brand-stripe-height')).toBeNull()
		expect(token('vng', '--cn-brand-stripe-image')).toBeNull()
	})
})

describe('the footer bottom band', () => {
	it('is the footer ground a step darker for a set that names one, nothing otherwise', () => {
		expect(token('wilgenboom', '--thematiq-footer-legal-background-color')).toBe(
			'color-mix( in srgb, #1F4A33 80%, #000 )',
		)
		expect(token('vng', '--thematiq-footer-legal-background-color')).toBeNull()
	})
})

describe('the website type scale, controls and marks are vocabulary', () => {
	it('zuiddrecht draws its boards: 44px titles, 2px controls, pill tags, blue and red steps, a light notice, red tabs', () => {
		expect(token('zuiddrecht', '--utrecht-heading-1-font-size')).toBe('44px')
		expect(token('zuiddrecht', '--utrecht-heading-2-font-size')).toBe('40px')
		expect(token('zuiddrecht', '--utrecht-heading-3-font-size')).toBe('26px')
		expect(token('zuiddrecht', '--utrecht-button-border-width')).toBe('2px')
		expect(token('zuiddrecht', '--utrecht-textbox-border-width')).toBe('2px')
		expect(token('zuiddrecht', '--utrecht-button-border-radius')).toBe('4px')
		expect(token('zuiddrecht', '--utrecht-alert-border-radius')).toBe('6px')
		expect(token('zuiddrecht', '--nl-data-badge-border-radius')).toBe('14px')
		expect(token('zuiddrecht', '--denhaag-step-marker-size')).toBe('36px')
		expect(
			token('zuiddrecht', '--denhaag-step-marker-checked-background-color'),
		).toBe('#3669A5')
		expect(token('zuiddrecht', '--denhaag-step-marker-checked-color')).toBe(
			'#ffffff',
		)
		expect(
			token(
				'zuiddrecht',
				'--denhaag-step-marker-connector-checked-outline-color',
			),
		).toBe('#3669A5')
		expect(
			token('zuiddrecht', '--denhaag-step-marker-current-border-color'),
		).toBe('#CC0000')
		expect(token('zuiddrecht', '--denhaag-step-marker-current-color')).toBe(
			'#CC0000',
		)
		expect(
			token('zuiddrecht', '--denhaag-step-marker-current-background-color'),
		).toBe('#ffffff')
		expect(token('zuiddrecht', '--utrecht-alert-background-color')).toBe(
			'#EAF0F7',
		)
		expect(token('zuiddrecht', '--utrecht-alert-border-color')).toBe('#B9CBE2')
		expect(token('zuiddrecht', '--utrecht-alert-border-width')).toBe('1px')
		expect(token('zuiddrecht', '--thematiq-tab-line-color')).toBe('#D3D8DF')
		expect(token('zuiddrecht', '--thematiq-tab-current-color')).toBe('#CC0000')
	})

	/**
	 * The public site's own pages (openspec/changes/zuiddrecht-site-page-title-notice-surface).
	 */
	/**
	 * @spec openspec/specs/brand-motif-on-portals/spec.md#zuiddrecht-draws-its-site
	 */
	it('zuiddrecht draws its site: a 44px content title on a 1.15 line, a 21px lead, ink on a notice, a cool grey surface', () => {
		expect(token('zuiddrecht', '--thematiq-page-title-font-size')).toBe(
			'2.75rem',
		)
		expect(token('zuiddrecht', '--thematiq-page-title-line-height')).toBe('1.15')
		expect(token('zuiddrecht', '--utrecht-paragraph-lead-font-size')).toBe(
			'21px',
		)
		expect(token('zuiddrecht', '--utrecht-alert-color')).toBe('#1A1A1A')
		expect(token('zuiddrecht', '--thematiq-surface-color')).toBe('#F4F6F9')
		// The set names them, so the portal can read them by name as well.
		expect(token('zuiddrecht', '--nldesign-website-page-title-size')).toBe(
			'2.75rem',
		)
		expect(
			token('zuiddrecht', '--nldesign-website-page-title-line-height'),
		).toBe('1.15')
		expect(token('zuiddrecht', '--nldesign-website-notice-color')).toBe(
			'#1A1A1A',
		)
		expect(token('zuiddrecht', '--nldesign-color-surface')).toBe('#F4F6F9')
		// The attention strip, apart from the blue plain notice.
		expect(token('zuiddrecht', '--thematiq-attention-background-color')).toBe(
			'#FFF4DE',
		)
		expect(token('zuiddrecht', '--thematiq-attention-border-color')).toBe(
			'#E8C77D',
		)
		expect(token('zuiddrecht', '--thematiq-attention-color')).toBe('#1A1A1A')
		expect(token('zuiddrecht', '--utrecht-alert-background-color')).toBe(
			'#EAF0F7',
		)
	})

	/**
	 * @spec openspec/specs/brand-motif-on-portals/spec.md#a-set-that-names-none-keeps-every-value
	 * @spec openspec/specs/brand-motif-on-portals/spec.md#a-set-that-names-none-keeps-every-value-website-type-scale-controls-and-marks-are-vocabulary
	 */
	it('vng names none of them: the 20px lead, the old type scale and marks, and nothing for the rest', () => {
		// The site roles.
		expect(token('vng', '--utrecht-paragraph-lead-font-size')).toBe('20px')
		expect(token('vng', '--thematiq-page-title-font-size')).toBeNull()
		expect(token('vng', '--thematiq-page-title-line-height')).toBeNull()
		expect(token('vng', '--utrecht-alert-color')).toBeNull()
		expect(token('vng', '--thematiq-surface-color')).toBeNull()
		// The type scale, controls and marks.
		expect(token('vng', '--utrecht-heading-1-font-size')).toBe('36px')
		expect(token('vng', '--utrecht-heading-2-font-size')).toBe('32px')
		expect(token('vng', '--utrecht-heading-3-font-size')).toBe('24px')
		expect(token('vng', '--utrecht-button-border-width')).toBe('1px')
		expect(token('vng', '--utrecht-alert-border-width')).toBe('2px')
		expect(token('vng', '--denhaag-step-marker-size')).toBe('32px')
		expect(token('vng', '--utrecht-alert-border-color')).toBeNull()
		expect(token('vng', '--thematiq-tab-line-color')).toBeNull()
		expect(token('vng', '--thematiq-tab-current-color')).toBeNull()
		// The control: zuiddrecht names them, so the same reads are not vacuous.
		expect(token('zuiddrecht', '--utrecht-heading-1-font-size')).not.toBe('36px')
		expect(token('zuiddrecht', '--thematiq-tab-current-color')).not.toBeNull()
	})

	it('heads a boxed table with the surface, and leaves a set without one transparent', () => {
		expect(token('zuiddrecht', '--utrecht-table-header-background-color')).toBe(
			'#F4F6F9',
		)
		expect(token('amsterdam', '--utrecht-table-header-background-color')).toBe(
			'transparent',
		)
	})

	it('zuiddrecht: semibold buttons, the menu mark in the red line, its columns, its own grey and the photo ground', () => {
		for (const role of [
			'--utrecht-button-font-weight',
			'--utrecht-button-primary-action-font-weight',
			'--utrecht-button-secondary-action-font-weight',
			'--utrecht-button-subtle-font-weight',
		]) {
			expect(token('zuiddrecht', role), role).toBe('600')
		}
		expect(token('zuiddrecht', '--thematiq-website-nav-current-in-line')).toBe(
			'1',
		)
		expect(token('zuiddrecht', '--thematiq-website-nav-current-color')).toBe(
			'#3669A5',
		)
		expect(token('zuiddrecht', '--thematiq-website-page-max-width')).toBe(
			'1328px',
		)
		expect(token('zuiddrecht', '--thematiq-website-page-gutter')).toBe('24px')
		expect(token('zuiddrecht', '--thematiq-website-band-max-width')).toBe(
			'1280px',
		)
		expect(token('zuiddrecht', '--thematiq-website-header-max-width')).toBe(
			'1280px',
		)
		expect(token('zuiddrecht', '--thematiq-website-header-gutter')).toBe('0px')
		expect(token('zuiddrecht', '--thematiq-website-content-font-size')).toBe(
			'17px',
		)
		expect(token('zuiddrecht', '--thematiq-website-text-muted')).toBe('#4A4A4A')
		expect(token('zuiddrecht', '--thematiq-placeholder-background-color')).toBe(
			'#D9E3EF',
		)
		// The workplace keeps its own grey.
		expect(token('zuiddrecht', '--nldesign-color-text-muted')).toBe('#5E6168')
	})

	it.each([...SCHOOLS, 'vng'])(
		'%s names none of it and keeps every value it had (the control)',
		(set) => {
			// The schools name their page title from their boards
			// (school-sets-type-scale); vng keeps the 36px.
			expect(token(set, '--utrecht-heading-1-font-size')).toBe(
				SCHOOL_TITLES[set] || '36px',
			)
			expect(token(set, '--utrecht-heading-2-font-size')).toBe('32px')
			expect(token(set, '--utrecht-heading-3-font-size')).toBe('24px')
			expect(token(set, '--utrecht-button-border-width')).toBe('1px')
			// The schools draw a hairline on a notice and a melding
			// (school-sets-follow-their-boards); vng keeps the 2px.
			expect(token(set, '--utrecht-alert-border-width')).toBe(
				SCHOOLS.includes(set) ? '1px' : '2px',
			)
			expect(token(set, '--denhaag-step-marker-size')).toBe('32px')
			if (SCHOOLS.includes(set)) {
				// vng carries step marker roles of its own, which it keeps.
				expect(
					token(set, '--denhaag-step-marker-checked-background-color'),
				).toBe('#fff')
				expect(
					token(set, '--denhaag-step-marker-current-border-color'),
				).toBe(token(set, '--nldesign-color-primary'))
			}
			// No fallback on purpose: unset, the component's own value applies.
			expect(token(set, '--utrecht-alert-background-color')).toBeNull()
			expect(token(set, '--utrecht-alert-border-color')).toBeNull()
			expect(token(set, '--thematiq-tab-line-color')).toBeNull()
			expect(token(set, '--thematiq-tab-current-color')).toBeNull()
			// The site roles: vng keeps the 20px lead; the schools draw 21px
			// (school-sets-type-scale). The rest resolve to nothing.
			expect(token(set, '--utrecht-paragraph-lead-font-size')).toBe(
				SCHOOLS.includes(set) ? '21px' : '20px',
			)
			expect(token(set, '--utrecht-alert-color')).toBeNull()
			if (!SCHOOLS.includes(set)) {
				expect(token(set, '--thematiq-page-title-font-size')).toBeNull()
			}
			expect(token(set, '--thematiq-page-title-line-height')).toBeNull()
			expect(token(set, '--thematiq-surface-color')).toBeNull()
			// The notice strip: wilgenboom, vaartveld and esdoornveen name it
			// from their boards (school-sets-follow-their-boards); the
			// academy and vng name none.
			if (['wilgenboom', 'vaartveld', 'esdoornveen'].includes(set)) {
				expect(
					token(set, '--thematiq-attention-background-color'),
				).not.toBeNull()
			} else {
				expect(
					token(set, '--thematiq-attention-background-color'),
				).toBeNull()
				expect(token(set, '--thematiq-attention-border-color')).toBeNull()
				expect(token(set, '--thematiq-attention-color')).toBeNull()
			}
			// Buttons keep their 700, the portal's own names resolve to nothing,
			// and the site's grey is the set's one grey.
			for (const role of [
				'--utrecht-button-font-weight',
				'--utrecht-button-primary-action-font-weight',
				'--utrecht-button-secondary-action-font-weight',
				'--utrecht-button-subtle-font-weight',
			]) {
				expect(token(set, role), role).toBe('700')
			}
			for (const role of [
				'--thematiq-website-nav-current-in-line',
				'--thematiq-website-nav-current-color',
				'--thematiq-website-page-max-width',
				'--thematiq-website-band-max-width',
				'--thematiq-placeholder-background-color',
			]) {
				expect(token(set, role), role).toBeNull()
			}
			// The schools draw 17px text (school-sets-type-scale); vng names none.
			if (!SCHOOLS.includes(set)) {
				expect(token(set, '--thematiq-website-content-font-size')).toBeNull()
			}
			expect(token(set, '--thematiq-website-text-muted')).toBe(
				token(set, '--nldesign-color-text-muted'),
			)
		},
	)
})

describe('a set with a role layer of its own keeps it', () => {
	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-a-set-with-a-role-layer-keeps-it
	it('example-basisschool still paints its primary button with its own value', () => {
		const own = rootTokens(read('css/tokens/example-basisschool.css'))
		const role = '--utrecht-button-primary-action-background-color'
		expect(own[role]).toBeDefined()
		expect(pageTokens('example-basisschool')[role]).toBe(own[role])
	})

	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-a-set-without-an-accent
	it('a set without an accent still marks the current item, in its primary', () => {
		expect(token('vng', '--thematiq-accent-color')).toBe(
			token('vng', '--nldesign-color-primary'),
		)
	})
})

describe('example-gemeente draws its buttons and links in its primary (example-gemeente-theme 4.2)', () => {
	// Live on 10 Oct (portaliq /site, Mijn Zuiddrecht on example-gemeente): the
	// header and the case links wore #12506B, the primary and secondary buttons
	// #0B3648, the hover step, because the set's own role layer pointed the
	// Utrecht button and link roles at the interaction colour, which the
	// generator had mapped to brand-400.
	const set = 'example-gemeente'
	const primary = token(set, '--nldesign-color-primary')
	const hover = token(set, '--nldesign-color-primary-hover')

	it('names #12506B as its primary and #0B3648 as its hover (the control)', () => {
		expect(primary).toBe('#12506B')
		expect(hover).toBe('#0B3648')
	})

	it('paints the primary button, the secondary button and the link in the primary', () => {
		expect(token(set, '--utrecht-button-primary-action-background-color')).toBe(
			primary,
		)
		expect(token(set, '--utrecht-button-secondary-action-color')).toBe(primary)
		expect(token(set, '--utrecht-link-color')).toBe(primary)
	})

	it('keeps the hover step for hover and active', () => {
		expect(token(set, '--tilburg-interaction-hover-color')).toBe(hover)
		expect(token(set, '--tilburg-interaction-active-color')).toBe(hover)
	})
})

describe('the four other example sets draw their buttons in their primary (token-set-coverage-next-waves 7.1)', () => {
	// The same defect example-gemeente had on 10 Oct: the generator maps the
	// role layer's link blue to brand-400, the hover step, so the interaction
	// colour, and with it the Utrecht primary and secondary buttons, wore the
	// hover colour at rest.
	const EXPECTED = {
		'example-basisschool': {
			primary: '#B03A12',
			hover: '#8A2D0E',
			link: '#8A2D0E',
		},
		'example-college': { primary: '#7A1F6E', hover: '#5E1755', link: '#7A1F6E' },
		'example-opleider': {
			primary: '#0E4D5C',
			hover: '#0A3A46',
			link: '#0E4D5C',
		},
		'example-voortgezet': {
			primary: '#2D4FA0',
			hover: '#233F82',
			link: '#2D4FA0',
		},
	}

	for (const [set, expected] of Object.entries(EXPECTED)) {
		it(`${set} names its primary, hover and link (the control)`, () => {
			expect(token(set, '--nldesign-color-primary')).toBe(expected.primary)
			expect(token(set, '--nldesign-color-primary-hover')).toBe(expected.hover)
			expect(token(set, '--nldesign-color-link')).toBe(expected.link)
		})

		it(`${set} paints the primary and the secondary button in the primary`, () => {
			expect(
				token(set, '--utrecht-button-primary-action-background-color'),
			).toBe(expected.primary)
			expect(token(set, '--utrecht-button-secondary-action-color')).toBe(
				expected.primary,
			)
		})

		it(`${set} draws the component link in the link colour of the set`, () => {
			expect(token(set, '--utrecht-link-color')).toBe(expected.link)
		})

		it(`${set} keeps the hover step for hover and active`, () => {
			expect(token(set, '--tilburg-interaction-hover-color')).toBe(
				expected.hover,
			)
			expect(token(set, '--tilburg-interaction-active-color')).toBe(
				expected.hover,
			)
		})
	}

	it('keeps the darker link of example-basisschool apart from its primary', () => {
		// #B03A12 is the button colour; the set names #8A2D0E for links on
		// purpose, and the component link has to follow that, not the button.
		expect(token('example-basisschool', '--utrecht-link-color')).not.toBe(
			token('example-basisschool', '--nldesign-color-primary'),
		)
	})
})

describe('an info melding may be a tinted card without a line', () => {
	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-a-set-names-nothing
	it('keeps the width every melding has when the set names nothing', () => {
		expect(token('zuiddrecht', '--utrecht-alert-info-border-width')).toBe(
			token('zuiddrecht', '--utrecht-alert-border-width'),
		)
	})

	it('the four schools draw the info melding without a line, the other kinds keep theirs', () => {
		for (const set of SCHOOLS) {
			expect(token(set, '--utrecht-alert-info-border-width')).toBe('0')
			expect(token(set, '--utrecht-alert-border-width')).toBe('1px')
		}
	})

	it('drops the line when the set names the vocabulary token', () => {
		const tokens = {
			...pageTokens('wilgenboom'),
			'--nldesign-website-alert-info-border-width': '0',
		}
		expect(resolve(tokens, tokens['--utrecht-alert-info-border-width'])).toBe(
			'0',
		)
		// The other kinds keep theirs (wilgenboom's hairline).
		expect(resolve(tokens, tokens['--utrecht-alert-border-width'])).toBe('1px')
	})
})

describe('the school sets follow their boards (school-sets-follow-their-boards)', () => {
	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-zuiddrecht-draws-a-yellow-strip-next-to-its-blue-notice
	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-a-set-that-names-none-draws-no-strip-colours
	it('zuiddrecht draws a yellow attention strip next to its blue notice, and a set that names none draws no strip colours', () => {
		expect(token('zuiddrecht', '--thematiq-attention-background-color')).toBe(
			'#FFF4DE',
		)
		expect(token('zuiddrecht', '--thematiq-attention-border-color')).toBe(
			'#E8C77D',
		)
		expect(token('zuiddrecht', '--thematiq-attention-color')).toBe('#1A1A1A')
		expect(
			pageTokens('zuiddrecht')['--nldesign-website-notice-background-color'],
		).toBe('#EAF0F7')
		for (const set of ['vng', 'example-basisschool']) {
			for (const role of [
				'--thematiq-attention-background-color',
				'--thematiq-attention-border-color',
				'--thematiq-attention-color',
			]) {
				expect(token(set, role), set + ' ' + role).toBeNull()
			}
		}
	})

	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-wilgenbooms-let-op
	it('three schools tint their notice strip; the academy draws none', () => {
		expect(token('wilgenboom', '--thematiq-attention-background-color')).toBe(
			'#FDF3D7',
		)
		expect(token('wilgenboom', '--thematiq-attention-border-color')).toBe(
			'#ECD391',
		)
		expect(token('vaartveld', '--thematiq-attention-background-color')).toBe(
			'#FFF4DE',
		)
		expect(token('esdoornveen', '--thematiq-attention-background-color')).toBe(
			'#F0EAF7',
		)
		expect(token('esdoornveen', '--thematiq-attention-border-color')).toBe(
			'#D2C2E6',
		)
	})

	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-de-wilgenbooms-content-page
	it('each school draws its page title, 17px text and a 21px lead (school-sets-type-scale)', () => {
		for (const set of SCHOOLS) {
			expect(token(set, '--utrecht-heading-1-font-size')).toBe(
				SCHOOL_TITLES[set],
			)
			expect(token(set, '--thematiq-page-title-font-size')).toBe(
				SCHOOL_TITLES[set] === '48px' ? '3rem' : '2.75rem',
			)
			expect(token(set, '--thematiq-website-content-font-size')).toBe('17px')
			expect(token(set, '--utrecht-paragraph-lead-font-size')).toBe('21px')
		}
	})

	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-the-academys-course-days
	it('only the academy writes the month of a date tile in capitals', () => {
		expect(
			token('warmtepompacademie', '--thematiq-date-month-text-transform'),
		).toBe('uppercase')
		for (const set of ['wilgenboom', 'vaartveld', 'esdoornveen', 'zuiddrecht']) {
			expect(token(set, '--thematiq-date-month-text-transform')).toBeNull()
		}
	})

	it('esdoornveen and the academy draw the hero search label semibold', () => {
		for (const set of ['esdoornveen', 'warmtepompacademie']) {
			expect(
				token(set, '--nldesign-website-hero-search-label-font-weight'),
			).toBe('600')
		}
		expect(token('esdoornveen', '--nldesign-hero-image-clip-path')).toMatch(
			/^polygon\(/,
		)
	})
})

describe('the Zuiddrecht controls follow the Mijn Zuiddrecht boards', () => {
	it('draws buttons and text boxes 48px high in the running text size', () => {
		expect(token('zuiddrecht', '--utrecht-button-font-size')).toBe('17px')
		expect(token('zuiddrecht', '--utrecht-textbox-font-size')).toBe('17px')
		expect(token('zuiddrecht', '--utrecht-select-font-size')).toBe('17px')
		expect(token('zuiddrecht', '--utrecht-button-padding-inline-start')).toBe(
			'20px',
		)
		expect(token('zuiddrecht', '--utrecht-button-padding-block-start')).toBe(
			'9px',
		)
		expect(token('zuiddrecht', '--utrecht-pointer-target-min-size')).toBe('48px')
		expect(token('zuiddrecht', '--utrecht-textbox-border-color')).toBe('#5C6470')
		expect(token('zuiddrecht', '--utrecht-select-border-color')).toBe('#5C6470')
		expect(token('zuiddrecht', '--utrecht-select-border-width')).toBe('2px')
	})

	it('draws a status tag 28px high in 15px text, padded 12px', () => {
		expect(token('zuiddrecht', '--nl-data-badge-font-size')).toBe('15px')
		expect(token('zuiddrecht', '--nl-data-badge-line-height')).toBe('22px')
		expect(token('zuiddrecht', '--nl-data-badge-padding-inline')).toBe('12px')
		expect(token('wilgenboom', '--nl-data-badge-font-size')).toBeNull()
	})

	it('leaves every other set on the values it had', () => {
		for (const set of ['wilgenboom', 'vaartveld', 'esdoornveen']) {
			expect(token(set, '--utrecht-button-padding-inline-start')).toBe('16px')
			expect(token(set, '--utrecht-button-padding-block-start')).toBe('12px')
			expect(token(set, '--utrecht-pointer-target-min-size')).toBe('44px')
		}
	})
})

/**
 * A typed melding has a ground and a line (openspec/changes/typed-melding-ground).
 * Measured on a live Zuiddrecht portal, 3 Dec 2026: the 'Storing' strip read
 * --utrecht-alert-error-background-color, found nothing, and drew white.
 */
describe('a typed melding draws a ground and a line of its own', () => {
	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-zuiddrecht-draws-the-storing-strip-as-its-home-board-does
	it('zuiddrecht draws the Storing strip as the Home board does, in the site ink', () => {
		expect(token('zuiddrecht', '--utrecht-alert-error-background-color')).toBe(
			'#FDECEC',
		)
		expect(token('zuiddrecht', '--utrecht-alert-error-border-color')).toBe(
			'#E3A1A1',
		)
		// The warning kind has no board value and takes the badge wash.
		expect(token('zuiddrecht', '--utrecht-alert-warning-background-color')).toBe(
			'#FFF4DE',
		)
		expect(token('zuiddrecht', '--utrecht-alert-ok-background-color')).toBe(
			'#E7F3EA',
		)
		// The site's ink is the boards' #1A1A1A, not the workplace's #1B1C1D.
		for (const role of [
			'--utrecht-document-color',
			'--utrecht-paragraph-color',
			'--utrecht-paragraph-lead-color',
			'--utrecht-heading-color',
			'--utrecht-heading-1-color',
			'--utrecht-heading-2-color',
			'--utrecht-heading-3-color',
		]) {
			expect(token('zuiddrecht', role)).toBe('#1A1A1A')
		}
	})

	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-a-set-with-a-badge-wash-takes-it
	it('zuidwaard, which names no melding colours, takes its status badge wash', () => {
		expect(token('zuidwaard', '--utrecht-alert-error-background-color')).toBe(
			'#FCEDEC',
		)
		expect(token('zuidwaard', '--utrecht-alert-warning-background-color')).toBe(
			'#FFF4DE',
		)
		expect(token('zuidwaard', '--utrecht-alert-ok-background-color')).toBe(
			'#E7F3EA',
		)
		// No website ink named: the workplace text colour stands.
		expect(token('zuidwaard', '--utrecht-document-color')).toBe('#1B1C1D')
		expect(token('zuidwaard', '--utrecht-heading-1-color')).toBe('#1B1C1D')
	})

	// @spec openspec/specs/brand-motif-on-portals/spec.md#scenario-a-set-with-neither-mixes-a-wash-from-its-status-colour
	it('a set with neither mixes a wash and a line from its status colour on its ground', () => {
		const ground = token('amsterdam', '--utrecht-alert-error-background-color')
		expect(ground).toMatch(/^color-mix\( ?in srgb, #[0-9a-fA-F]{6} 12%, #/)
		expect(ground).toContain(token('amsterdam', '--nldesign-color-error'))
		// amsterdam names no page ground, so the mix falls back to white.
		expect(ground).toMatch(/, #fff ?\)$/)
		const line = token('amsterdam', '--utrecht-alert-error-border-color')
		expect(line).toMatch(/^color-mix\( ?in srgb, #[0-9a-fA-F]{6} 40%, #/)
		expect(
			token('amsterdam', '--utrecht-alert-warning-background-color'),
		).toContain(token('amsterdam', '--nldesign-color-warning'))
		expect(token('amsterdam', '--utrecht-alert-ok-background-color')).toContain(
			token('amsterdam', '--nldesign-color-success'),
		)
		// The site ink falls back to the set's text colour.
		expect(token('amsterdam', '--utrecht-document-color')).toBe(
			token('amsterdam', '--nldesign-color-text'),
		)
	})

	it('a set without a status colour at all still resolves to a wash', () => {
		const tokens = { ...BRIDGE }
		const ground = resolve(
			tokens,
			tokens['--utrecht-alert-error-background-color'],
		)
		expect(ground).toBe('color-mix( in srgb, #d52b1e 12%, #fff )')
		expect(resolve(tokens, tokens['--utrecht-document-color'])).toBe('#1b1b23')
	})
})
