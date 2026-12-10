/**
 * The pages of the Theming admin page (TqLayout, TqDark and the others),
 * as panels of the one page, addressed by a URL hash (#layout, #dark).
 *
 * A panel is `<section class="thematiq-panel" data-thematiq-panel="<hash>" hidden>`
 * in templates/settings/admin.php. While it is open the overview is hidden,
 * the page header shows the panel's title and breadcrumb with the page's scope
 * after them, the row under the strip its lead line (#thematiq-lead-line, with
 * the panel's status pills) and its actions (#thematiq-tab-actions), and
 * each `data-thematiq-slot="<id>"` in the panel borrows that control's option
 * from the overview; closing gives everything back. With no panel open the head
 * names the open tab the same way (dressTab). The hash makes the
 * browser's back button and deep links work.
 *
 * `window.ThematiqPanels.register(hash, {title, crumbs, intro, actions, onOpen, onClose})`
 * describes a panel. `crumbs` are the steps between Thematiq and the page itself, which
 * the breadcrumb names `crumb` (the title when left out);
 * `intro` is the lead line of the row under the strip, text or nodes; `actions` returns that row's buttons.
 * A panel about one thing (one token set) is opened as `#<hash>/<argument>`; its
 * functions and `onOpen(section, argument)` receive the argument.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/design.md
 */
