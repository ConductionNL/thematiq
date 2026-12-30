/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The drift check of the Nextcloud variable inventory: a hand edit of the
 * committed file fails `--check` and names the first differing line.
 *
 * The extractor runs on a small fixture of Nextcloud sources, copied into a
 * temporary tree so the real scripts/mapping file is never touched.
 *
 * @spec openspec/specs/nextcloud-variable-inventory/spec.md#scenario-a-hand-edit-is-caught
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import {
	cpSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = join(__dirname, '..', '..')
const THEMES = ['default', 'dark', 'light-highcontrast', 'dark-highcontrast']

let tree
let sources
let cn
let committed

const extract = (...flags) =>
	spawnSync(
		process.execPath,
		[
			join(tree, 'scripts/inventory/extract-nextcloud-variables.mjs'),
			'--sources',
			sources,
			'--cn',
			cn,
			...flags,
		],
		{ encoding: 'utf8' },
	)

beforeAll(() => {
	tree = mkdtempSync(join(tmpdir(), 'thematiq-inventory-'))
	cpSync(join(ROOT, 'scripts/inventory'), join(tree, 'scripts/inventory'), {
		recursive: true,
	})
	mkdirSync(join(tree, 'scripts/mapping'), { recursive: true })

	sources = join(tree, 'sources')
	mkdirSync(join(sources, 'theming'), { recursive: true })
	mkdirSync(join(sources, 'nc'), { recursive: true })
	writeFileSync(
		join(sources, 'meta.json'),
		JSON.stringify({ nextcloud: '99.0.0' }),
	)
	for (const t of THEMES)
		writeFileSync(
			join(sources, 'theming', `${t}.css`),
			':root {\n\t--color-main-background: #ffffff;\n\t--color-primary-element: #00679e;\n}\n',
		)
	writeFileSync(
		join(sources, 'nc', 'core.css'),
		'.header { background: var(--color-main-background); }\n',
	)

	cn = join(tree, 'cn')
	mkdirSync(join(cn, 'dist'), { recursive: true })
	writeFileSync(join(cn, 'package.json'), JSON.stringify({ version: '9.9.9' }))
	writeFileSync(join(cn, 'dist', 'lib.css'), '.cn-card { --cn-card-gap: 8px; }\n')

	const written = extract()
	expect(written.status).toBe(0)
	committed = readFileSync(
		join(tree, 'scripts/mapping/nextcloud-variables.json'),
		'utf8',
	)
})

afterAll(() => {
	rmSync(tree, { recursive: true, force: true })
})

describe('the inventory drift check', () => {
	it('passes while the committed file is what the extractor writes', () => {
		const run = extract('--check')
		expect(run.status).toBe(0)
		expect(run.stdout).toContain('matches a fresh extraction')
	})

	it('fails on a hand edit and reports the first differing entry', () => {
		const lines = committed.split('\n')
		const at = lines.findIndex((l) => l.includes('#00679e'))
		expect(at).toBeGreaterThan(0)
		const edited = lines
			.map((l, i) => (i === at ? l.replace('#00679e', '#ff0000') : l))
			.join('\n')
		writeFileSync(join(tree, 'scripts/mapping/nextcloud-variables.json'), edited)

		const run = extract('--check')

		expect(run.status).toBe(1)
		expect(run.stderr).toContain(
			`differs from a fresh extraction at line ${at + 1}`,
		)
		expect(run.stderr).toContain('committed:')
		expect(run.stderr).toContain('#ff0000')
		expect(run.stderr).toContain('extracted:')
		expect(run.stderr).toContain('#00679e')
	})
})
