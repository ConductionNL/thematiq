/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The sets that square their widget cards also square launchpad's loading
 * cards (launchpad `--lp-first-paint-card-*`), so the loading page looks
 * like the loaded one; no other set names the options.
 *
 * @spec openspec/specs/token-sets/spec.md
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const SETS = path.join(ROOT, 'css/token-overrides')

describe('launchpad loading card options', () => {
	// @spec openspec/specs/token-sets/spec.md#scenario-the-kvk-set
	it('kvk draws its loading cards square with the orange top line', () => {
		const kvk = read('css/token-overrides/kvk.css')
		expect(kvk).toContain('--lp-first-paint-card-radius: 0px;')
		expect(kvk).toContain(
			'--lp-first-paint-card-accent: 4px solid var(--kvk-basis-color-highlight-border-default);',
		)
	})

	it('rijkshuisstijl draws its loading cards square', () => {
		expect(read('css/token-overrides/rijkshuisstijl.css')).toContain(
			'--lp-first-paint-card-radius: 0px;',
		)
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-the-baarn-set
	it('baarn draws its loading cards square, as its loaded widget cards', () => {
		const baarn = read('css/token-overrides/baarn.css')
		expect(baarn).toContain('--lp-first-paint-card-radius: 0px;')
		expect(baarn).not.toContain('--lp-first-paint-card-accent')
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-the-kvk-set
	it('kvk and rijkshuisstijl hold the loading page in their 1280px start page column, 10px between cards', () => {
		for (const set of ['kvk', 'rijkshuisstijl']) {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css, set).toContain('--lp-first-paint-column-width: 1280px;')
			expect(css, set).toContain('--lp-first-paint-item-margin: 10px;')
			expect(css, set).toContain('--thematiq-launchpad-column-fixed: 1;')
			expect(css, set).toContain('--thematiq-launchpad-item-margin: 10px;')
		}
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-the-zuiddrecht-set
	it('no other set names the column options', () => {
		const others = fs
			.readdirSync(SETS)
			.filter(
				(f) =>
					f.endsWith('.css')
					&& !['kvk.css', 'rijkshuisstijl.css'].includes(f),
			)
		for (const file of others) {
			const css = read(`css/token-overrides/${file}`)
			expect(css, file).not.toContain('--lp-first-paint-column-')
			expect(css, file).not.toContain('--lp-first-paint-item-')
		}
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-the-zuiddrecht-set
	it('no other set names the options', () => {
		const others = fs
			.readdirSync(SETS)
			.filter(
				(f) =>
					f.endsWith('.css')
					&& !['kvk.css', 'rijkshuisstijl.css', 'baarn.css'].includes(f),
			)
		for (const file of others) {
			expect(read(`css/token-overrides/${file}`), file).not.toContain(
				'--lp-first-paint-card-',
			)
		}
	})
})