;(function thematiqPanels() {
	// The start of the page: General, with the Active token set and the Token sets table.
	var GENERAL = '#general'
	var panels = {}
	var current = null
	var argument = ''
	var borrowed = []
	var saved = null

	/**
	 * A translated string of the app.
	 *
	 * @param {string} text The English text.
	 * @return {string} The text in the reader's language.
	 */
	function tr(text) {
		return typeof window.t === 'function' ? window.t('thematiq', text) : text
	}

	/**
	 * The page header's parts, and the row under the strip that holds a panel's lead line and actions.
	 *
	 * @return {object|null} The title, breadcrumb, line, lead and actions, or null without a header.
	 */
	function header() {
		var root = document.getElementById('thematiq-page-header')
		if (root === null) {
			return null
		}
		return {
			title: root.querySelector('.thematiq-page-header__title'),
			crumbs: root.querySelector('.thematiq-page-header__crumbs'),
			intro: root.querySelector('.thematiq-page-header__intro'),
			lead: document.getElementById('thematiq-lead-line'),
			actions: document.getElementById('thematiq-tab-actions'),
		}
	}

	/**
	 * A breadcrumb step: a link, the current page, or plain text.
	 *
	 * @param {string} text The step.
	 * @param {string|null} href Where it leads, or null.
	 * @param {boolean} last Whether it is the current page.
	 * @return {HTMLElement} The step.
	 */
	function crumb(text, href, last) {
		var el = document.createElement(href !== null ? 'a' : 'span')
		el.textContent = text
		if (href !== null) {
			el.setAttribute('href', href)
		}
		if (last === true) {
			el.setAttribute('aria-current', 'page')
		}
		return el
	}

	/**
	 * A panel's setting, called with the open argument when it is a function.
	 *
	 * @param {*} value The setting.
	 * @return {*} Its value.
	 */
	function resolve(value) {
		return typeof value === 'function' ? value(argument) : value
	}

	/**
	 * Write the head as every tab and panel draws it: the title, the breadcrumb to it and the page's scope.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
	 * @param {object} parts The page header's parts.
	 * @param {string} title The title.
	 * @param {Array<{text: string, href: (string|undefined)}>|undefined} crumbs The steps between Thematiq and the page.
	 * @param {string} last The breadcrumb's name for the page itself.
	 * @return {void}
	 */
	function drawHead(parts, title, crumbs, last) {
		parts.title.textContent = title
		var steps = [
			[tr('Administration settings'), null],
			[tr('Themes and appearance'), GENERAL],
			['Thematiq', null],
		].concat(
			(crumbs || []).map(function (step) {
				// A bare `#` would only close the panel; it means General, which lists the token sets.
				return [step.text, step.href === '#' ? GENERAL : step.href || null]
			}),
		)
		steps.push([last, null])
		parts.crumbs.replaceChildren()
		steps.forEach(function (step, index) {
			if (index > 0) {
				var slash = document.createElement('span')
				slash.setAttribute('aria-hidden', 'true')
				slash.textContent = '/'
				parts.crumbs.appendChild(slash)
			}
			parts.crumbs.appendChild(
				crumb(step[0], step[1], index === steps.length - 1),
			)
		})
		parts.intro.textContent = tr('applies to the whole organisation')
	}

	/**
	 * With no panel open, name the open tab in the head (js/admin-tabs.js), so every tab's head
	 * looks alike and its title is the tab's label.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
	 * @return {void}
	 */
	function dressTab() {
		var parts = header()
		var id = document.documentElement.dataset.thematiqOpenTab
		var button =
			id !== undefined
				? document.querySelector('[data-thematiq-tab-button="' + id + '"]')
				: null
		if (parts === null || current !== null || button === null) {
			return
		}
		var label = button.textContent.trim()
		drawHead(parts, label, [], label)
	}

	/**
	 * Show the panel's words in the page header and its lead line and actions in the row under the strip.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
	 * @param {object} config The panel.
	 * @return {void}
	 */
	function dressHeader(config) {
		var parts = header()
		if (parts === null) {
			return
		}
		saved = {
			title: parts.title.textContent,
			crumbs: Array.prototype.slice.call(parts.crumbs.childNodes),
			intro: Array.prototype.slice.call(parts.intro.childNodes),
			lead: Array.prototype.slice.call(parts.lead.childNodes),
			actions: Array.prototype.slice.call(parts.actions.childNodes),
		}
		drawHead(
			parts,
			resolve(config.title),
			resolve(config.crumbs),
			resolve(config.crumb) || resolve(config.title),
		)
		var intro = resolve(config.intro) || ''
		if (Array.isArray(intro) === true) {
			parts.lead.replaceChildren.apply(parts.lead, intro)
		} else {
			parts.lead.textContent = intro
		}
		parts.actions.replaceChildren.apply(
			parts.actions,
			typeof config.actions === 'function' ? config.actions(argument) : [],
		)
	}

	/**
	 * Give the page header its own words and actions back.
	 *
	 * @return {void}
	 */
	function undressHeader() {
		var parts = header()
		if (parts === null || saved === null) {
			return
		}
		parts.title.textContent = saved.title
		parts.crumbs.replaceChildren.apply(parts.crumbs, saved.crumbs)
		parts.intro.replaceChildren.apply(parts.intro, saved.intro)
		parts.lead.replaceChildren.apply(parts.lead, saved.lead)
		parts.actions.replaceChildren.apply(parts.actions, saved.actions)
		saved = null
	}

	/**
	 * Borrow the overview's options into the panel's slots.
	 *
	 * @param {HTMLElement} section The panel.
	 * @return {void}
	 */
	function borrow(section) {
		section.querySelectorAll('[data-thematiq-slot]').forEach(function (slot) {
			var control = document.getElementById(
				slot.getAttribute('data-thematiq-slot'),
			)
			if (control === null) {
				return
			}
			// A switch drawn inside its own label travels with it, so it keeps its name and text.
			var option =
				control.closest('.nldesign-option') || control.closest('label') || control
			borrowed.push({
				option: option,
				parent: option.parentNode,
				next: option.nextSibling,
			})
			slot.appendChild(option)
		})
	}

	/**
	 * Give the borrowed options back to the overview, where they were.
	 *
	 * @return {void}
	 */
	function giveBack() {
		borrowed.reverse().forEach(function (entry) {
			entry.parent.insertBefore(entry.option, entry.next)
		})
		borrowed = []
	}

	/**
	 * Whether focus is on a tab of the strip. A tab that opens or leaves a panel
	 * (Own sets and gallery lands on #own-sets) keeps focus on itself, so the
	 * arrow keys go on walking the strip (admin-settings: the tab strip wraps
	 * and holds still).
	 *
	 * @return {boolean} Whether a tab button has focus.
	 */
	function focusOnTab() {
		var active = document.activeElement
		return (
			active !== null
			&& typeof active.hasAttribute === 'function'
			&& active.hasAttribute('data-thematiq-tab-button')
		)
	}

	/**
	 * Close the open panel and show the overview.
	 *
	 * @return {void}
	 */
	function close() {
		if (current === null) {
			return
		}
		var hash = current
		var link = document.querySelector(
			'a[href="#' + (argument !== '' ? hash + '/' + argument : hash) + '"]',
		)
		var config = panels[hash]
		var section = document.querySelector(
			'section[data-thematiq-panel="' + hash + '"]',
		)
		giveBack()
		undressHeader()
		if (section !== null) {
			section.hidden = true
		}
		delete document.documentElement.dataset.thematiqOpenPanel
		current = null
		argument = ''
		dressTab()
		if (typeof config.onClose === 'function') {
			config.onClose()
		}
		if (link !== null && focusOnTab() === false) {
			link.focus()
		}
	}

	/**
	 * The panel a tab's fragment lands on: the tab's list of panels
	 * (templates/settings/page-header.php) marks its landing panel, so #sets
	 * opens Own token sets.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 * @param {string} hash The fragment's first part.
	 * @return {string} The landing panel, or the hash itself.
	 */
	function landing(hash) {
		if (panels[hash] !== undefined || hash === '') {
			return hash
		}
		var entry = document.querySelector(
			'[data-thematiq-subtabs="' + hash + '"] [data-thematiq-landing]',
		)
		return entry !== null ? entry.getAttribute('data-thematiq-subtab') : hash
	}

	/**
	 * Open a panel.
	 *
	 * @param {string} target The panel's hash without the #, perhaps followed by `/<argument>`.
	 * @return {boolean} Whether a panel opened.
	 */
	function open(target) {
		var cut = String(target).indexOf('/')
		var hash = landing(
			cut === -1 ? String(target) : String(target).slice(0, cut),
		)
		var wanted =
			cut === -1 ? '' : decodeURIComponent(String(target).slice(cut + 1))
		var config = panels[hash]
		var section = document.querySelector(
			'section[data-thematiq-panel="' + hash + '"]',
		)
		if (config === undefined || section === null) {
			return false
		}
		if (current === hash && argument === wanted) {
			return true
		}
		close()
		current = hash
		argument = wanted
		document.documentElement.dataset.thematiqOpenPanel = hash
		section.hidden = false
		borrow(section)
		dressHeader(config)
		if (typeof config.onOpen === 'function') {
			config.onOpen(section, argument)
		}
		window.scrollTo(0, 0)
		var title = document.querySelector(
			'#thematiq-page-header .thematiq-page-header__title',
		)
		if (title !== null && focusOnTab() === false) {
			title.setAttribute('tabindex', '-1')
			title.focus()
		}
		return true
	}

	/**
	 * Follow the hash: open its panel, or show the overview.
	 *
	 * @return {void}
	 */
	function follow() {
		var hash = window.location.hash.replace(/^#/, '')
		if (open(hash) === false) {
			close()
		}
	}

	/**
	 * Describe a panel; a page opened on its hash opens it at once.
	 *
	 * @param {string} hash The panel's hash, without the #.
	 * @param {object} config The panel.
	 * @return {void}
	 */
	function register(hash, config) {
		panels[hash] = config
		var wanted = window.location.hash.replace(/^#/, '')
		if (
			wanted === hash
			|| wanted.indexOf(hash + '/') === 0
			|| (wanted !== hash && landing(wanted) === hash)
		) {
			open(wanted)
		}
	}

	/**
	 * A header button that opens a menu of actions: a link (`href`) or a press (`run`) each,
	 * with a line under its name. Escape closes it and gives focus back, the arrow keys move.
	 *
	 * @param {string} label The button's text.
	 * @param {Array<{text: string, hint: string, href: (string|undefined), run: (Function|undefined)}>} items The actions.
	 * @return {HTMLElement} The button with its menu.
	 */
	function menu(label, items) {
		var wrap = document.createElement('div')
		wrap.className = 'thematiq-page-header__menu-wrap'
		var toggle = document.createElement('button')
		toggle.type = 'button'
		toggle.className = 'thematiq-page-header__action thematiq-page-header__more'
		toggle.textContent = label
		toggle.dataset.thematiqIcon = 'chevron-down'
		toggle.setAttribute('aria-haspopup', 'true')
		toggle.setAttribute('aria-expanded', 'false')
		// A list with one presentational item per entry: the ARIA menu pattern, as the boards draw it.
		var list = document.createElement('ul')
		list.className = 'thematiq-page-header__menu'
		list.setAttribute('role', 'menu')
		list.hidden = true
		var shut = function (focus) {
			if (list.hidden === true) {
				return
			}
			list.hidden = true
			toggle.setAttribute('aria-expanded', 'false')
			if (focus === true) {
				toggle.focus()
			}
		}
		items.forEach(function (item) {
			// Every entry is a link, as the boards draw them; a press is a link that runs its action.
			var entry = document.createElement('a')
			entry.className = 'thematiq-page-header__menu-item'
			entry.setAttribute('role', 'menuitem')
			if (item.href !== undefined) {
				entry.href = item.href
				if (
					item.href.charAt(0) !== '#'
					&& item.href.indexOf('download=1') === -1
				) {
					entry.target = '_blank'
					entry.rel = 'noopener noreferrer'
				}
			} else {
				entry.href = '#'
				entry.addEventListener('click', function (event) {
					event.preventDefault()
					shut(false)
					item.run()
				})
				entry.addEventListener('keydown', function (event) {
					if (event.key === ' ') {
						event.preventDefault()
						entry.click()
					}
				})
			}
			var name = document.createElement('strong')
			name.textContent = item.text
			var hint = document.createElement('span')
			hint.textContent = item.hint
			entry.appendChild(name)
			entry.appendChild(hint)
			var holder = document.createElement('li')
			holder.setAttribute('role', 'none')
			holder.appendChild(entry)
			list.appendChild(holder)
		})
		toggle.addEventListener('click', function (event) {
			event.stopPropagation()
			if (list.hidden === false) {
				shut(false)
				return
			}
			list.hidden = false
			toggle.setAttribute('aria-expanded', 'true')
			var first = list.querySelector('[role="menuitem"]')
			if (first !== null) {
				first.focus()
			}
		})
		list.addEventListener('keydown', function (event) {
			var entries = Array.prototype.slice.call(
				list.querySelectorAll('[role="menuitem"]'),
			)
			var at = entries.indexOf(document.activeElement)
			if (event.key === 'Escape') {
				event.preventDefault()
				shut(true)
			} else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
				event.preventDefault()
				entries[
					(at + (event.key === 'ArrowDown' ? 1 : entries.length - 1))
						% entries.length
				].focus()
			}
		})
		document.addEventListener('click', function () {
			shut(false)
		})
		wrap.appendChild(toggle)
		wrap.appendChild(list)
		return wrap
	}

	window.addEventListener('hashchange', follow)

	window.ThematiqPanels = {
		register: register,
		open: open,
		close: close,
		current: function () {
			return current
		},
		argument: function () {
			return argument
		},
		dressTab: dressTab,
		menu: menu,
	}
})()
