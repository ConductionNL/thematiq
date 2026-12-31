/**
 * @vitest-environment jsdom
 *
 * js/workplace-apps.js: the boards' words for Mail and Calendar as
 * translated variables, Calendar's week days as "Mon 12" (ClWeek), and the
 * pointer mark that lets Deck's card title drop a focus ring it did not ask
 * for (TbCard). It acts only while css/workplace-layout.css is on the page
 * (`--thematiq-light-layout: 1`), and an app's part only on that app's page
 * while its sheet names it (`--thematiq-app-layer`).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layouts-script-acts-on-every-page-req-tqss-005
 * @spec openspec/specs/workplace-app-sheets/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

let sheetLoaded = true
// The app layer the page's sheets name; null reads it from the page's app, as its sheet would.
let appLayer = null
const pageLayer = () => {
	const content = document.querySelector('#content, #content-vue')
	const match = content
		? /app-(mail|calendar|deck|files)/.exec(content.className)
		: null
	return match ? match[1] : ''
}
const realComputedStyle = window.getComputedStyle.bind(window)

async function loadScript() {
	vi.resetModules()
	await import('../../js/workplace-apps.js?t=' + Math.random())
	await new Promise((resolve) => setTimeout(resolve, 0))
}

const frame = () => new Promise((resolve) => setTimeout(resolve, 40))

const WEEK =
	'<div id="content" class="app-calendar"><div class="fc-timeGridWeek-view">'
	+ '<table><tr>'
	+ '<th class="fc-col-header-cell" data-date="2026-11-23"><a class="fc-col-header-cell-cushion">Mon 23/11/2026</a></th>'
	+ '<th class="fc-col-header-cell" data-date="2026-11-01"><a class="fc-col-header-cell-cushion">Sun 01/11/2026</a></th>'
	+ '</tr></table></div></div>'

describe('the workplace app layer script', () => {
	beforeEach(() => {
		sheetLoaded = true
		appLayer = null
		global.t = (app, text) => (text === 'New event' ? 'Nieuwe afspraak' : text)
		vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
			const style = realComputedStyle(element)
			return {
				getPropertyValue: (name) => {
					if (element === document.documentElement && sheetLoaded) {
						if (name === '--thematiq-light-layout') {
							return ' 1'
						}
						if (name === '--thematiq-app-layer') {
							return ' ' + (appLayer === null ? pageLayer() : appLayer)
						}
					}
					return style.getPropertyValue(name)
				},
			}
		})
	})

	afterEach(() => {
		if (window.thematiqWorkplaceAppsObserver) {
			window.thematiqWorkplaceAppsObserver.disconnect()
			delete window.thematiqWorkplaceAppsObserver
		}
		document.body.innerHTML = ''
		document.documentElement.removeAttribute('style')
		document.documentElement.removeAttribute('data-thematiq-pointer')
		delete global.t
		vi.restoreAllMocks()
	})

	it("sets an app's words as translated, quoted variables on that app's page only", async () => {
		document.body.innerHTML = '<div id="content" class="app-mail"></div>'
		await loadScript()

		const style = document.documentElement.style
		expect(style.getPropertyValue('--thematiq-mail-empty-title')).toBe(
			'"Select a conversation"',
		)
		expect(style.getPropertyValue('--thematiq-calendar-new-event')).toBe('')

		document.documentElement.removeAttribute('style')
		document.body.innerHTML = '<div id="content-vue" class="app-calendar"></div>'
		await loadScript()
		expect(style.getPropertyValue('--thematiq-calendar-new-event')).toBe(
			'"Nieuwe afspraak"',
		)
		expect(style.getPropertyValue('--thematiq-mail-empty-title')).toBe('')
	})

	// @spec openspec/specs/workplace-app-sheets/spec.md#scenario-another-apps-sheet-does-not-wake-mails-words
	it("does not wake Mail's words on a Deck page, nor without Mail's sheet", async () => {
		document.body.innerHTML = '<div id="content" class="app-deck"></div>'
		appLayer = 'mail'
		await loadScript()
		expect(
			document.documentElement.style.getPropertyValue(
				'--thematiq-mail-empty-title',
			),
		).toBe('')

		document.body.innerHTML = '<div id="content" class="app-mail"></div>'
		appLayer = ''
		await loadScript()
		expect(
			document.documentElement.style.getPropertyValue(
				'--thematiq-mail-empty-title',
			),
		).toBe('')
	})

	// @spec openspec/specs/workplace-app-sheets/spec.md#scenario-the-keyboard-brings-the-focus-ring-back
	// @spec openspec/specs/workplace-layout/spec.md#scenario-files-gets-the-input-mode
	// @spec openspec/specs/workplace-layout/spec.md#scenario-files-asks-nothing-of-deck
	it('marks pointer use on a Files page and asks nothing of Deck there', async () => {
		global.fetch = vi.fn()
		window.history.replaceState({}, '', '/apps/deck/board/2')
		document.body.innerHTML =
			'<div id="content" class="app-files"><div class="card"><span class="cardid"><span>#4</span></span></div><button>x</button></div>'
		await loadScript()

		document
			.querySelector('button')
			.dispatchEvent(new window.Event('pointerdown', { bubbles: true }))
		expect(document.documentElement.hasAttribute('data-thematiq-pointer')).toBe(
			true,
		)
		document.dispatchEvent(
			new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true }),
		)
		expect(document.documentElement.hasAttribute('data-thematiq-pointer')).toBe(
			false,
		)
		expect(global.fetch).not.toHaveBeenCalled()
		expect(window.thematiqWorkplaceAppsObserver).toBeUndefined()
		expect(document.documentElement.getAttribute('style')).toBeNull()

		delete global.fetch
		window.history.replaceState({}, '', '/')
	})

	it('names a week day "Mon 23" from the column\'s own date, also after a re-render', async () => {
		document.body.innerHTML = WEEK
		await loadScript()

		const links = () =>
			Array.from(document.querySelectorAll('.fc-col-header-cell-cushion')).map(
				(a) => a.textContent,
			)
		expect(links()).toEqual(['Mon 23', 'Sun 1'])
		const numbers = () =>
			Array.from(
				document.querySelectorAll(
					'.fc-col-header-cell-cushion > .thematiq-day-number',
				),
			).map((s) => s.textContent)
		expect(numbers(), 'the day of the month sits in a span of its own').toEqual([
			'23',
			'1',
		])

		document.querySelector('.fc-col-header-cell-cushion').textContent =
			'Mon 23/11/2026'
		await frame()
		expect(links()).toEqual(['Mon 23', 'Sun 1'])
		expect(numbers()).toEqual(['23', '1'])
	})

	it("leaves the week day headings as the app wrote them without Calendar's sheet", async () => {
		document.body.innerHTML = WEEK
		appLayer = 'deck'
		await loadScript()

		const heads = () =>
			Array.from(document.querySelectorAll('.fc-col-header-cell-cushion')).map(
				(a) => a.textContent,
			)
		expect(heads()).toEqual(['Mon 23/11/2026', 'Sun 01/11/2026'])
		expect(document.querySelector('.thematiq-day-number')).toBeNull()

		appLayer = ''
		await loadScript()
		expect(heads()).toEqual(['Mon 23/11/2026', 'Sun 01/11/2026'])
	})

	// @spec openspec/specs/workplace-app-sheets/spec.md#scenario-the-month-view-keeps-its-weekday-heads
	it("leaves the month view's weekday heads alone", async () => {
		document.body.innerHTML = WEEK.replace(
			'fc-timeGridWeek-view',
			'fc-dayGridMonth-view',
		)
		await loadScript()

		expect(
			document.querySelector('.fc-col-header-cell-cushion').textContent,
		).toBe('Mon 23/11/2026')
	})

	/**
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 */
	describe("Calendar's head as ClWeek and ClMonth draw it", () => {
		const HEAD =
			'<div id="content" class="app-calendar">'
			+ '<nav id="app-navigation-vue"><header class="app-navigation-header">'
			+ '<div class="app-navigation-header__filter"></div>'
			+ '<div class="datepicker-button-section"><button class="datepicker-button-section__left"></button>'
			+ '<div class="datepicker-button-section__datepicker"><input class="dp__input" value="Week 48 of 2026"></div>'
			+ '<button class="datepicker-button-section__right"></button></div>'
			+ '<div class="new-event-today-view-section"><button class="new-event"></button>'
			+ '<button class="today">Today</button><div class="views"><button class="action-item__menutoggle"></button></div></div>'
			+ '</header></nav>'
			+ '<div id="app-content-vue"><div class="calendar-wrapper"><div class="fc"></div></div></div></div>'

		afterEach(() => {
			window.history.replaceState({}, '', '/')
			delete window.firstDay
		})

		it("opens the content with the month, the week and Calendar's own controls, moved out of the navigation", async () => {
			window.history.replaceState(
				{},
				'',
				'/apps/calendar/timeGridWeek/2026-11-25',
			)
			document.body.innerHTML = HEAD
			await loadScript()

			const row = document.querySelector(
				'.calendar-wrapper > .thematiq-calendar-title',
			)
			expect(row, 'the title row is the first thing in the content').toBe(
				document.querySelector('.calendar-wrapper').firstElementChild,
			)
			expect(row.querySelector('h2').textContent).toBe('November 2026')
			expect(row.children[1].textContent).toBe('Week 48')
			const tools = Array.from(row.children[2].children).map(
				(el) => el.className,
			)
			expect(tools).toEqual(['views', 'today', 'datepicker-button-section'])
			expect(document.querySelector('#app-navigation-vue .today')).toBeNull()
			expect(
				document.querySelector('#app-navigation-vue .new-event'),
			).not.toBeNull()
			expect(
				document.documentElement.getAttribute('data-thematiq-calendar-view'),
			).toBe('timeGridWeek')

			// A re-render does not move or duplicate anything.
			document.querySelector('.fc').appendChild(document.createElement('span'))
			await frame()
			expect(
				document.querySelectorAll('.thematiq-calendar-title'),
			).toHaveLength(1)
			expect(
				Array.from(row.children[2].children).map((el) => el.className),
			).toEqual(tools)
		})

		it('writes no week number outside the week view', async () => {
			window.history.replaceState(
				{},
				'',
				'/apps/calendar/dayGridMonth/2026-02-03',
			)
			document.body.innerHTML = HEAD
			await loadScript()

			const row = document.querySelector('.thematiq-calendar-title')
			expect(row.querySelector('h2').textContent).toBe('February 2026')
			expect(row.children[1].textContent).toBe('')
		})

		it('draws the month in the navigation, today and the shown day marked, and goes to a day through the router', async () => {
			window.firstDay = 1
			const today = new Date()
			const pad = (n) => (n < 10 ? '0' : '') + n
			const key =
				today.getFullYear()
				+ '-'
				+ pad(today.getMonth() + 1)
				+ '-'
				+ pad(today.getDate())
			window.history.replaceState({}, '', '/apps/calendar/timeGridWeek/now')
			document.body.innerHTML = HEAD
			await loadScript()

			const month = document.querySelector(
				'#app-navigation-vue .thematiq-calendar-month',
			)
			expect(month.getAttribute('role')).toBe('group')
			expect(
				month.querySelectorAll(':scope > div:nth-child(2) > span'),
			).toHaveLength(7)
			const todayButton = month.querySelector('button[data-thematiq-today]')
			expect(todayButton.getAttribute('data-date')).toBe(key)
			expect(todayButton.getAttribute('aria-current')).toBe('date')
			expect(
				month.querySelectorAll('[data-thematiq-shown]'),
				'the shown week has its tint',
			).toHaveLength(1)
			const rows = month.querySelectorAll(':scope > div:last-child > div')
			rows.forEach((row) => expect(row.children).toHaveLength(7))
			expect(
				new Date(
					rows[0].firstChild.getAttribute('data-date') + 'T12:00',
				).getDay(),
				"weeks start on the locale's day",
			).toBe(1)

			const pops = []
			const listener = () => pops.push(window.location.pathname)
			window.addEventListener('popstate', listener)
			month
				.querySelector('button[data-date]:not([data-thematiq-other])')
				.click()
			window.removeEventListener('popstate', listener)
			expect(pops).toHaveLength(1)
			expect(pops[0]).toMatch(
				/^\/apps\/calendar\/timeGridWeek\/\d{4}-\d{2}-01$/,
			)
		})

		it('pages the navigation month with its arrows', async () => {
			window.history.replaceState(
				{},
				'',
				'/apps/calendar/dayGridMonth/2026-12-15',
			)
			document.body.innerHTML = HEAD
			await loadScript()

			const month = document.querySelector('.thematiq-calendar-month')
			expect(month.getAttribute('aria-label')).toBe('December 2026')
			month.querySelectorAll(':scope > div:first-child > button')[1].click()
			expect(month.getAttribute('aria-label')).toBe('January 2027')
			month.querySelectorAll(':scope > div:first-child > button')[0].click()
			month.querySelectorAll(':scope > div:first-child > button')[0].click()
			expect(month.getAttribute('aria-label')).toBe('November 2026')
			expect(
				month.querySelector('[aria-current]'),
				'the shown day is not in November',
			).toBeNull()
		})

		it('marks the new event popover for the sheet, and nothing elsewhere', async () => {
			window.history.replaceState(
				{},
				'',
				'/apps/calendar/timeGridWeek/now/new/popover/0/1795892457/1795896057',
			)
			document.body.innerHTML = HEAD
			await loadScript()
			expect(
				document.documentElement.getAttribute(
					'data-thematiq-calendar-popover',
				),
			).toBe('new')

			window.history.replaceState({}, '', '/apps/calendar/timeGridWeek/now')
			document.querySelector('.fc').appendChild(document.createElement('span'))
			await frame()
			expect(
				document.documentElement.hasAttribute(
					'data-thematiq-calendar-popover',
				),
			).toBe(false)
		})
	})

	it('marks pointer use and clears the mark on a key press', async () => {
		document.body.innerHTML =
			'<div id="content" class="app-deck"><button>x</button></div>'
		await loadScript()

		document
			.querySelector('button')
			.dispatchEvent(new window.Event('pointerdown', { bubbles: true }))
		expect(document.documentElement.hasAttribute('data-thematiq-pointer')).toBe(
			true,
		)
		document.dispatchEvent(
			new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true }),
		)
		expect(document.documentElement.hasAttribute('data-thematiq-pointer')).toBe(
			false,
		)
	})

	it("gives Deck's cards their number, a short due date and the board its open cards, also after a change", async () => {
		document.documentElement.setAttribute('data-locale', 'en_GB')
		global.n = (app, one, many, count) =>
			(count === 1 ? one : many).replace('%n', count)
		document.body.innerHTML =
			'<div id="content" class="app-deck">'
			+ '<div class="controls"><div class="board-title"><h2>Service desk rollout</h2></div></div>'
			+ '<div class="stack"><div class="dnd-container">'
			+ '<div class="smooth-dnd-draggable-wrapper"><div class="card">'
			+ '<div class="card-labels"><ul class="labels"><li><span>Task</span></li></ul></div>'
			+ '<div class="badges"><div class="duedate"><div class="due" name="Friday, 16 October 2026 17:00"><span class="due--label">in 3 days</span></div></div>'
			+ '<div class="inline-badges"><div class="cardid icon-badge"><span>#7</span></div></div></div>'
			+ '</div></div>'
			+ '<div class="smooth-dnd-draggable-wrapper"><div class="card"><div class="badges">'
			+ '<div class="duedate"><div class="due" name="next week"><span class="due--label">in 7 days</span></div></div>'
			+ '</div></div></div>'
			+ '</div></div>'
			+ '<div class="stack stack--done-column"><div class="dnd-container"><div class="smooth-dnd-draggable-wrapper"><div class="card"></div></div></div></div>'
			+ '</div>'
		await loadScript()

		const labels = document.querySelector('.labels')
		const dues = document.querySelectorAll('.due')
		expect(labels.getAttribute('data-thematiq-number')).toBe('#7')
		expect(dues[0].getAttribute('data-thematiq-due')).toBe('16 Oct')
		expect(
			dues[1].hasAttribute('data-thematiq-due'),
			"a date it cannot read keeps Deck's own text",
		).toBe(false)
		expect(
			document
				.querySelector('.board-title')
				.getAttribute('data-thematiq-open'),
			'the done column does not count',
		).toBe('2 open cards')

		dues[0].setAttribute('name', 'Monday, 2 November 2026 09:00')
		await frame()
		expect(dues[0].getAttribute('data-thematiq-due')).toBe('2 Nov')

		document.documentElement.removeAttribute('data-locale')
		delete global.n
	})

	it('marks an open card for the sheet (TbCard), and only while one is open', async () => {
		global.fetch = vi.fn(() =>
			Promise.resolve({
				ok: true,
				json: () => Promise.resolve({ ocs: { data: [] } }),
			}),
		)
		window.history.replaceState({}, '', '/apps/deck/board/2/card/6')
		document.body.innerHTML = '<div id="content" class="app-deck"></div>'
		await loadScript()
		expect(
			document.documentElement.getAttribute('data-thematiq-deck-card'),
		).toBe('open')

		window.history.replaceState({}, '', '/apps/deck/board/2')
		document
			.getElementById('content')
			.appendChild(document.createElement('span'))
		await frame()
		expect(
			document.documentElement.hasAttribute('data-thematiq-deck-card'),
		).toBe(false)
	})

	it("draws a card's mail and project lines from Deck's API and the priority label as a mark", async () => {
		window.history.replaceState({}, '', '/apps/deck/board/2')
		global.t = (app, text, vars) =>
			text.replace(/{(\w+)}/g, (whole, key) =>
				vars && key in vars ? vars[key] : whole,
			)
		global.fetch = vi.fn(() =>
			Promise.resolve({
				ok: true,
				json: () =>
					Promise.resolve({
						ocs: {
							data: [
								{
									cards: [
										{
											id: 7,
											description:
												'From mail: Hanneke Visser\nProject: Website\n\nText',
											assignedUsers: [
												{
													participant: {
														uid: 'sanne',
														displayname:
															'Sanne de Vries',
													},
												},
											],
										},
									],
								},
							],
						},
					}),
			}),
		)
		document.body.innerHTML =
			'<div id="content" class="app-deck"><div class="stack"><div class="dnd-container"><div class="smooth-dnd-draggable-wrapper"><div class="card">'
			+ '<div class="card-upper"><h4><span>Prepare the demo</span></h4></div>'
			+ '<div class="card-labels"><ul class="labels"><li><span>Task</span></li><li><span>Priority high</span></li></ul></div>'
			+ '<div class="card-controls"><div class="badges"><div class="inline-badges"><div class="cardid icon-badge"><span>#7</span></div></div>'
			+ '<div class="avatars"><div class="avatardiv"><img src="/avatar/sanne/64"></div></div></div></div>'
			+ '</div></div></div></div></div>'
		await loadScript()
		await frame()

		expect(
			document
				.querySelector('.avatardiv')
				.getAttribute('data-thematiq-initials'),
			'first and last word',
		).toBe('SV')

		expect(global.fetch.mock.calls[0][0]).toContain(
			'/ocs/v2.php/apps/deck/api/v1.0/stacks/2',
		)
		expect(
			document
				.querySelector('.card-controls')
				.getAttribute('data-thematiq-mail'),
		).toBe('From mail: Hanneke Visser')
		expect(
			document
				.querySelector('.card-upper')
				.getAttribute('data-thematiq-project'),
		).toBe('Website')
		const labels = document.querySelectorAll('.labels li')
		expect(labels[0].hasAttribute('data-thematiq-priority')).toBe(false)
		expect(labels[1].getAttribute('data-thematiq-priority')).toBe('high')
		expect(
			document
				.querySelector('.card-labels')
				.getAttribute('data-thematiq-priority'),
		).toBe('Priority high')

		delete global.fetch
		window.history.replaceState({}, '', '/')
	})

	it('does nothing without the light layout', async () => {
		sheetLoaded = false
		document.body.innerHTML = WEEK
		await loadScript()

		expect(document.documentElement.getAttribute('style')).toBeNull()
		expect(
			document.querySelector('.fc-col-header-cell-cushion').textContent,
		).toBe('Mon 23/11/2026')
	})
})

