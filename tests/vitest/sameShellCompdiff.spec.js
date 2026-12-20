/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The differences the same-shell-every-page 6.3 compare found against the
 * boards (MlInbox, MlThread, TbBoard, TbCard, DqHeader), each held to the board.
 *
 * @spec openspec/changes/archive/2026-11-29-same-shell-every-page/tasks.md#6-verification
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')

/**
 * The declarations of the top-level rules whose selector, whitespace folded, is `selector`.
 *
 * @param {string} sheet The stylesheet, relative to the app.
 * @param {string} selector The selector, as written in the sheet.
 * @return {Record<string, string>} The merged declarations.
 */
function declsOf(sheet, selector) {
	const decls = {}
	const css = fs.readFileSync(path.join(ROOT, sheet), 'utf8')
	postcss.parse(css).walkRules((rule) => {
		if (rule.parent?.type !== 'root') {
			return
		}
		if (rule.selector.replace(/\s+/g, ' ').trim() !== selector) {
			return
		}
		rule.walkDecls((d) => {
			if (d.parent === rule) {
				decls[d.prop] = d.value + (d.important ? ' !important' : '')
			}
		})
	})
	return decls
}

describe('same-shell-every-page 6.3: the app pages as the boards draw them', () => {
	it("Mail's New message is the outlined 48px button of the board (MlInbox)", () => {
		const decls = declsOf(
			'css/workplace-apps/mail.css',
			':is(#content, #content-vue).app-mail .mail-navigation__new-message-button .button-vue',
		)
		expect(decls).toMatchObject({
			'min-height': '48px !important',
			height: '48px !important',
		})
	})

	it("Mail's selected conversation keeps the tint and the 3px edge over Mail's white rows (MlInbox, MlThread)", () => {
		const decls = declsOf(
			'css/workplace-apps/mail.css',
			':is(#content, #content-vue).app-mail .envelope-list :is(.list-item__wrapper--active .list-item, .list-item--active)',
		)
		expect(decls).toEqual({
			'box-shadow': 'inset 3px 0 0 var(--color-primary-element)',
			'background-color': 'var(--color-primary-element-light) !important',
		})
		// It comes after the white row, which it has to beat.
		const css = fs.readFileSync(
			path.join(ROOT, 'css/workplace-apps/mail.css'),
			'utf8',
		)
		expect(css.indexOf('.list-item--active) {')).toBeGreaterThan(
			css.indexOf('.envelope-list .list-item {'),
		)
	})

	it("Deck's board title is 20px next to its colour hex (DkBoard)", () => {
		expect(
			declsOf(
				'css/workplace-apps/deck.css',
				':is(#content, #content-vue).app-deck .board-wrapper .controls .board-title h2',
			).font,
		).toBe('700 20px/1.2 var(--font-face, Figtree, sans-serif) !important')
	})

	it("a sidebar in a modal, Deck's bigger view, keeps the shared 20px title (TbCard)", () => {
		expect(
			declsOf(
				'css/workplace-layout.css',
				':where(body:not(#body-login)) .modal-container #app-sidebar-vue .app-sidebar-header__mainname',
			),
		).toEqual({
			'font-size': '20px !important',
			'font-weight': '700 !important',
			'line-height': '26px !important',
		})
	})

	it('Quick add rests in the primary light tint, the plus in its text colour (DqHeader)', () => {
		expect(
			declsOf(
				'css/header-workplace.css',
				'body:not(#body-login) #header .thematiq-quick-add__button',
			),
		).toMatchObject({
			background: 'var(--color-primary-element-light)',
			color: 'var(--color-primary-element-light-text) !important',
		})
	})

	it('the search field sits in the flow after pins of either kind, 560px at most, 352px with names (DqHeader, REVIEW-THEMATIQ 16)', () => {
		const PINNED = 'body:not(#body-login) #header[data-thematiq-pinned]'
		const FIELD = `${PINNED} .unified-search-menu, body:not(#body-login) #header .unified-search-menu:has(+ .thematiq-quick-add)`
		expect(declsOf('css/header-workplace.css', FIELD)).toEqual({
			position: 'static',
			flex: '0 1 560px',
			'min-width': '160px',
			width: 'auto',
			'max-width': '560px',
			'margin-inline': 'auto',
			contain: 'inline-size',
		})
		expect(declsOf('css/header-workplace.css', `${PINNED} .header-end`)).toEqual(
			{
				'flex-shrink': '1000',
				'min-width': 'min-content',
				'padding-inline-start': '16px !important',
			},
		)
		expect(
			declsOf(
				'css/header-workplace.css',
				'body:not(#body-login) #header[data-thematiq-pins-titled] .unified-search-menu',
			),
		).toEqual({
			'flex-basis': 'var(--thematiq-bar-search-titled-width, 352px)',
			'max-width': 'var(--thematiq-bar-search-titled-width, 352px)',
			'min-width': 'var(--thematiq-bar-search-titled-min, 160px)',
		})
	})

	it('only the search field gives way, so the bar stays inside the window (REVIEW-THEMATIQ 16)', () => {
		const PINNED = 'body:not(#body-login) #header[data-thematiq-pinned]'
		expect(
			declsOf(
				'css/header-workplace.css',
				`${PINNED} .header-end > :not(.unified-search-menu)`,
			),
		).toEqual({
			'flex-shrink': '0',
		})
		expect(
			declsOf(
				'css/header-workplace.css',
				`${PINNED} .unified-search-input__button`,
			),
		).toEqual({
			'min-width': '0 !important',
			'max-width': '100%',
		})
		expect(
			declsOf(
				'css/header-workplace.css',
				`${PINNED} .unified-search-input__label`,
			),
		).toEqual({
			overflow: 'hidden',
			'text-overflow': 'ellipsis',
			'white-space': 'nowrap',
		})
	})

	it('a tablet bar folds the pins: the start joins the bar, the pin row shrinks and clips (REVIEW-THEMATIQ 16)', () => {
		const PINNED = 'body:not(#body-login) #header[data-thematiq-pinned]'
		const css = fs.readFileSync(
			path.join(ROOT, 'css/header-workplace.css'),
			'utf8',
		)
		const found = {}
		postcss.parse(css).walkRules((rule) => {
			const parent = rule.parent
			if (parent?.type !== 'rule' || parent.selector !== '& .header-start') {
				return
			}
			if (parent.parent?.selector.replace(/\s+/g, ' ').trim() !== PINNED) {
				return
			}
			rule.walkDecls((d) => {
				found[rule.selector + ' ' + d.prop] = d.value
			})
			parent.walkDecls((d) => {
				if (d.parent === parent) {
					found['start ' + d.prop] =
						d.value + (d.important ? ' !important' : '')
				}
			})
		})
		expect(found).toMatchObject({
			'start display': 'contents !important',
			'& > * flex-shrink': '0',
			'& > .thematiq-app-pins flex': '0 1 auto',
			'& > .thematiq-app-pins flex-wrap': 'wrap',
			'& > .thematiq-app-pins min-width': '0',
			'& > .thematiq-app-pins height': '40px',
			'& > .thematiq-app-pins overflow': 'clip',
		})
		expect(css).toMatch(/& \[data-thematiq-folded\] \{\s*visibility: hidden;/)
		const js = fs.readFileSync(path.join(ROOT, 'js/app-menu.js'), 'utf8')
		expect(js).toMatch(/fold: function \(\)/)
		expect(js).toMatch(/a\.inert = folded/)
		expect(js).toMatch(/new ResizeObserver/)
	})

	it('a bar of 1240px or narrower draws named pins as their icon (REVIEW-THEMATIQ 16)', () => {
		const css = fs.readFileSync(path.join(ROOT, 'css/app-menu.css'), 'utf8')
		const found = {}
		postcss.parse(css).walkAtRules('media', (at) => {
			if (at.params !== '(max-width: 1240px)') {
				return
			}
			at.walkRules((rule) => {
				const decls = {}
				rule.walkDecls((d) => {
					decls[d.prop] = d.value
				})
				found[rule.selector.replace(/\s+/g, ' ').trim()] = decls
			})
		})
		expect(
			found[
				'body:not(#body-login) #header .thematiq-app-pins__pin[data-thematiq-titled]'
			],
		).toEqual({
			'justify-content': 'center',
			width: '40px',
			'padding-inline-end': '0',
		})
		expect(
			found['body:not(#body-login) #header .thematiq-app-pins__name'],
		).toEqual({ display: 'none' })
	})
})
