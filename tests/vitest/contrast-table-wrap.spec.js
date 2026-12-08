/**
 * The contrast table fits its card (#2595): it drops the log table's minimum
 * width, and its cells may wrap although Nextcloud's server.css sets every
 * table nowrap, at every width, not only in a narrow card.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(
	resolve(__dirname, '../../css/admin-panels.css'),
	'utf8',
).replace(/\s+/g, ' ')

describe('contrast table', () => {
	it('drops the log table minimum width', () => {
		expect(css).toContain(
			'#nldesign-settings .thematiq-panel .thematiq-contrast-panel__table { min-width: 0; }',
		)
	})

	it('lets its cells wrap outside the narrow-card container query', () => {
		const rule =
			'#nldesign-settings .thematiq-panel .thematiq-contrast-panel__table :is(th, td) { white-space: normal; }'
		const at = css.indexOf(rule)
		expect(at).toBeGreaterThan(-1)
		expect(css.lastIndexOf('@container', at)).toBe(-1)
	})
})
