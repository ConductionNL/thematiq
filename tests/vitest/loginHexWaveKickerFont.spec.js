/**
 * The sign-in kickers of conduction-new (board conduction/LoginHexWave) are
 * set in IBM Plex Mono 500: the face ships with the nldesign design system's
 * font sheet, so the kicker never falls back to the system monospace.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/archive/2026-12-26-login-hex-wave/tasks.md
 */

import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../..', file), 'utf8')

describe('the hex-wave sign-in kicker font', () => {
	it('names IBM Plex Mono at a weight the nldesign font sheet serves', () => {
		const overrides = read('css/token-overrides/conduction-new.css')
		const kicker = overrides.match(
			/font-family: var\(--conduction-font-mono, 'IBM Plex Mono', monospace\);\s*font-weight: (\d+);/,
		)
		expect(kicker).not.toBeNull()

		const set = JSON.parse(read('token-sets.json')).find(
			(entry) => entry && entry.id === 'conduction-new',
		)
		const system = JSON.parse(read('design-systems.json')).find(
			(entry) => entry.id === set.design_system,
		)
		expect(system.stylesheets).toContain('systems/nldesign/fonts')

		const sheet = read('css/systems/nldesign/fonts.css')
		const face = new RegExp(
			`font-family: 'IBM Plex Mono';[^}]*url\\('(fonts/[^']+)'\\)[^}]*font-weight: ${kicker[1]};`,
		).exec(sheet)
		expect(face).not.toBeNull()
		expect(
			fs.existsSync(
				path.resolve(__dirname, '../../css/systems/nldesign', face[1]),
			),
		).toBe(true)
	})
})
