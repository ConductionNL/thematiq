/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The scope layer in css/component-scopes.css: how a component token reaches
 * only its own component and falls back to the captured brand global.
 *
 * @spec openspec/specs/component-tokens/spec.md
 */

import { describe, it, expect } from 'vitest'
import * as fs from 'fs'
import * as path from 'path'

const ROOT = path.resolve(__dirname, '../..')
const css = fs
	.readFileSync(path.join(ROOT, 'css/component-scopes.css'), 'utf8')
	.replace(/\/\*[\s\S]*?\*\//g, '')

/** Every `selectors { declarations }` rule, as { selectors, decls: {name: value} }. */
function rules() {
	const out = []
	for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
		const decls = {}
		for (const d of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
			decls[d[1]] = d[2].replace(/\s+/g, ' ').trim()
		}
		out.push({ selectors: m[1].trim(), decls })
	}
	return out
}

const all = rules()
const captureBlock = all.find((r) =>
	Object.keys(r.decls).some((n) => n.startsWith('--thematiq-global-')),
)

describe('component scopes: the capture avoids the cycle', () => {
	it('declares each capture as a copy of the global it names', () => {
		expect(captureBlock).toBeTruthy()
		const entries = Object.entries(captureBlock.decls).filter(([n]) =>
			n.startsWith('--thematiq-global-'),
		)
		expect(entries.length).toBeGreaterThan(10)
		for (const [name, value] of entries) {
			const global = '--' + name.slice('--thematiq-global-'.length)
			expect(value, name).toContain(`var(${global})`)
		}
	})

	it('has no scope rule that reads the global it redeclares', () => {
		const selfRef = []
		for (const r of all) {
			if (r === captureBlock) continue
			for (const [name, value] of Object.entries(r.decls)) {
				if (name.startsWith('--thematiq-')) continue
				if (new RegExp(`var\\(\\s*${name}\\s*[,)]`).test(value)) {
					selfRef.push(`${r.selectors.split('\n')[0]} ${name}`)
				}
			}
		}
		expect(selfRef).toEqual([])
	})

	it('falls back to the capture, never to the global itself', () => {
		for (const r of all) {
			if (r === captureBlock) continue
			for (const [name, value] of Object.entries(r.decls)) {
				if (!/^--(color|border-radius|font)-/.test(name)) continue
				expect(value, `${r.selectors.split('\n')[0]} ${name}`).toContain(
					`var(--thematiq-global-${name.slice(2)})`,
				)
			}
		}
	})
})

describe('component scopes: one global, moved per component', () => {
	const ruleFor = (token) =>
		all.find(
			(r) =>
				r !== captureBlock
				&& r.decls['--color-primary-element']
				&& new RegExp(`^var\\(\\s*${token}\\s*,`).test(
					r.decls['--color-primary-element'],
				),
		)

	it('gives the login button its own rule for the primary colour', () => {
		const login = ruleFor('--nldesign-component-login-button-background-color')
		expect(login).toBeTruthy()
		expect(login.selectors).toContain('#body-login')
	})

	it('keeps the login token out of every rule outside the login scope', () => {
		const strays = all.filter(
			(r) =>
				r !== captureBlock
				&& !r.selectors.includes('login-button')
				&& Object.entries(r.decls).some(
					([n, v]) =>
						n === '--color-primary-element'
						&& v.includes(
							'--nldesign-component-login-button-background-color',
						),
				),
		)
		expect(strays.map((r) => r.selectors)).toEqual([])
	})

	it('does not put the primary-button token on the login scope colour', () => {
		const login = ruleFor('--nldesign-component-login-button-background-color')
		expect(login.decls['--color-primary-element']).not.toContain(
			'--nldesign-component-button-primary-action-background-color',
		)
	})
})

describe('component scopes: an unset token falls through to the brand value', () => {
	it('ends every scoped global in the capture when its token is unset', () => {
		for (const r of all) {
			if (r === captureBlock) continue
			for (const [name, value] of Object.entries(r.decls)) {
				if (!/^--(color|border-radius|font)-/.test(name)) continue
				const m = value.match(
					/^(var\(\s*--nldesign-component-[\w-]+,.*)?var\(--thematiq-global-[\w-]+\)[\s)]*$/,
				)
				expect(
					m,
					`${r.selectors.split('\n')[0]} ${name}: ${value}`,
				).toBeTruthy()
			}
		}
	})

	it('declares no component token in the scope layer', () => {
		for (const r of all) {
			if (r === captureBlock) continue
			for (const [name, value] of Object.entries(r.decls)) {
				if (!name.startsWith('--nldesign-component-')) continue
				// An alias redirect reads the token and falls back to an alias, never a literal.
				expect(value, name).toMatch(/^var\(/)
			}
		}
	})
})
