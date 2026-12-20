/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The example municipality set is generated from scripts/brands/example-gemeente.json:
 * two runs of the generator over the same brand file write the same bytes, and
 * the result is one flat :root block (a second block escapes the portal scoping).
 * The generator runs in a temporary copy of the parts it reads, so the checkout
 * (and the vitest files that read the committed sheet in parallel) is never written.
 *
 * @spec openspec/specs/token-sets/spec.md#requirement-an-example-municipality-set-ships-beside-the-example-school-sets
 */
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const workDir = mkdtempSync(join(tmpdir(), 'thematiq-example-gemeente-'))
for (const part of [
	'scripts',
	'css',
	'token-sets.json',
	join('js', 'lib'),
	join('tests', 'Unit', 'fixtures', 'converter'),
]) {
	cpSync(join(repoRoot, part), join(workDir, part), { recursive: true })
}
symlinkSync(join(repoRoot, 'node_modules'), join(workDir, 'node_modules'), 'dir')
const sheetPath = join(workDir, 'css', 'tokens', 'example-gemeente.css')

function generate() {
	execFileSync(
		process.execPath,
		[join(workDir, 'scripts', 'generate-brand-set.mjs'), 'example-gemeente'],
		{ cwd: workDir, stdio: 'pipe' },
	)
	return readFileSync(sheetPath, 'utf8')
}

describe('example-gemeente generation', () => {
	afterAll(() => {
		rmSync(workDir, { recursive: true, force: true })
	})

	const first = generate()
	const second = generate()

	it('writes byte-identical output on two runs', () => {
		expect(second).toBe(first)
	})

	it('holds exactly one flat :root block', () => {
		const code = first.replace(/\/\*[\s\S]*?\*\//g, '')
		expect(code.match(/\{/g)).toHaveLength(1)
		expect(code.match(/\}/g)).toHaveLength(1)
		expect(code.trim()).toMatch(/^:root\s*\{[^{}]*\}$/)
	})
})
