/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A disabled app serves no icon URLs, and the integration documentation says
 * so: a consumer app is told the URLs resolve only while thematiq is enabled,
 * and to ship a fallback icon or declare a dependency on the app.
 *
 * @spec openspec/specs/icon-assets/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const DOC = fs.readFileSync(
	path.resolve(__dirname, '../../docs/reference/icons.md'),
	'utf8',
)

/** The section under a level 2 heading, up to the next one. */
function section(title) {
	const start = DOC.indexOf('\n## ' + title + '\n')
	expect(start, title).toBeGreaterThan(-1)
	const end = DOC.indexOf('\n## ', start + 1)
	return DOC.slice(start, end === -1 ? undefined : end).replace(/\s+/g, ' ')
}

describe('icon URLs of a disabled app', () => {
	it('tells consumers the URLs resolve only while thematiq is installed and enabled', () => {
		expect(section('Availability and fallbacks')).toMatch(
			/only resolve while the thematiq app is installed \*\*and enabled\*\*/,
		)
	})

	it('tells consumers to ship a fallback icon or declare a dependency on thematiq', () => {
		expect(section('Availability and fallbacks')).toMatch(
			/Consumers MUST either ship a fallback icon or declare a dependency on `thematiq`/,
		)
	})
})
