/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The gallery panel of the admin page says which hosts the app contacts and
 * that both contacts are off by default, and nothing on the page claims the
 * app makes a single outbound request. Read from the template the page is
 * rendered from, so a reworded string or a dropped host fails here.
 *
 * @spec openspec/specs/upstream-freshness/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const TEMPLATE = fs.readFileSync(
	path.join(ROOT, 'templates/settings/admin.php'),
	'utf8',
)

/** The template between an element's opening tag (found by its id) and its closing tag. */
function block(id, tag) {
	const start = TEMPLATE.indexOf('id="' + id + '"')
	expect(start, id).toBeGreaterThan(-1)
	const open = TEMPLATE.lastIndexOf('<' + tag, start)
	const end = TEMPLATE.indexOf('</' + tag + '>', start)
	return TEMPLATE.slice(open, end)
}

/** The panel holding both blocks and the explanation beside them. */
function panel() {
	const start = TEMPLATE.indexOf('data-thematiq-panel="gallery"')
	expect(start).toBeGreaterThan(-1)
	const open = TEMPLATE.lastIndexOf('<section', start)
	const next = TEMPLATE.indexOf('data-thematiq-panel=', start + 1)
	return TEMPLATE.slice(open, next === -1 ? undefined : next)
}

describe('the hosts the app contacts', () => {
	it('names api.github.com in the upstream updates block and says it is off by default', () => {
		const upstream = block('nldesign-upstream-freshness', 'section')
		expect(upstream).toContain('api.github.com')
		expect(upstream).toContain('Off by default.')
	})

	it('says the gallery block is off by default and names its host beside it', () => {
		expect(block('nldesign-gallery', 'section')).toContain('Off by default.')
		const outside = block('thematiq-gallery-outside-title', 'section')
		expect(outside).toContain('raw.githubusercontent.com')
		expect(outside).toContain('api.github.com')
		expect(outside).toContain('Both are off by default.')
		expect(panel()).toContain(outside)
	})

	it('claims a single outbound request nowhere on the page', () => {
		expect(TEMPLATE).not.toMatch(
			/(single|one|only one) (outbound |outgoing |external )?(request|call|connection)/i,
		)
	})
})
