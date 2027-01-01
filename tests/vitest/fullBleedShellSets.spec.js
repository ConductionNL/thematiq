/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * baarn, kvk and zuiddrecht draw the page edge to edge through the shared
 * full-bleed shell (`"shell": "full-bleed"` in token-sets.json, which loads
 * css/shell-full-bleed.css before the set's overrides). Their override files
 * no longer copy its body margin, radius and height (thematiq#3742).
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../' + file), 'utf8')

const sets = JSON.parse(read('token-sets.json'))
const shell = (id) => sets.find((s) => s.id === id)?.shell

const SHELL_PROPS = [
	'--body-container-margin',
	'--body-container-radius',
	'--body-height',
]

describe.each(['baarn', 'kvk', 'zuiddrecht'])('%s on the full-bleed shell', (id) => {
	it('opts into the shared full-bleed shell', () => {
		expect(shell(id)).toBe('full-bleed')
	})

	it('no longer copies the shell body tokens', () => {
		const found = []
		postcss.parse(read(`css/token-overrides/${id}.css`)).walkDecls((d) => {
			if (SHELL_PROPS.includes(d.prop)) {
				found.push(d.prop)
			}
		})
		expect(found).toEqual([])
	})
})
