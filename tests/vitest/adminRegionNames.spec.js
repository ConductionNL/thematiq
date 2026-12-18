/**
 * Every named region on the admin page has a name of its own.
 *
 * A `role="region"` with a name is a landmark, and a screen reader lists
 * landmarks by name, so two with the same name cannot be told apart (axe's
 * `landmark-unique`, a best-practice rule the WCAG-tagged axe run does not
 * include).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec exclude A guard on template markup, not a behaviour a spec scenario names.
 */

import { describe, expect, it } from 'vitest'
import * as fs from 'fs'
import * as path from 'path'

const TEMPLATE = path.resolve(__dirname, '../../templates/settings/admin.php')

/**
 * The aria-label of every opening tag with `role="region"`.
 *
 * @param {string} source The template.
 * @return {string[]} The labels, as written in the template.
 */
function regionLabels(source) {
	// A tag runs to the first `>` outside `<?php … ?>`, since a label is often printed by PHP.
	return [...source.matchAll(/<[a-z]+\b(?:<\?php[\s\S]*?\?>|[^>])*?>/g)]
		.filter((match) => match[0].includes('role="region"'))
		.map((match) => match[0].match(/aria-label="([^"]*)"/))
		.filter((label) => label !== null)
		.map((label) => label[1])
}

describe('the admin page regions', () => {
	it('gives every named region its own name', () => {
		const labels = regionLabels(fs.readFileSync(TEMPLATE, 'utf8'))
		const repeated = labels.filter(
			(label, index) => labels.indexOf(label) !== index,
		)

		expect(labels.length).toBeGreaterThan(0)
		expect(repeated).toEqual([])
	})

	it('names the two occ commands of the email template apart', () => {
		const labels = regionLabels(fs.readFileSync(TEMPLATE, 'utf8'))

		expect(labels).toContain(
			"<?php p($l->t('occ command to enable the email template')); ?>",
		)
		expect(labels).toContain(
			"<?php p($l->t('occ command to disable the email template')); ?>",
		)
	})
})