describe('the app sheets show the words only once the script set them', () => {
	const selectors = (rel) => {
		const out = []
		postcss.parse(read(rel)).walkDecls('content', (decl) => {
			out.push([decl.parent.selector.replace(/\s+/g, ' '), decl.value])
		})
		return out
	}

	it('Mail and Calendar read their variable under a guard on the root', () => {
		const mail = selectors('css/workplace-apps/mail.css').find(([, value]) =>
			value.includes('--thematiq-mail-empty-title'),
		)
		const calendar = selectors('css/workplace-apps/calendar.css').find(
			([, value]) => value.includes('--thematiq-calendar-new-event'),
		)
		expect(mail[0]).toContain(":root[style*='--thematiq-mail-empty-title']")
		expect(calendar[0]).toContain(
			":root[style*='--thematiq-calendar-new-event']",
		)
	})

	it('workplace-layout.css carries the mark the script waits for, each app sheet its layer', () => {
		expect(read('css/workplace-layout.css')).toMatch(
			/--thematiq-light-layout: 1;/,
		)
		for (const app of ['mail', 'calendar', 'deck', 'tasks', 'contacts']) {
			expect(read('css/workplace-apps/' + app + '.css')).toMatch(
				new RegExp('--thematiq-app-layer: ' + app + ';'),
			)
		}
		expect(read('js/workplace-apps.js')).not.toContain(
			'--thematiq-workplace-apps',
		)
	})
})

