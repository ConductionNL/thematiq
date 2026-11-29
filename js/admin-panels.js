/**
 * The pages of the Theming admin page (TqLayout, TqDonker and the others),
 * as panels of the one page, addressed by a URL hash (#layout, #dark).
 *
 * A panel is `<section class="thematiq-panel" data-thematiq-panel="<hash>" hidden>`
 * in templates/settings/admin.php. While it is open the overview is hidden,
 * the page header shows the panel's title, breadcrumb and line, the row under
 * the strip (#thematiq-tab-actions) its actions, and
 * each `data-thematiq-slot="<id>"` in the panel borrows that control's option
 * from the overview; closing gives everything back. The hash makes the
 * browser's back button and deep links work.
 *
 * `window.ThematiqPanels.register(hash, {title, crumbs, intro, actions, onOpen, onClose})`
 * describes a panel. `crumbs` are the steps between Thematiq and the page itself, which
 * the breadcrumb names `crumb` (the title when left out);
 * `intro` is the line under them, text or nodes; `actions` returns the buttons of the row under the strip.
 * A panel about one thing (one token set) is opened as `#<hash>/<argument>`; its
 * functions and `onOpen(section, argument)` receive the argument.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/design.md
 */
;(function thematiqPanels() {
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
	 * The page header's parts, and the row under the strip that holds a panel's actions.
	 *
	 * @return {object|null} The title, breadcrumb, line and actions, or null without a header.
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
	 * Show the panel's words and actions in the page header.
	 *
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
			actions: Array.prototype.slice.call(parts.actions.childNodes),
		}
		parts.title.textContent = resolve(config.title)
		var crumbs = resolve(config.crumbs)
		var steps = [
			[tr('Administration settings'), null],
			[tr('Themes and appearance'), '#'],
			['Thematiq', null],
		].concat(
			(crumbs || []).map(function (step) {
				return [step.text, step.href || null]
			}),
		)
		steps.push([resolve(config.crumb) || resolve(config.title), null])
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
		var intro = resolve(config.intro) || ''
		clearPills()
		if (Array.isArray(intro) === true) {
			parts.intro.replaceChildren.apply(parts.intro, intro)
		} else {
			parts.intro.textContent = intro
		}
		parts.actions.replaceChildren.apply(
			parts.actions,
			typeof config.actions === 'function' ? config.actions(argument) : [],
		)
	}

	/** The status pills a panel writes into its header line. */
	var PILLS = '.thematiq-dark-panel__status, .thematiq-set-panel__status'

	/**
	 * Empty the pills slot: the next panel's intro brings its own.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 * @return {void}
	 */
	function clearPills() {
		var slot = document.querySelector(
			'#thematiq-page-header .thematiq-page-header__pills',
		)
		if (slot !== null) {
			slot.replaceChildren()
		}
	}

	/**
	 * Lead the header line with the panel's status pills.
	 *
	 * TqDonker, TqTokenSet and the Components boards draw the pills first,
	 * then the breadcrumb, then the facts after the middle dot. The panels
	 * write pills and facts into the intro together, so every time the intro
	 * gets new content its pills move into the slot before the breadcrumb;
	 * an intro without pills empties the slot. The order in the document is
	 * the order on screen, for a screen reader as much as for the eye.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 * @return {void}
	 */
	function leadWithPills() {
		var root = document.getElementById('thematiq-page-header')
		if (root === null || typeof MutationObserver !== 'function') {
			return
		}
		var intro = root.querySelector('.thematiq-page-header__intro')
		var slot = root.querySelector('.thematiq-page-header__pills')
		if (intro === null || slot === null) {
			return
		}
		var observer = null
		var lead = function () {
			slot.replaceChildren.apply(
				slot,
				Array.prototype.slice.call(intro.children).filter(function (node) {
					return node.matches(PILLS)
				}),
			)
			// Moving the pills out is a change of the intro too: not one to answer.
			observer.takeRecords()
		}
		observer = new MutationObserver(function (records) {
			var changed = records.some(function (record) {
				return record.addedNodes.length > 0
			})
			if (changed === true || intro.childNodes.length === 0) {
				lead()
			}
		})
		observer.observe(intro, { childList: true })
		if (intro.querySelector(PILLS) !== null) {
			lead()
		}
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
		clearPills()
		parts.intro.replaceChildren.apply(parts.intro, saved.intro)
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
			var option = control.closest('.nldesign-option') || control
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
		if (typeof config.onClose === 'function') {
			config.onClose()
		}
		if (link !== null) {
			link.focus()
		}
	}

	/**
	 * The panel a tab's fragment lands on: in the tab's row under the strip
	 * (templates/settings/page-header.php) the landing panel's link carries the
	 * tab's own fragment, so #sets opens Own token sets.
	 *
	 * @spec openspec/changes/admin-settings-tabs-boards/specs/admin-settings/spec.md
	 * @param {string} hash The fragment's first part.
	 * @return {string} The landing panel, or the hash itself.
	 */
	function landing(hash) {
		if (panels[hash] !== undefined || hash === '') {
			return hash
		}
		var link = document.querySelector(
			'[data-thematiq-subtabs="' + hash + '"] a[href="#' + hash + '"]',
		)
		var prefix = 'thematiq-subtab-'
		return link !== null && link.id.indexOf(prefix) === 0
			? link.id.slice(prefix.length)
			: hash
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
		if (title !== null) {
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
		var list = document.createElement('div')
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
			var entry = document.createElement(
				item.href !== undefined ? 'a' : 'button',
			)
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
				entry.type = 'button'
				entry.addEventListener('click', function () {
					shut(false)
					item.run()
				})
			}
			var name = document.createElement('strong')
			name.textContent = item.text
			var hint = document.createElement('span')
			hint.textContent = item.hint
			entry.appendChild(name)
			entry.appendChild(hint)
			list.appendChild(entry)
		})
		toggle.addEventListener('click', function (event) {
			event.stopPropagation()
			if (list.hidden === false) {
				shut(false)
				return
			}
			list.hidden = false
			toggle.setAttribute('aria-expanded', 'true')
			if (list.firstChild !== null) {
				list.firstChild.focus()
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

	leadWithPills()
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
		menu: menu,
	}
})()
