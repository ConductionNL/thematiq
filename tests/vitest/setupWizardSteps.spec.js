/**
 * @vitest-environment jsdom
 *
 * What the setup wizard's steps draw (src/setupWizard.js): the welcome cards, the step count, the
 * house style and theme cells, the login preview and the done step's lines.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/first-time-setup/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mdiImageSyncOutline, mdiTrayArrowUp } from '@mdi/js'

vi.mock(
	'@conduction/nextcloud-vue/dist/esm/components/CnWizardDialog/CnWizardDialog.vue.js',
	() => ({ default: { name: 'CnWizardDialog', render: () => null } }),
)
vi.mock('@conduction/nextcloud-vue/dist/nextcloud-vue.css', () => ({}))
vi.mock('../../src/setupWizard.css', () => ({}))

/**
 * Every node of a vnode tree, depth first.
 *
 * @param {*} node The vnode, an array of them, or text.
 * @param {Array} [out] The nodes so far.
 * @return {Array<object>} The nodes.
 */
function nodes(node, out = []) {
	if (Array.isArray(node)) {
		node.forEach((child) => nodes(child, out))
	} else if (node && typeof node === 'object') {
		out.push(node)
		nodes(node.children, out)
	}
	return out
}

/**
 * Every text of a vnode tree, in order.
 *
 * @param {*} node The vnode.
 * @return {string[]} The texts.
 */
function texts(node) {
	if (node == null || typeof node === 'boolean') {
		return []
	}
	if (typeof node === 'string' || typeof node === 'number') {
		return [String(node)]
	}
	return [].concat(...[].concat(node.children || []).map(texts))
}

/**
 * The nodes that carry a class.
 *
 * @param {*} tree The vnode.
 * @param {string} name The class.
 * @return {Array<object>} The nodes.
 */
function withClass(tree, name) {
	return nodes(tree).filter((node) => {
		const cls = node.props && node.props.class
		return []
			.concat(cls || [])
			.join(' ')
			.split(' ')
			.includes(name)
	})
}