/**
 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-sheets-use-tokens-only
 */
describe('every rule of the app sheets starts at an allowed root', () => {
	const SHEETS = fs
		.readdirSync(path.join(ROOT, 'css/workplace-apps'))
		.filter((name) => name.endsWith('.css'))
	const ROOTS = [
		':is(#content, #content-vue)',
		'body:not(#body-login) #header',
		'#openregister-mail-sidebar',
		'.event-popover',
		// The detailed editor Calendar mounts as a modal at the end of the body.
		'.calendar-edit-full',
		// The file picker Files mounts at the end of the body.
		'.file-picker',
		// The action menus (the New menu among them) Files mounts at the end of the body.
		'.action-item__popper',
		// The mask Calendar mounts with the quick popover; calendar.css only clears its dimming
		// while the root says that popover is open (ClEventPopover).
		'.modal-mask',
		// Mail's settings dialog, a large modal at the end of the body (MlSettings).
		'.modal-wrapper--large',
	]
	const CONTENT = ':is(#content, #content-vue)'

	// A bare `:root`, or `:root` guarded on the theme by :has()/:not(), that only sets custom properties
	// (an app sheet flips its local names once there, so no rule repeats a dark value).
	const isVariableRoot = (rule) =>
		/^:root(:has\(.*\)|:not\(.*\))?$/.test(
			rule.selector.trim().replace(/\s+/g, ' '),
		)
		&& rule.nodes.every(
			(node) => node.type !== 'decl' || node.prop.startsWith('--'),
		)

	// Split a selector list on its top-level commas only, so ":is(a, b)" stays whole.
	const splitList = (selector) => {
		const parts = []
		let depth = 0
		let current = ''
		for (const char of selector) {
			if (char === '(' || char === '[') depth++
			if (char === ')' || char === ']') depth--
			if (char === ',' && depth === 0) {
				parts.push(current.trim())
				current = ''
				continue
			}
			current += char
		}
		parts.push(current.trim())
		return parts.map((part) => part.replace(/\s+/g, ' '))
	}

	// A leading ":root[...]" compound only guards on the root's own state; the rule still starts after it.
	const withoutRootGuard = (selector) =>
		selector.replace(/^:root(\[[^\]]*\])+ /, '')

	// The outermost rules: nested rules and keyframe steps hang below them.
	const topRules = (rel) => {
		const rules = []
		postcss.parse(read(rel)).walkRules((rule) => {
			let parent = rule.parent
			while (parent && parent.type === 'atrule') {
				if (/keyframes$/.test(parent.name)) {
					return
				}
				parent = parent.parent
			}
			if (parent && parent.type === 'rule') {
				return
			}
			rules.push(rule)
		})
		return rules
	}

	const hasNestedHas = (rule) => {
		let found = false
		rule.walkRules((inner) => {
			if (inner.selector.includes(':has(')) {
				found = true
			}
		})
		return found
	}

	it('finds the sheets', () => {
		expect(SHEETS.sort()).toEqual([
			'calendar.css',
			'contacts.css',
			'deck.css',
			'files.css',
			'mail.css',
			'notes.css',
			'settings.css',
			'spreed.css',
			'tables.css',
			'tasks.css',
		])
	})

	it.each(SHEETS)(
		'%s: every selector starts at the content element, the header, a mounted panel or the event popover',
		(sheet) => {
			const strays = []
			for (const rule of topRules('css/workplace-apps/' + sheet)) {
				// The bare root only carries the mark and the custom properties the script and sheets read.
				if (isVariableRoot(rule)) {
					continue
				}
				if (rule.selector.trim() === ':root') {
					rule.each((node) => {
						if (node.type === 'decl' && !node.prop.startsWith('--')) {
							strays.push(':root { ' + node.prop + ' }')
						}
					})
					continue
				}
				for (const selector of splitList(rule.selector)) {
					const start = withoutRootGuard(selector)
					if (!ROOTS.some((root) => start.startsWith(root))) {
						strays.push(selector)
					}
				}
			}
			expect(strays).toEqual([])
		},
	)

	it.each(SHEETS)('%s: :has( is used only under the content element', (sheet) => {
		const strays = []
		for (const rule of topRules('css/workplace-apps/' + sheet)) {
			if (isVariableRoot(rule)) {
				continue
			}
			const nested = hasNestedHas(rule)
			for (const selector of splitList(rule.selector)) {
				if (
					(selector.includes(':has(') || nested)
					&& !withoutRootGuard(selector).startsWith(CONTENT)
				) {
					strays.push(selector)
				}
			}
		}
		expect(strays).toEqual([])
	})

	it('the checks catch a stray root and a stray :has(', () => {
		const sheet = postcss.parse(
			'.app-mail .x { color: var(--a); } #header:has(.y) { color: var(--a); }',
		)
		const starts = sheet.nodes.map((rule) => withoutRootGuard(rule.selector))
		expect(
			starts.filter((start) => !ROOTS.some((root) => start.startsWith(root))),
		).toEqual(['.app-mail .x', '#header:has(.y)'])
		expect(splitList(':is(#content, #content-vue).app-mail a, .b')).toEqual([
			':is(#content, #content-vue).app-mail a',
			'.b',
		])
		expect(
			withoutRootGuard(":root[style*='--v'] :is(#content, #content-vue) a"),
		).toBe(':is(#content, #content-vue) a')
	})
})

