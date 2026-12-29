/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The app answers to one id, `thematiq`: the appinfo id and namespace carry
 * it, and no occ command is registered under the old `nldesign` name.
 *
 * @spec openspec/specs/app-identity/spec.md#requirement-the-old-app-id-is-not-aliased
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const info = fs.readFileSync(path.join(root, 'appinfo/info.xml'), 'utf8')
const commandDir = path.join(root, 'lib/Command')

const commandNames = fs
	.readdirSync(commandDir)
	.filter((file) => file.endsWith('.php'))
	.flatMap((file) => {
		const source = fs.readFileSync(path.join(commandDir, file), 'utf8')
		return [...source.matchAll(/setName\(\s*(?:name:\s*)?'([^']+)'/g)].map(
			(m) => m[1],
		)
	})

describe('app identity', () => {
	it('registers the app under the thematiq id and namespace', () => {
		expect(info).toMatch(/<id>thematiq<\/id>/)
		expect(info).toMatch(/<namespace>Thematiq<\/namespace>/)
	})

	it('registers no second app id', () => {
		expect(info.match(/<id>[^<]+<\/id>/g)).toEqual(['<id>thematiq</id>'])
	})

	it('finds occ commands to check', () => {
		expect(commandNames.length).toBeGreaterThan(0)
	})

	it('names no occ command nldesign or nldesign:*', () => {
		const stale = commandNames.filter(
			(name) => name === 'nldesign' || name.startsWith('nldesign:'),
		)
		expect(stale).toEqual([])
	})

	it('puts every occ command under the thematiq: prefix', () => {
		const other = commandNames.filter((name) => !name.startsWith('thematiq:'))
		expect(other).toEqual([])
	})
})