describe('the setup wizard steps', () => {
	beforeEach(() => {
		window.OC = {
			requestToken: 'token',
			generateUrl: (path) => '/index.php' + path,
			filePath: (app, dir, file) => '/apps/' + app + '/' + file,
		}
		window.thematiqSetupWizardManual = true
		vi.stubGlobal(
			'fetch',
			vi.fn(() =>
				Promise.resolve({
					ok: true,
					status: 200,
					json: () => Promise.resolve({}),
				}),
			),
		)
	})

	afterEach(() => {
		vi.unstubAllGlobals()
		delete window.OC
		delete window.thematiqSetupWizardManual
		document.body.removeAttribute('data-themes')
	})

	/**
	 * The wizard as a plain object over its methods and computed values.
	 *
	 * @param {object|null} [status] The setup status.
	 * @return {Promise<object>} The instance-like object.
	 */
	async function wizard(status = null) {
		const { SetupWizard } = await import('../../src/setupWizard.js')
		const vm = {
			...SetupWizard.methods,
			onClosed: vi.fn(),
			state: SetupWizard.setup({ status }).state,
			$refs: {},
		}
		Object.keys(SetupWizard.computed).forEach((key) => {
			Object.defineProperty(vm, key, {
				get: () => SetupWizard.computed[key].call(vm),
			})
		})
		vm.render = () => SetupWizard.render.call(vm)
		return vm
	}

	it('gives "Nextcloud follows" an image with sync arrows, not a database (#2494)', async () => {
		const vm = await wizard()
		const card = withClass(vm.welcome(), 'tq-setup__point').find((point) =>
			texts(point).includes('Nextcloud follows'),
		)
		const path = nodes(card).find((node) => node.type === 'path')
		expect(path.props.d).toBe(mdiImageSyncOutline)
	})

	it('draws "Upload your own set" as an action: an upload icon in the radio\'s column, no empty swatches (#2499)', async () => {
		const vm = await wizard()
		vm.state.setsLoaded = true
		vm.state.sets = [
			{ id: 'nextcloud', name: 'Nextcloud' },
			{
				id: 'zuiddrecht',
				name: 'Gemeente Zuiddrecht',
				theming: { primary_color: '#e30613' },
			},
		]
		const cards = vm.setCards().children
		const upload = cards.find((card) => card.key === 'tq-setup-upload')
		const set = cards.find((card) => card.key === 'zuiddrecht')
		const markOf = (card) =>
			card.children.find(
				(child) =>
					child.props && child.props.class === 'tq-setup__card-mark',
			)
		expect(markOf(set).children[0].props.type).toBe('radio')
		expect(
			nodes(markOf(upload)).find((node) => node.type === 'path').props.d,
		).toBe(mdiTrayArrowUp)
		expect(withClass(upload, 'tq-setup__swatches')).toHaveLength(0)
		expect(withClass(set, 'tq-setup__swatches')).toHaveLength(1)
	})

	it('writes Thematiq one way, asks for permission on this step, and hints only On and Off (#2495)', async () => {
		const { readFileSync } = await import('node:fs')
		const source = readFileSync(process.cwd() + '/src/setupWizard.js', 'utf8')
		const strings = [...source.matchAll(/t\(APP_ID, '((?:[^'\\]|\\.)*)'/g)].map(
			(match) => match[1],
		)
		expect(strings.length).toBeGreaterThan(50)
		expect(strings.filter((text) => /\bthematiq\b/.test(text))).toEqual([])

		const nl = JSON.parse(
			readFileSync(process.cwd() + '/l10n/nl.json', 'utf8'),
		).translations
		const dutch = strings
			.map((text) => nl[text.replace(/\\'/g, "'")])
			.filter(Boolean)
		expect(dutch.filter((text) => /\bthematiq\b/.test(text))).toEqual([])

		const vm = await wizard()
		vm.state.setsLoaded = true
		const intro = texts(vm.houseStyle())[0]
		expect(intro).not.toContain('next step')
		expect(intro).toContain(
			'Thematiq asks for it here when you choose such a set',
		)
		const hint = nodes(vm.appsMenu()).find(
			(node) => node.props && node.props.id === 'tq-setup-menu-hint',
		)
		expect(texts(hint).join('')).toBe(
			'On: the Thematiq apps menu, with the settings below. Off: Nextcloud keeps its own menu, the rest of the house style stays.',
		)
	})

	it("shows the set's dark logo in the Logo cell in the dark theme, the light one in light (#2488)", async () => {
		const vm = await wizard()
		vm.state.sets = [
			{
				id: 'zuiddrecht',
				name: 'Gemeente Zuiddrecht',
				theming: {
					logo: 'img/logos/zuiddrecht.svg',
					logo_dark: 'img/logos/zuiddrecht-dark.svg',
				},
			},
		]
		vm.state.choices.tokenSet = 'zuiddrecht'
		const logoCell = () =>
			withClass(vm.nextcloudTheme(), 'tq-setup__cell').find((cell) =>
				texts(cell).includes('Logo'),
			)
		const src = () =>
			nodes(logoCell()).find((node) => node.type === 'img').props.src
		document.body.setAttribute('data-themes', 'light')
		expect(src()).toBe('/apps/thematiq/img/logos/zuiddrecht.svg')
		document.body.setAttribute('data-themes', 'dark')
		expect(src()).toBe('/apps/thematiq/img/logos/zuiddrecht-dark.svg')
		vm.state.sets[0].theming.logo_dark = undefined
		expect(src()).toBe('/apps/thematiq/img/logos/zuiddrecht.svg')
	})

	it('reads "Now" from Nextcloud\'s stored theme, the same in light and dark, naming an uploaded logo (#2490)', async () => {
		const status = {
			current: { tokenSet: 'zuiddrecht' },
			nextcloudTheme: {
				primary_color: '#00679e',
				background_color: '#00679e',
				logo: { custom: true, file: '' },
				favicon: { custom: true, file: 'img/logos/zuiddrecht-favicon.svg' },
			},
		}
		const vm = await wizard(status)
		vm.state.sets = [
			{
				id: 'zuiddrecht',
				name: 'Gemeente Zuiddrecht',
				theming: { primary_color: '#e30613', background_color: '#ffffff' },
			},
		]
		const line = (label) =>
			texts(
				withClass(vm.nextcloudTheme(), 'tq-setup__cell').find(
					(cell) => texts(cell)[0] === label,
				),
			).filter((text) => text.startsWith('Now: '))
		document.body.setAttribute('data-themes', 'light')
		expect(line('Background colour')).toEqual(['Now: #00679e'])
		document.body.setAttribute('data-themes', 'dark')
		expect(line('Background colour')).toEqual(['Now: #00679e'])
		expect(line('Primary colour')).toEqual(['Now: #00679e'])
		expect(line('Logo')).toEqual(['Now: An uploaded logo'])
		expect(line('Favicon')).toEqual(['Now: zuiddrecht-favicon.svg'])

		vm.state.nextcloudNow = { logo: { custom: false, file: '' } }
		expect(line('Logo')).toEqual(['Now: Nextcloud logo'])
		expect(line('Favicon')).toEqual(['Now: Nextcloud favicon'])
	})

	it("previews the login page with the logo, the set's ground and a readable button (#2489)", async () => {
		const { readableOn, relativeLuminance } =
			await import('../../src/setupWizard/model.js')
		const vm = await wizard()
		vm.state.sets = [
			{
				id: 'zuiddrecht',
				name: 'Gemeente Zuiddrecht',
				theming: {
					primary_color: '#3669A5',
					background_color: '#ffffff',
					logo: 'img/logos/zuiddrecht.svg',
					logo_dark: 'img/logos/zuiddrecht-dark.svg',
				},
			},
		]
		vm.state.choices.tokenSet = 'zuiddrecht'
		document.body.setAttribute('data-themes', 'dark')

		const house = vm.loginPreview()
		expect(house.props.style).toEqual({ background: '#ffffff' })
		expect(nodes(house).find((node) => node.type === 'img').props.src).toBe(
			'/apps/thematiq/img/logos/zuiddrecht.svg',
		)
		const button = withClass(house, 'tq-setup__login-button')[0]
		expect(button.props.style).toEqual({
			background: '#3669A5',
			color: '#ffffff',
		})
		const contrast = (a, b) => {
			const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort(
				(x, y) => y - x,
			)
			return (hi + 0.05) / (lo + 0.05)
		}
		expect(contrast('#3669A5', button.props.style.color)).toBeGreaterThanOrEqual(
			4.5,
		)

		// A dark ground takes the dark logo; a light primary takes black text.
		vm.state.sets[0].theming.background_color = '#1a1a1a'
		vm.state.sets[0].theming.primary_color = '#ffd400'
		expect(
			nodes(vm.loginPreview()).find((node) => node.type === 'img').props.src,
		).toBe('/apps/thematiq/img/logos/zuiddrecht-dark.svg')
		expect(readableOn('#ffd400')).toBe('#000000')

		// Nextcloud default: Nextcloud's ground, and the set's logo only when the theme follows the set.
		vm.state.choices.loginStyle = 'nextcloud'
		expect(vm.loginPreview().props.style).toBeNull()
		expect(nodes(vm.loginPreview()).some((node) => node.type === 'img')).toBe(
			true,
		)
		vm.state.choices.nextcloudThemeFollows = false
		expect(
			withClass(vm.loginPreview(), 'tq-setup__login-logo--nextcloud'),
		).toHaveLength(1)
	})

	it("puts a restricted set's statement right after its card in the gallery, and under the short list as before (#2491)", async () => {
		const vm = await wizard()
		vm.state.setsLoaded = true
		vm.state.licences = [
			{
				id: 'amsterdam',
				name: 'Gemeente Amsterdam',
				licence: { holder: 'Gemeente Amsterdam', restricted: true },
				confirmation: null,
			},
		]
		vm.state.sets = [
			'amsterdam',
			'basis',
			'college',
			'nextcloud',
			'rijkshuisstijl',
			'rotterdam',
			'zuiddrecht',
		].map((id) => ({ id, name: id }))
		vm.state.choices.tokenSet = 'amsterdam'
		const step = () => vm.houseStyle().children
		const grid = () => withClass(step(), 'tq-setup__cards')[0]

		// The short list: the statement follows the cards and the summary, as it did.
		expect(
			grid().children.some((child) => child.key === 'tq-setup-licence'),
		).toBe(false)
		expect(step()[step().length - 1].key).toBe('tq-setup-licence')

		// The gallery: right after the chosen card, across the row, and only once.
		vm.state.showAll = true
		const keys = grid().children.map((child) => child.key)
		expect(keys[keys.indexOf('amsterdam') + 1]).toBe('tq-setup-licence')
		expect(grid().props.class).toContain('tq-setup__cards--dense')
		expect(
			nodes(step()).filter((node) => node.key === 'tq-setup-licence'),
		).toHaveLength(1)

		// Picking in the gallery brings the statement into view.
		document.body.innerHTML = '<div class="tq-setup__licence"></div>'
		const scrollIntoView = vi.fn()
		document.querySelector('.tq-setup__licence').scrollIntoView = scrollIntoView
		const radio = grid().children.find((child) => child.key === 'amsterdam')
			.children[0].children[0]
		radio.props.onChange()
		await new Promise((resolve) => setTimeout(resolve, 0))
		expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
		document.body.innerHTML = ''
	})

	/**
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-the-switch-off-says-nextcloud-keeps-its-own-theme
	 */
	it("says on the done step what happened to Nextcloud's theme, naming a part that was not applied (#2492)", async () => {
		const vm = await wizard()
		vm.state.choices.tokenSet = 'zuiddrecht'
		const themeLine = () => {
			const item = withClass(vm.done(), 'tq-setup__part').find((li) =>
				texts(li).join(' ').includes('theme'),
			)
			return texts(item)
		}

		vm.state.result = {
			applied: ['house-style', 'nextcloud-theme'],
			failed: [],
			nextcloudTheme: { follows: false, applied: [], missing: [] },
		}
		expect(themeLine()).toEqual([
			'Nextcloud keeps its own theme',
			'Thematiq leaves its logo, colours and favicon alone.',
		])

		vm.state.result = {
			applied: ['nextcloud-theme'],
			failed: [],
			nextcloudTheme: {
				follows: true,
				applied: ['primary_color', 'logo', 'background_color'],
				missing: ['favicon'],
			},
		}
		expect(themeLine()).toEqual([
			'Nextcloud theme updated',
			'Follows the set: logo, primary colour, background colour. Not applied: favicon.',
		])

		vm.state.result = {
			applied: ['nextcloud-theme'],
			failed: [],
			nextcloudTheme: {
				follows: true,
				applied: ['primary_color', 'background_color', 'logo', 'favicon'],
				missing: [],
			},
		}
		expect(themeLine()[1]).toBe(
			'Follows the set: logo, primary colour, background colour, favicon.',
		)

		// Nothing of the set reached Nextcloud: no "updated", and no check.
		vm.state.result = {
			applied: ['nextcloud-theme'],
			failed: [],
			nextcloudTheme: { follows: true, applied: [], missing: ['favicon'] },
		}
		expect(themeLine()).toEqual([
			'Nextcloud theme not updated',
			'Not applied: favicon.',
		])
		const item = withClass(vm.done(), 'tq-setup__part').find((li) =>
			texts(li).join(' ').includes('theme'),
		)
		expect(item.props.class).toContain('tq-setup__part--failed')
	})

	// @spec openspec/specs/first-time-setup/spec.md#scenario-nextcloud-default-passes-over-the-step-and-keeps-the-count
	it('keeps six steps in the rail whatever the set, and names no number in the welcome (#2493)', async () => {
		const vm = await wizard()
		expect(vm.state.choices.tokenSet).toBe('nextcloud')
		expect(vm.render().props.steps.map((step) => step.id)).toEqual([
			'welcome',
			'house-style',
			'nextcloud-theme',
			'login-page',
			'apps-menu',
			'done',
		])
		const themeLabel = () =>
			vm.render().props.steps.find((step) => step.id === 'nextcloud-theme')
				.label
		expect(themeLabel()).toBe('Nextcloud theme, skipped')
		vm.state.choices.tokenSet = 'zuiddrecht'
		expect(vm.render().props.steps).toHaveLength(6)
		expect(themeLabel()).toBe('Nextcloud theme')
		const welcome = texts(vm.welcome()).join(' ')
		expect(welcome).toContain('a few short steps')
		expect(welcome).not.toMatch(/five|six/)
	})

	it('passes over the theme step for Nextcloud default, says so, and marks the step bodies (#2493)', async () => {
		const vm = await wizard()
		const jumpTo = vi.fn()
		vm.$refs.dialog = { jumpTo }
		vm.stepChanged({ stepId: 'nextcloud-theme', direction: 'next' })
		expect(jumpTo).toHaveBeenCalledWith('login-page')
		vm.stepChanged({ stepId: 'nextcloud-theme', direction: 'back' })
		expect(jumpTo).toHaveBeenLastCalledWith('house-style')
		expect(vm.setSummary()).toContain('The Nextcloud theme step is skipped.')
		const body = vm.render().children['step-welcome']()
		expect(body.props).toHaveProperty('data-tq-theme-skipped')

		vm.state.choices.tokenSet = 'zuiddrecht'
		jumpTo.mockClear()
		vm.stepChanged({ stepId: 'nextcloud-theme', direction: 'next' })
		expect(jumpTo).not.toHaveBeenCalled()
		expect(vm.state.stepId).toBe('nextcloud-theme')
		expect(vm.render().children['step-welcome']().props).not.toHaveProperty(
			'data-tq-theme-skipped',
		)
	})
})
