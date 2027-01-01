/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KVK set draws the corners of its boards, from its own override file,
 * and no shared sheet moves another set's corners.
 *
 * @spec openspec/changes/kvk-corners/specs/token-sets/spec.md
 * @spec openspec/specs/token-sets/spec.md#the-sets-override-file-carries-the-board-corners
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const sheet = read('css/token-overrides/kvk.css')

/** The declarations of the first rule whose selector is exactly `selector`. */
const block = (selector) => {
	const at = sheet.indexOf(`\n${selector} {`)
	expect(at, `rule ${selector}`).toBeGreaterThan(-1)
	return sheet.slice(at, sheet.indexOf('}', at))
}

describe('the KVK corners', () => {
	// @spec openspec/specs/token-sets/spec.md#scenario-a-dialog-keeps-its-corners
	it('squares Nextcloud cards and keeps dialogs at 8px', () => {
		const root = block(':root')
		expect(root).toMatch(/--nldesign-nc-border-radius-container: 0px;/)
		expect(root).toMatch(/--nldesign-nc-border-radius-container-large: 0px;/)
		expect(root).toMatch(/--nldesign-component-dialog-border-radius: 8px;/)
		expect(block('body .cn-dialog-board')).toMatch(
			/--cn-board-card-radius: 8px;/,
		)
	})

	it('keeps the create menu at the boards 8px (kvk/CreateMenu)', () => {
		const at = sheet.indexOf(
			':root body:not(#body-login) #header .thematiq-quick-add .thematiq-quick-add__menu {',
		)
		expect(at).toBeGreaterThan(-1)
		expect(sheet.slice(at, sheet.indexOf('}', at))).toMatch(
			/border-radius: 8px;/,
		)
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-the-case-page
	it('squares the cards the library rounds with a fixed corner', () => {
		const at = sheet.indexOf('.cn-look-board .cn-next-step-card--board,')
		expect(at).toBeGreaterThan(-1)
		const rule = sheet.slice(at, sheet.indexOf('}', at))
		expect(rule).toMatch(/\.cn-tabs--board \.cn-tabs__content,/)
		expect(rule).toMatch(/border-radius: 0 !important;/)
	})

	it('squares the case tabs and overview cards, Termijn actions as 4px buttons', () => {
		const tab = block('body .cn-tabs .cn-tabs__nav .cn-tabs__nav-item')
		expect(tab).toMatch(/--border-radius-element: 0px !important;/)
		expect(tab).toMatch(
			/--nldesign-component-button-border-radius: 0px !important;/,
		)
		expect(tab).toMatch(/border-radius: 0 !important;/)
		expect(
			block('body .case-overview-sections .case-overview-sections__card'),
		).toMatch(/border-radius: 0 !important;/)
		const action = block(
			'body .cn-countdown-widget .cn-countdown-widget__actions .cn-countdown-widget__action',
		)
		expect(action).toMatch(/border-radius: 4px !important;/)
		expect(action).toMatch(
			/--nldesign-component-button-border-radius: 4px !important;/,
		)
	})

	/**
	 * @spec openspec/specs/token-sets/spec.md#the-case-page-second-pass-6-dec-2026
	 */
	it('squares the case tabs only: their count badges and the status pill stay round', () => {
		// The square rules name the tab, the card and the action themselves,
		// never a badge, a counter or a pill inside them.
		const squares = [
			'body .cn-tabs .cn-tabs__nav .cn-tabs__nav-item',
			'body .case-overview-sections .case-overview-sections__card',
		]
		for (const selector of squares) {
			expect(block(selector)).toMatch(/border-radius: 0 !important;/)
		}
		const rules = sheet.replace(/\/\*[\s\S]*?\*\//g, '').split('}')
		const squaredBadges = rules.filter(
			(rule) =>
				/(badge|counter|pill|cn-tabs__count)[^{]*\{/i.test(rule)
				&& /border-radius:\s*0(px)?\s*(!important)?;/.test(rule),
		)
		expect(squaredBadges).toEqual([])
		// The pill radius every badge reads is left alone.
		expect(sheet).not.toMatch(/--border-radius-pill\s*:/)
		// The control: the set's navigation counts take the shared badge,
		// round by default, and the set does not square it.
		expect(sheet).toMatch(/--thematiq-nav-count-badge:\s*1;/)
		expect(sheet).not.toMatch(/--thematiq-nav-count-radius/)
	})

	it('lays the files tab out as one toolbar row, chips below, square table', () => {
		expect(block('.cn-files-browser')).toMatch(/border-radius: 0;/)
		expect(block('body .cn-files-browser .cn-files-browser__bar')).toMatch(
			/gap: 8px;[\s\S]*justify-content: flex-start;/,
		)
		expect(
			block(
				".cn-files-browser .cn-files-browser__bar > [data-testid='cn-files-browser-upload-button']",
			),
		).toMatch(/margin-inline-start: auto;/)
		expect(sheet).toContain(
			'.cn-files-browser .cn-files-browser__facets,\n.cn-files-browser .cn-files-browser__facet {\n\tgap: 8px;',
		)
	})

	it('squares the navigation entries and the detail header card', () => {
		const root = block(':root')
		expect(root).toMatch(/--nldesign-component-navigation-border-radius: 0px;/)
		expect(root).toMatch(/--cn-detail-header-card-radius: 0px;/)
	})

	it('runs the content area flush and square through the full-bleed shell', () => {
		const kvk = JSON.parse(read('token-sets.json')).find((s) => s.id === 'kvk')
		expect(kvk.shell).toBe('full-bleed')
		const shell = read('css/shell-full-bleed.css')
		expect(shell).toMatch(/--body-container-margin: 0px;/)
		expect(shell).toMatch(/--body-container-radius: 0px;/)
	})

	it('gives the board look 4px controls and square cards', () => {
		const look = block('body .cn-look-board')
		expect(look).toMatch(/--cn-board-control-radius: 4px;/)
		expect(look).toMatch(/--cn-board-card-radius: 0px;/)
	})

	it('squares KPI tiles; the widget cards are squared by the widget style', () => {
		expect(block('body')).toMatch(/--cn-kpi-radius: 0px;/)
		// The widget cards are square through the shared
		// --thematiq-widget-card-square rule (widgetCardSquare.spec.js).
		expect(sheet).toMatch(/--thematiq-widget-card-square:\s*1;/)
	})

	it('keeps the controls at the set token, 4px', () => {
		expect(read('css/tokens/kvk.css')).toMatch(/--nldesign-border-radius: 4px;/)
	})

	it('sets radii only, no colour', () => {
		expect(sheet.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(
			/#[0-9a-f]{3,8}\b|rgba?\(/i,
		)
	})
})

describe('the other sets', () => {
	const shared = (dir) =>
		fs
			.readdirSync(path.join(ROOT, dir), { recursive: true })
			.filter((file) => String(file).endsWith('.css'))
			.map((file) => path.join(dir, String(file)))

	// @spec openspec/specs/token-sets/spec.md#scenario-other-sets-keep-their-corners
	// @spec openspec/specs/token-sets/spec.md#scenario-zuiddrecht-keeps-its-corners
	it('keep their corners: no shared sheet names the corners KVK sets', () => {
		const sheets = [
			...shared('css/systems'),
			...fs
				.readdirSync(path.join(ROOT, 'css'))
				.filter((file) => file.endsWith('.css'))
				.map((file) => `css/${file}`),
		].filter(
			// Loaded only by a set that names surface_corners: square; KVK does not.
			(file) => file !== 'css/surface-corners-square.css',
		)
		const offenders = sheets.filter((file) =>
			/--cn-board-control-radius\s*:|--cn-kpi-radius\s*:|--cn-detail-header-card-radius\s*:/.test(
				read(file),
			),
		)
		expect(offenders).toEqual([])
	})
})
