/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * No signed-in page pays more layout CSS than the budget allows: the
 * stylesheets LayoutStylesheets gives a page under the Zuiddrecht and La
 * Frankendesk sets, summed raw and gzipped at level 9, stay under the caps
 * below. Comments are stripped before measuring, so explaining the CSS never
 * costs budget.
 *
 * The caps were set on 28 Dec 2026 to the comment-free weight of the heaviest
 * page this spec measures: raw 76,165 bytes (La Frankendesk, Files) and
 * gzipped 13,777 bytes (Zuiddrecht, Deck). Mail's old page at ae4a4e0d3 weighed
 * 64,911 raw and 11,576 gzipped without comments, so the pages already paid
 * about 9,500 bytes more than that; growth is measured from today's numbers
 * and cutting the difference is a separate story.
 *
 * Raised on 31 Dec 2026 to 76,297 raw and 13,810 gzipped (thematiq#3742): the
 * shared search rule in header-workplace.css gained an underline token and an
 * id, so La Frankendesk's own copy of the field box could be removed. That
 * copy sat in a token-overrides sheet, which this spec does not count.
 *
 * Raised again on 31 Dec 2026 to 76,547 raw and 13,842 gzipped (thematiq#3742):
 * the navigation list gap is the shared --thematiq-nav-list-gap rule in
 * workplace-layout.css, so La Frankendesk and Rijkshuisstijl lose their own
 * `gap: 0 !important` rule (override sheets are not counted here).
 *
 * Raised again on 1 Jan 2027 to 13,855 gzipped (thematiq#3742): the create
 * menu in header-workplace.css reads --thematiq-quick-add-menu-radius first,
 * so kvk and zuidwaard lose their own 8px corner rule.
 * Raised on 31 Dec 2026 to 13,850 gzipped (thematiq#3742): the person's name
 * and role in the painted bar are shared rules in component-scopes.css and the
 * role's size is the --thematiq-user-chip-role-size token in
 * header-workplace.css, so conduction-new and officeeu lose their own colour
 * and size declarations.
 *
 * Raised on 1 Jan 2027 to 13,905 gzipped (thematiq#4652): the navigation lists.
 * padding is the shared --thematiq-nav-list-padding rule in workplace-layout.css,
 * and the footer list top padding a token too, so La Frankendesk and Rijkshuisstijl lose their own padding rules.
 *
 * The list follows LayoutStylesheets::forOptions() and forApp() for the set's
 * own layout block in token-sets.json, so a new option the set switches on is
 * counted too. The login page's sheet (workplace-login) is not loaded on a
 * user's page and is not counted.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-no-page-pays-more-layout-css-than-mail-paid-req-tqss-007
 */

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const RAW_CAP = 76547
const GZIP_CAP = 13905

/**
 * The CSS a page is served, as it is measured: without comments and the line a comment stood on.
 *
 * @param {string} css The stylesheet as it is on disk.
 * @return {string} The stylesheet without its comments.
 */
const withoutComments = (css) => css.replace(/\/\*[\s\S]*?\*\/[ \t]*\r?\n?/g, '')

/**
 * The raw and gzipped weight of a stylesheet without its comments.
 *
 * @param {string} css The stylesheet as it is on disk.
 * @return {{raw: number, gzipped: number}} Bytes raw and gzipped at level 9.
 */
const weigh = (css) => {
	const content = Buffer.from(withoutComments(css), 'utf8')
	return {
		raw: content.length,
		gzipped: zlib.gzipSync(content, { level: 9 }).length,
	}
}

const setOf = (id) => {
	const sets = JSON.parse(
		fs.readFileSync(path.join(ROOT, 'token-sets.json'), 'utf8'),
	)
	const list = Array.isArray(sets) ? sets : Object.values(sets)
	return list.find((set) => set && set.id === id)
}
const zuiddrecht = setOf('zuiddrecht')
const frankendesk = setOf('frankendesk')

/**
 * The stylesheets of a user's page, as LayoutStylesheets orders them.
 *
 * @param {object} layout The set's layout block.
 * @param {string|null} app The open app.
 * @return {Array<string>} The files under css/, without the extension.
 */
function sheetsFor(layout, app) {
	const files = []
	const light = layout.workplace_layout === 'light'
	if (light) {
		files.push('workplace-layout')
		if (layout.login_watermark === false) {
			files.push('login-watermark-off')
		}
		if (['workplace', 'hairline', 'dark'].includes(layout.header_style)) {
			files.push('header-workplace')
		}
		if (layout.header_style === 'hairline') {
			files.push('header-hairline')
		}
		if (layout.header_style === 'dark') {
			files.push('header-dark')
		}
		if (
			['workplace', 'hairline', 'dark'].includes(layout.header_style)
			&& ['wordmark', 'none'].includes(layout.workplace_bar_logo)
		) {
			files.push('header-bar-logo-' + layout.workplace_bar_logo)
		}
	}
	if (layout.brand_stripe === true) {
		files.push('brand-stripe')
		if (layout.brand_stripe_placement === 'header') {
			files.push('brand-stripe-header-only')
		} else if (layout.brand_stripe_placement === 'login') {
			files.push('brand-stripe-login-only')
		}
		if (layout.brand_stripe_edge === 'top') {
			files.push('brand-stripe-top')
		}
	}
	if (layout.navigation_width !== undefined && layout.navigation_width !== null) {
		files.push('navigation-width')
	}
	if (layout.navigation_active_style === 'soft') {
		files.push('navigation-active-soft')
	}
	if (layout.navigation_active_style === 'rail') {
		files.push('navigation-active-rail')
	}
	if (light && ['mail', 'calendar', 'deck', 'files'].includes(app)) {
		files.push('workplace-apps/' + app)
	}
	return files
}

describe('the layout CSS a page pays under Zuiddrecht', () => {
	it('reads the set with the light layout and the workplace bar', () => {
		expect(zuiddrecht.layout.workplace_layout).toBe('light')
		expect(zuiddrecht.layout.header_style).toBe('workplace')
		expect(sheetsFor(zuiddrecht.layout, 'deck')).toEqual([
			'workplace-layout',
			'header-workplace',
			'brand-stripe',
			'brand-stripe-login-only',
			'navigation-width',
			'navigation-active-soft',
			'workplace-apps/deck',
		])
	})

	it.each([
		['Files', 'files'],
		['Mail', 'mail'],
		['Calendar', 'calendar'],
		['Deck', 'deck'],
		['a page without an app', null],
	])('%s stays under the budget, raw and gzipped', (label, app) => {
		let raw = 0
		let gzipped = 0
		for (const file of sheetsFor(zuiddrecht.layout, app)) {
			const weight = weigh(
				fs.readFileSync(path.join(ROOT, 'css', file + '.css'), 'utf8'),
			)
			raw += weight.raw
			gzipped += weight.gzipped
		}
		expect(raw, label + ' raw bytes').toBeLessThanOrEqual(RAW_CAP)
		expect(gzipped, label + ' gzipped bytes').toBeLessThanOrEqual(GZIP_CAP)
	})
})

describe('the layout CSS a page pays under La Frankendesk', () => {
	it('reads the set with the light layout and the hairline bar', () => {
		expect(sheetsFor(frankendesk.layout, 'files')).toEqual([
			'workplace-layout',
			'header-workplace',
			'header-hairline',
			'navigation-width',
			'navigation-active-rail',
			'workplace-apps/files',
		])
	})

	it.each([
		['Files', 'files'],
		['Mail', 'mail'],
		['a page without an app', null],
	])('%s stays under the budget, raw and gzipped', (label, app) => {
		let raw = 0
		let gzipped = 0
		for (const file of sheetsFor(frankendesk.layout, app)) {
			const weight = weigh(
				fs.readFileSync(path.join(ROOT, 'css', file + '.css'), 'utf8'),
			)
			raw += weight.raw
			gzipped += weight.gzipped
		}
		expect(raw, label + ' raw bytes').toBeLessThanOrEqual(RAW_CAP)
		expect(gzipped, label + ' gzipped bytes').toBeLessThanOrEqual(GZIP_CAP)
	})
})

describe('what the budget measures', () => {
	it('does not change when a sheet gains a comment and no rule', () => {
		const css = '.a { color: red; }\n.b { margin: 0; }\n'
		const commented =
			'/* Why a is red,\n   over several lines. */\n'
			+ css
			+ '/* and a closing note */\n'

		expect(weigh(commented)).toEqual(weigh(css))
	})

	it('does not change when a real sheet gains a comment', () => {
		const css = fs.readFileSync(
			path.join(ROOT, 'css', 'workplace-layout.css'),
			'utf8',
		)

		expect(weigh('/* an added comment */\n' + css)).toEqual(weigh(css))
	})

	it('still counts a rule that is added', () => {
		const css = '.a { color: red; }\n'

		expect(weigh(css + '.c { padding: 1px; }\n').raw).toBeGreaterThan(
			weigh(css).raw,
		)
	})
})