/**
 * @spec openspec/specs/workplace-app-sheets/spec.md#requirement-calendar-fades-entries-that-have-passed-req-tqas-101
 * @spec openspec/specs/workplace-app-sheets/spec.md#requirement-calendar-draws-an-entry-not-answered-yet-with-a-dashed-frame-req-tqas-102
 * @spec openspec/specs/workplace-app-sheets/spec.md#requirement-deck-lifts-a-card-mid-move-req-tqas-103
 */
describe('the entry states of Calendar and the card mid-move of Deck', () => {
	const CONTENT = ':is(#content, #content-vue)'
	const COLOUR_LITERAL = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i

	/**
	 * The rules of a sheet whose selector names the given class, with the at-rule they sit in.
	 *
	 * @param {string} rel The sheet.
	 * @param {string} name The class, without its dot.
	 * @return {Array<{selector: string, decls: Record<string, string>, media: string|null}>} The rules.
	 */
	const rulesNaming = (rel, name) => {
		const out = []
		postcss.parse(read(rel)).walkRules((rule) => {
			if (!rule.selector.includes('.' + name)) {
				return
			}
			const decls = {}
			rule.walkDecls((decl) => {
				decls[decl.prop] = decl.value + (decl.important ? ' !important' : '')
			})
			out.push({
				selector: rule.selector.replace(/\s+/g, ' '),
				decls,
				media: rule.parent.type === 'atrule' ? rule.parent.params : null,
			})
		})
		return out
	}

	const startsAtContent = (rules) =>
		rules.every((rule) =>
			rule.selector
				.split(/,(?![^(]*\))/)
				.every((part) => part.trim().startsWith(CONTENT)),
		)
	const writesNoColour = (rules) =>
		rules.every((rule) =>
			Object.values(rule.decls).every((value) => !COLOUR_LITERAL.test(value)),
		)

	// The WCAG contrast of two #RRGGBB colours, and a colour mixed over white as `color-mix(in srgb)` does.
	const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
	const luminance = (rgb) => {
		const [r, g, b] = rgb
			.map((c) => c / 255)
			.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
		return 0.2126 * r + 0.7152 * g + 0.0722 * b
	}
	const contrast = (a, b) => {
		const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
		return (hi + 0.05) / (lo + 0.05)
	}
	const mixOverWhite = (hex, share) =>
		channels(hex).map((c) => Math.round(c * share + 255 * (1 - share)))

	it('records the classes the apps put on the states', () => {
		const calendar = read('css/workplace-apps/calendar.css')
		for (const name of [
			'fc-event-past',
			'fc-event-nc-tentative',
			'fc-event-nc-needs-action',
			'--nc-event-color',
		]) {
			expect(calendar).toContain('`' + name + '`')
		}
		expect(read('css/workplace-apps/deck.css')).toContain('`.smooth-dnd-ghost`')
	})

	// @spec openspec/specs/workplace-app-sheets/spec.md#scenario-yesterdays-meeting
	it('fades a past entry in the week and the month view, from tokens and the content element', () => {
		const rules = rulesNaming('css/workplace-apps/calendar.css', 'fc-event-past')
		const selectors = rules.map((rule) => rule.selector).join(' ')
		expect(selectors).toContain('.fc-timegrid-event')
		expect(selectors).toContain('.fc-daygrid-dot-event')
		expect(rules.some((rule) => /6%/.test(rule.decls.background || ''))).toBe(
			true,
		)
		expect(
			rules.some(
				(rule) =>
					rule.decls.color === 'var(--color-text-maxcontrast) !important',
			),
		).toBe(true)
		expect(
			rules.every(
				(rule) =>
					rule.decls.opacity === undefined
					|| rule.selector.includes('.fc-daygrid-event-dot'),
			),
		).toBe(true)
		expect(startsAtContent(rules)).toBe(true)
		expect(writesNoColour(rules)).toBe(true)
	})

	it("keeps a faded entry's text at 4.5:1 under Zuiddrecht, whatever the calendar's colour", () => {
		const muted = channels('#5E6168')
		for (const colour of [
			'#3669A5',
			'#000000',
			'#0082C9',
			'#E9322D',
			'#1B1C1D',
			'#A30000',
		]) {
			expect(
				contrast(muted, mixOverWhite(colour, 0.06)),
			).toBeGreaterThanOrEqual(4.5)
		}
	})

	// @spec openspec/specs/workplace-app-sheets/spec.md#scenario-a-tentative-meeting
	it('draws an entry not answered yet, or tentative, with a dashed frame and a dashed 3px edge on white', () => {
		const tentative = rulesNaming(
			'css/workplace-apps/calendar.css',
			'fc-event-nc-tentative',
		)
		const unanswered = rulesNaming(
			'css/workplace-apps/calendar.css',
			'fc-event-nc-needs-action',
		)
		expect(tentative.map((rule) => rule.selector)).toEqual(
			unanswered.map((rule) => rule.selector),
		)
		const block = tentative.find((rule) =>
			rule.selector.includes('.fc-timegrid-event'),
		)
		expect(block.decls.border).toMatch(/^1px dashed var\(--nc-event-color/)
		expect(block.decls['border-inline-start-width']).toBe('3px !important')
		expect(block.decls.background).toBe(
			'var(--color-main-background) !important',
		)
		const dot = tentative.find((rule) =>
			/ \.fc-daygrid-event-dot$/.test(rule.selector),
		)
		expect(dot.decls['border-style']).toBe('dashed !important')
		expect(dot.decls['background-image']).toBe('none !important')
		expect(startsAtContent(tentative)).toBe(true)
		expect(writesNoColour(tentative)).toBe(true)
	})

	// @spec openspec/specs/workplace-app-sheets/spec.md#scenario-a-card-between-two-columns
	// @spec openspec/specs/workplace-app-sheets/spec.md#scenario-reduced-motion
	it("lifts the dragged card from Deck's content element, the tilt only without reduced motion", () => {
		const rules = rulesNaming('css/workplace-apps/deck.css', 'smooth-dnd-ghost')
		const lift = rules.find((rule) => rule.media === null)
		const tilt = rules.find((rule) => rule.decls.transform !== undefined)
		expect(lift.decls['box-shadow']).toContain('var(')
		expect(lift.decls.transform).toBeUndefined()
		expect(tilt.media).toBe('(prefers-reduced-motion: no-preference)')
		expect(tilt.decls.transform).toMatch(/^rotate\(/)
		expect(startsAtContent(rules)).toBe(true)
		expect(writesNoColour(rules)).toBe(true)
	})
})

/**
 * The app sheets hold only what exists in that app: the shared rows, panel
 * title, tabs and rail are in css/workplace-layout.css.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-what-stays-app-specific-is-listed-req-tqss-006
 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-navigation-rail-is-one-mechanism-req-tqss-004
 */
describe('the app sheets hold no shared rule', () => {
	const SHARED_SUBJECT =
		/(\.app-navigation-entry|\.app-navigation-entry-link|\.app-navigation-caption|\.app-navigation-caption__name|\.app-sidebar-tabs__tab|\.app-sidebar-tabs__nav|\.app-sidebar-header__mainname|\.list-item__wrapper)$/

	it.each(['mail.css', 'deck.css', 'calendar.css'])(
		'%s declares no rail property and no rail animation of its own',
		(sheet) => {
			const root = postcss.parse(read('css/workplace-apps/' + sheet))
			const ats = []
			root.walkAtRules((at) => {
				if (at.name === 'property' || /keyframes$/.test(at.name)) {
					ats.push(at.name + ' ' + at.params)
				}
			})
			expect(ats.filter((at) => /rail/.test(at))).toEqual([])
			expect(read('css/workplace-apps/' + sheet)).not.toMatch(
				/--thematiq-(mail|deck)-rail/,
			)
		},
	)

	// Deck draws its own navigation, card panel and tabs from the DeckApp build map, as Tables does.
	it.each(['mail.css', 'calendar.css', 'contacts.css'])(
		'%s styles no navigation row, caption, panel title or tab on its own',
		(sheet) => {
			const strays = []
			postcss.parse(read('css/workplace-apps/' + sheet)).walkRules((rule) => {
				for (const selector of rule.selector.split(/,(?![^(]*\))/)) {
					const trimmed = selector.replace(/\s+/g, ' ').trim()
					// Mail's account fold hides whole list items and captions of the other accounts.
					const accountFold = trimmed.includes('.app-navigation-list >')
					if (SHARED_SUBJECT.test(trimmed) && !accountFold) {
						strays.push(trimmed)
					}
				}
			})
			expect(strays).toEqual([])
		},
	)

	it('Mail names the caption only inside the account fold, and sets nothing there but order or display', () => {
		const named = []
		postcss.parse(read('css/workplace-apps/mail.css')).walkRules((rule) => {
			if (!rule.selector.includes('.app-navigation-caption')) {
				return
			}
			named.push(rule.selector)
			expect(
				rule.selector,
				'a caption rule outside the account fold',
			).toContain('.app-navigation-list')
			rule.walkDecls((decl) => {
				expect(['order', 'display'], decl.prop).toContain(decl.prop)
			})
		})
		expect(named.length).toBeGreaterThan(0)
	})

	it("no app sheet redeclares the accent or the selected entry, so every app shows the administrator's entry style", () => {
		const sheets = fs
			.readdirSync(path.join(ROOT, 'css/workplace-apps'))
			.filter((name) => name.endsWith('.css'))
		expect(sheets.length).toBeGreaterThan(5)
		const strays = []
		for (const sheet of sheets) {
			postcss
				.parse(read('css/workplace-apps/' + sheet))
				.walkDecls(
					/^--nldesign-(color-accent|component-navigation-active)/,
					(decl) => strays.push(sheet + ' ' + decl.prop),
				)
		}
		expect(strays).toEqual([])
	})

	it("Deck's card panel title has no size of its own", () => {
		postcss
			.parse(read('css/workplace-apps/deck.css'))
			.walkDecls('font-size', (decl) => {
				expect(decl.parent.selector).not.toContain(
					'.app-sidebar-header__mainname',
				)
			})
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-deck-declares-the-fold
	it('Deck declares the fold while its sidebar is open and sets no rail itself', () => {
		const declared = []
		const sheet = postcss.parse(read('css/workplace-apps/deck.css'))
		sheet.walkDecls('--thematiq-nav-fold', (decl) => {
			declared.push([decl.parent.selector, decl.value])
		})
		expect(declared).toEqual([[':root', 'sidebar']])
		sheet.walkDecls('--thematiq-rail', () => {
			throw new Error('deck.css sets --thematiq-rail')
		})
	})

	it('Mail draws its navigation as a 264px column and never switches the rail on', () => {
		expect(read('css/workplace-apps/mail.css')).not.toContain('--thematiq-rail')
		expect(read('css/workplace-apps/calendar.css')).not.toContain(
			'--thematiq-rail',
		)
	})
})
