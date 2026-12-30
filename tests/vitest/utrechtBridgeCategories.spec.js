/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The bridge reads a `--utrecht-*` token for every component category the
 * css-architecture spec names (scenario "Component categories bridged").
 */
import { describe, expect, it } from 'vitest'
import fs from 'fs'
import path from 'path'

const bridge = fs
	.readFileSync(
		path.resolve(
			__dirname,
			'..',
			'..',
			'css/systems/nldesign/utrecht-bridge.css',
		),
		'utf8',
	)
	.replace(/\/\*[\s\S]*?\*\//g, '')

/** The `--utrecht-*` tokens the bridge reads, each one mapped to a `--nldesign-component-*` token. */
const declared = [...bridge.matchAll(/var\(\s*(--utrecht-[a-z0-9-]+)/g)].map(
	(match) => match[1],
)

const categories = {
	'button base': '--utrecht-button-',
	'button hover': '--utrecht-button-hover-',
	'button active': '--utrecht-button-active-',
	'button disabled': '--utrecht-button-disabled-',
	'button focus': '--utrecht-button-focus-',
	'button primary action': '--utrecht-button-primary-action-',
	'button secondary action': '--utrecht-button-secondary-action-',
	textbox: '--utrecht-textbox-',
	'form field': '--utrecht-form-',
	select: '--utrecht-select-',
	paragraph: '--utrecht-paragraph-',
	link: '--utrecht-link-',
	table: '--utrecht-table-',
	badge: '--utrecht-badge-',
	separator: '--utrecht-separator-',
	'ordered list': '--utrecht-ordered-list-',
	'unordered list': '--utrecht-unordered-list-',
	breadcrumb: '--utrecht-breadcrumb-',
	code: '--utrecht-code-',
}

describe('utrecht bridge component categories', () => {
	it.each(Object.entries(categories))('reads a token for %s', (_name, prefix) => {
		expect(declared.some((property) => property.startsWith(prefix))).toBe(true)
	})

	it.each([1, 2, 3, 4, 5, 6])('reads a token for heading %i', (level) => {
		expect(
			declared.some((property) =>
				property.startsWith(`--utrecht-heading-${level}-`),
			),
		).toBe(true)
	})
})
