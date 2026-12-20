/**
 * La Frankendesk list tables follow board v2 (.f-th, .f-td): the head 12px
 * bold in the text colour with no fill, on a 1px field-edge line, padded
 * 10px 14px; cells padded 12px 14px under a 1px hover-grey rule.
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const sheet = readFileSync(
	resolve(__dirname, '../../css/token-overrides/frankendesk.css'),
	'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '')

function rule(selector) {
	const found = [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(
		([, raw]) => raw.replace(/\s+/g, ' ').trim() === selector,
	)
	expect(found, selector).toBeDefined()
	return Object.fromEntries(
		found[2]
			.split(';')
			.map((d) => d.trim())
			.filter(Boolean)
			.map((d) => {
				const i = d.indexOf(':')
				return [
					d.slice(0, i).trim(),
					d
						.slice(i + 1)
						.replace(/!important/, '')
						.trim(),
				]
			}),
	)
}

describe('frankendesk: the table head and cells follow the board', () => {
	it('draws the head 12px bold in the text colour, no fill, on the field edge', () => {
		const head = rule('#content #app-content-vue .cn-data-table thead th')
		expect(head['font-size']).toBe('12px')
		expect(head['font-weight']).toBe('700')
		expect(head.color).toBe('var(--frankendesk-workplace-text)')
		expect(head['background-color']).toBe('transparent')
		expect(head['border-bottom']).toBe(
			'1px solid var(--frankendesk-workplace-field-edge)',
		)
		expect(head.padding).toBe('10px 14px')
	})

	it('pads the cells 12px 14px under a hover-grey rule', () => {
		const cell = rule('#content #app-content-vue .cn-data-table tbody td')
		expect(cell.padding).toBe('12px 14px')
		expect(cell['border-bottom']).toBe(
			'1px solid var(--frankendesk-workplace-hover)',
		)
	})
})
