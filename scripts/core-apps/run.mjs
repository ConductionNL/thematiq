#!/usr/bin/env node
/**
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * `npm run test:core-apps -- --base-url URL --set ID [--user U] [--password P] [--read-only] [--occ 'docker exec -u www-data NAME php occ'] [--sets a,b,c] [--scheme light|dark]`
 *
 * Turns the flags into the CORE_APPS_* variables the spec reads, then runs
 * playwright.core-apps.config.ts. The flags exist so a run names its target
 * explicitly; there is no default URL.
 */
/* global process, console */
import { spawnSync } from 'node:child_process'

const args = process.argv.slice(2)
const env = { ...process.env }
const rest = []
const map = {
	'--base-url': 'CORE_APPS_BASE_URL',
	'--set': 'CORE_APPS_SETS',
	'--sets': 'CORE_APPS_SETS',
	'--user': 'CORE_APPS_USER',
	'--password': 'CORE_APPS_PASSWORD',
	'--occ': 'CORE_APPS_OCC',
	'--scheme': 'CORE_APPS_SCHEME',
}
for (let i = 0; i < args.length; i++) {
	const a = args[i]
	if (a === '--read-only') {
		env.CORE_APPS_READ_ONLY = '1'
	} else if (map[a]) {
		env[map[a]] = args[++i]
	} else {
		rest.push(a)
	}
}
if (!env.CORE_APPS_BASE_URL) {
	console.error('test:core-apps needs --base-url (for example http://localhost:8810).')
	process.exit(2)
}
const r = spawnSync('npx', ['playwright', 'test', '-c', 'playwright.core-apps.config.ts', '--trace', 'off', ...rest], { stdio: 'inherit', env })
process.exit(r.status ?? 1)
