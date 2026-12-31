/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk's chips and widget cards are drawn by its own two files only
 * (css/tokens/frankendesk.css and css/token-overrides/frankendesk.css). The
 * server loads a set's files for the members of the active set's chain
 * (TokenSetLayers), so another set keeps its looks as long as no other set
 * has frankendesk in its chain and no stylesheet every set loads reads a
 * frankendesk token or names a frankendesk selector.
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-the-board-looks-chips
 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-the-board-look-chip
 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-widget-cards
 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-are-unchanged
 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-brand-block
 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-header
 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-bar
 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-look
 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-navigation
 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-navigation-la-frankendesk-navigation-insets-follow-the-sidebar-board
 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-navigation-la-frankendesk-navigation-spacing-follows-the-sidebar-board
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8')

const sets = JSON.parse(read('token-sets.json'))
const byId = Object.fromEntries(sets.map((set) => [set.id, set]))

/** The chain of a set: itself, then every set it extends, nearest first. */
const chain = (id) => {
	const out = []
	let current = id
	while (current !== undefined && current !== null && !out.includes(current)) {
		out.push(current)
		current = byId[current]?.extends
	}
	return out
}

/** Every stylesheet under css/ that is not a token set's own file. */
const sharedSheets = () => {
	const out = []
	const walk = (dir) => {
		for (const entry of fs.readdirSync(path.join(ROOT, dir), {
			withFileTypes: true,
		})) {
			const rel = path.join(dir, entry.name)
			if (entry.isDirectory()) {
				if (
					rel !== path.join('css', 'tokens')
					&& rel !== path.join('css', 'token-overrides')
				) {
					walk(rel)
				}
			} else if (entry.name.endsWith('.css')) {
				out.push(rel)
			}
		}
	}
	walk('css')
	return out
}

/** The selectors and declarations of a stylesheet that mention frankendesk, comments left out. */
const frankendeskMentions = (file) => {
	const found = []
	postcss.parse(read(file)).walk((node) => {
		if (node.type === 'rule' && /frankendesk/i.test(node.selector)) {
			found.push(node.selector)
		} else if (
			node.type === 'decl'
			&& /frankendesk/i.test(`${node.prop}: ${node.value}`)
		) {
			found.push(`${node.prop}: ${node.value}`)
		} else if (node.type === 'atrule' && /frankendesk/i.test(node.params)) {
			found.push(`@${node.name} ${node.params}`)
		}
	})
	return found
}

describe('La Frankendesk leaves the other sets alone', () => {
	it('is in the chain of no other set, so its override file loads only when it is applied', () => {
		const others = sets.filter((set) => set.id !== 'frankendesk')
		expect(others.length).toBeGreaterThan(0)
		const leaking = others
			.filter((set) => chain(set.id).includes('frankendesk'))
			.map((set) => set.id)
		expect(leaking).toEqual([])
	})

	it('keeps its chip and widget-card rules in its own override file', () => {
		const own = postcss.parse(read('css/token-overrides/frankendesk.css'))
		const selectors = []
		own.walkRules((rule) => selectors.push(rule.selector))
		expect(selectors.some((s) => s.includes('.cn-widget-wrapper'))).toBe(true)

		const chipColours = []
		own.walkDecls(/^(background-color|color)$/, (d) => {
			if (d.value.includes('--frankendesk-workplace-chip')) {
				chipColours.push(d.value)
			}
		})
		expect(chipColours.length).toBeGreaterThan(0)
	})

	it('is read by no stylesheet that every set loads', () => {
		const sheets = sharedSheets()
		expect(sheets.length).toBeGreaterThan(0)
		const mentions = Object.fromEntries(
			sheets
				.map((file) => [file, frankendeskMentions(file)])
				.filter(([, found]) => found.length > 0),
		)
		expect(mentions).toEqual({})
	})
})
