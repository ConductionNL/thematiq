// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * The admin page picks the token set from a native `<select>`, one option per
 * available set showing its name, with the active set pre-selected
 * (openspec/specs/token-set-dropdown, "Dropdown renders with all token sets").
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const TEMPLATE = fs.readFileSync(
	path.join(ROOT, 'templates/settings/admin.php'),
	'utf8',
)
const SELECT =
	/<select id="nldesign-token-set-select"[^>]*>([\s\S]*?)<\/select>/.exec(TEMPLATE)

describe('the token set dropdown', () => {
	it('is a native select, so the browser filters it as the admin types', () => {
		expect(SELECT).not.toBeNull()
		expect(SELECT[0]).not.toMatch(/role="(listbox|combobox)"/)
	})

	it('lists one option per available token set, showing its name', () => {
		const body = SELECT[1]
		expect(body).toMatch(
			/<\?php foreach \(\$_\['tokenSets'\] as \$tokenSet\): \?>/,
		)
		expect(body).toMatch(/<option value="<\?php p\(\$tokenSet\['id'\]\); \?>"/)
		expect(body).toMatch(/<\?php p\(\$tokenSet\['name'\]\); \?>\s*<\/option>/)
	})

	it('pre-selects the active token set', () => {
		expect(SELECT[1]).toMatch(
			/<\?php if \(\$_\['currentTokenSet'\] === \$tokenSet\['id'\]\): \?>selected<\?php endif; \?>/,
		)
	})

	it('lists every available set, however many there are, with no cap and no script-built options', () => {
		const body = SELECT[1]
		expect(body).not.toMatch(/array_slice|array_chunk|limit|break|LIMIT/i)
		expect(body).not.toMatch(/<script|\.innerHTML|createElement/)
		expect(body.match(/\bforeach\b/g)).toHaveLength(1)
	})
})
