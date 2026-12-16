/**
 * @vitest-environment jsdom
 *
 * The animated hex grid behind the login page (src/loginHexWave.js): it reads `hexWave` from the
 * login copy and hands it to nextcloud-vue's mountHexWave, behind everything on the page.
 * nextcloud-vue is mocked: its own suite covers the grid.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-hex-wave/specs/login-hex-wave/spec.md
 */

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

const mountHexWave = vi.fn(() => ({ update() {}, destroy() {} }))
const isolate = vi.fn(() => ({ restore() {} }))
vi.mock('@conduction/nextcloud-vue/src/utils/hexWave.js', () => ({
	mountHexWave,
	isolate,
}))
vi.mock('@conduction/nextcloud-vue/src/css/hex-wave.css', () => ({
	default: '.cn-hw{}',
}))

let mod

beforeAll(async () => {
	window.__THEMATIQ_LOGIN_HEXWAVE_TEST__ = true
	mod = await import('../../src/loginHexWave.js')
})

afterEach(() => {
	document.body.innerHTML = ''
	document.head.innerHTML = ''
	mountHexWave.mockClear()
})

const win = (copy) => ({ OCP: { InitialState: { loadState: () => copy } } })

describe('readBlock', () => {
	it('reads hexWave from the login copy', () => {
		expect(mod.readBlock(win({ hexWave: { originX: '20%' } }))).toEqual({
			originX: '20%',
		})
	})

	it('is null without a block, without the state, or when it throws', () => {
		expect(mod.readBlock(win({ title: 'x' }))).toBeNull()
		expect(mod.readBlock({})).toBeNull()
		expect(
			mod.readBlock({
				OCP: {
					InitialState: {
						loadState: () => {
							throw new Error('no')
						},
					},
				},
			}),
		).toBeNull()
	})
})

describe('emblemUrl', () => {
	it('puts the path under the app web root', () => {
		expect(
			mod.emblemUrl('img/logos/e.svg', {
				appswebroots: { thematiq: '/custom_apps/thematiq' },
			}),
		).toBe('/custom_apps/thematiq/img/logos/e.svg')
		expect(mod.emblemUrl('img/e.svg', { webroot: '/nc' })).toBe(
			'/nc/apps/thematiq/img/e.svg',
		)
		expect(mod.emblemUrl('', {})).toBe('')
	})
})

describe('drawHexWave', () => {
	it('draws one ground behind the page, with the stylesheet, and mounts the grid in it', () => {
		document.body.innerHTML = '<main id="content">form</main>'
		const handle = mod.drawHexWave({
			originX: 300,
			originY: '18%',
			cell: 40,
			emblem: 'img/logos/e.svg',
		})
		expect(handle).not.toBeNull()
		const ground = document.getElementById(mod.GROUND)
		expect(document.body.firstElementChild).toBe(ground)
		expect(ground.getAttribute('aria-hidden')).toBe('true')
		expect(ground.style.position).toBe('fixed')
		expect(ground.style.zIndex).toBe('-1')
		expect(document.getElementById(`${mod.GROUND}-style`).textContent).toBe(
			'.cn-hw{}',
		)
		expect(isolate).toHaveBeenCalledWith(document.body)
		expect(mountHexWave).toHaveBeenCalledWith(
			ground,
			expect.objectContaining({ originX: 300, originY: '18%', cell: 40 }),
		)
		expect(mountHexWave.mock.calls[0][1].emblem).toMatch(/\/img\/logos\/e\.svg$/)
	})

	it('draws nothing without a block, and only once', () => {
		expect(mod.drawHexWave(null)).toBeNull()
		mod.drawHexWave({})
		expect(mod.drawHexWave({})).toBeNull()
		expect(mountHexWave).toHaveBeenCalledTimes(1)
	})
})

describe('originFor', () => {
	const block = { originX: 100, originY: 84, originXNarrow: 48, originYNarrow: 52 }

	it('takes the narrow pair under 720px, and the wide one otherwise', () => {
		expect(mod.originFor(block, true)).toEqual({ originX: 48, originY: 52 })
		expect(mod.originFor(block, false)).toEqual({ originX: 100, originY: 84 })
	})

	it('falls back to the wide pair, then to the defaults', () => {
		expect(mod.originFor({ originX: 10, originY: 20 }, true)).toEqual({
			originX: 10,
			originY: 20,
		})
		expect(mod.originFor({}, false)).toEqual({ originX: '20%', originY: '18%' })
	})
})
