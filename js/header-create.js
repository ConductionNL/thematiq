/**
 * Header style "workplace": the Quick add button in the top bar, directly
 * after the search field (before the bell in a bar without one), on every
 * page, as the apps menu button is (boards MlInbox, ClWeek, TbBoard,
 * AppMenuQuickActions). No app gets a button of its own. A 44px round button
 * with a plus opens a menu of what the person can create.
 *
 * The menu lists the apps menu's own Create actions
 * (`window.thematiqCreateActions`, shared by js/app-menu.js), so both list
 * the same things in the same order. They are fetched on the first open, so
 * drawing the button asks nothing. Without that source, or with the Create
 * button switched off (`showCreateButton`, shared as `button`), no button is
 * drawn. Whether the apps menu draws its Create row does not matter here.
 *
 * A LABELLED BUTTON. A set that wants a written button (board kvk/Header: a
 * "Nieuwe zaak" button instead of the round plus) says so with the custom
 * property `--thematiq-quick-add-labelled: 1` in its override sheet. Then the
 * button carries a visible label, named after what the open app creates: the
 * text of the app navigation's own create button when the app has one, else
 * the menu's title. The label is the button's accessible name, so no
 * `aria-label` contradicts what is written. Every other set keeps the round,
 * unlabelled button exactly as before.
 *
 * ONE WORD ON EVERY PAGE. A set whose board writes the same word on every
 * page (board conduction/Header: "Nieuw") adds
 * `--thematiq-quick-add-generic-label: 1`. Then the written button reads
 * "New" (translated), whatever the open app creates.
 *
 * ONLY WITH THE APP'S OWN. A set that draws the button only where the open
 * app creates something of its own (board kvk/LpStart: no create button on
 * the start page) says so with `--thematiq-quick-add-own-only: 1`. Then the
 * button is hidden while the open app has no create button of its own, and
 * shows again when the app draws one. Default off: the button on every page.
 * A page without app navigation may declare its own create action as an
 * element with `data-page-create` (a hidden link, its text the label): it
 * counts as the open app's create button (boards zuidwaard/LpSales,
 * LpPlanner, LpFinance: Nieuwe lead, Nieuwe klus, Nieuwe factuur).
 *
 * WHAT IT OFFERS. A set or an administrator may name the entries
 * (`create_items` in the `app_menu` block): the open app's own create action,
 * a Files kind, or a page, each with a label and a glyph. The apps menu
 * shares them in place of the Files creators; without them nothing changes.
 *
 * MOST USED FIRST, THE REST UNDER MORE. The menu shows the entries this
 * person picked most often first (counted in this browser, by name; ties
 * keep the shared order) and the first VISIBLE of them; the rest sit in a
 * "More" fold-out at the end of the menu. More opens with Enter, Space,
 * a click or Arrow Right and closes with Escape or Arrow Left, focus going
 * back to More. Apps add their own create actions as Nextcloud 35 app-menu
 * actions (navigation entries of type `action`), which the shared list
 * already carries, so this script names no app.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-every-page-shows-the-create-button-in-the-bar-req-tqqa-003
 * @spec openspec/changes/header-create-items/specs/workplace-quick-add/spec.md
 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-the-create-button-stands-directly-right-of-the-search
 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-a-page-without-app-navigation-declares-its-own-create-action
 */
;(function thematiqHeaderCreateInit() {
	var BLOCK = 'thematiq-quick-add'
	var SVG_NS = 'http://www.w3.org/2000/svg'
	var PLUS = 'M12 5v14M5 12h14'
	var LABELLED = '--thematiq-quick-add-labelled'
	var OWN_ONLY = '--thematiq-quick-add-own-only'
	var GENERIC = '--thematiq-quick-add-generic-label'
	// The open app's create button, or a create action the page declares
	// for the bar where it has no app navigation (a Launchpad start page:
	// a hidden `[data-page-create]` link). The first in the page counts.
	var APP_CREATE = '#app-navigation-vue .app-navigation-new, [data-page-create]'
	// Nextcloud's search: the mounted menu, or the placeholder it replaces.
	// In the end of the bar up to Nextcloud 34, in `.header-center` from 35.
	var SEARCH = ':is(.unified-search-menu, #unified-search)'
	// Entries shown before the More fold-out.
	var VISIBLE = 6
	// This browser's pick counts, by entry name.
	var USES = 'thematiq-quick-add-uses'
	var MORE = 'M6 12h.01M12 12h.01M18 12h.01'

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqHeaderCreateMain)
	} else {
		thematiqHeaderCreateMain()
	}

	/**
	 * Draw an icon as a line: unfilled, with round joins and ends.
	 *
	 * @param {SVGElement} svg The icon.
	 * @param {number} [width] The line's width, 1.75 by default.
	 */
	function strokeIcon(svg, width) {
		// Named, so the header's solid-fill rule leaves the line unfilled.
		svg.setAttribute('class', 'thematiq-icon-line')
		svg.setAttribute('fill', 'none')
		svg.setAttribute('stroke', 'currentColor')
		svg.setAttribute('stroke-width', String(width || 1.75))
		svg.setAttribute('stroke-linejoin', 'round')
		svg.setAttribute('stroke-linecap', 'round')
	}

	/**
	 * An icon: a filled path, or the board's stroked plus.
	 *
	 * @param {string} d The path data.
	 * @param {boolean} stroked Draw the path as a line.
	 * @param {number} size The size in px.
	 * @param {number} [width] The line's width, 1.75 by default.
	 * @return {SVGElement} The icon.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function icon(d, stroked, size, width) {
		var svg = document.createElementNS(SVG_NS, 'svg')
		svg.setAttribute('viewBox', '0 0 24 24')
		svg.setAttribute('width', String(size))
		svg.setAttribute('height', String(size))
		svg.setAttribute('aria-hidden', 'true')
		if (stroked) {
			strokeIcon(svg, width)
		} else {
			svg.setAttribute('fill', 'currentColor')
		}
		svg.appendChild(iconPath(d))
		return svg
	}

	/**
	 * The path element of an icon.
	 *
	 * @param {string} d The path data.
	 * @return {SVGElement} The path.
	 */
	function iconPath(d) {
		var path = document.createElementNS(SVG_NS, 'path')
		path.setAttribute('d', d)
		return path
	}

	/**
	 * This browser's pick counts by entry name; empty when storage is off.
	 *
	 * @return {object} Name to count.
	 * @spec openspec/specs/workplace-quick-add/spec.md
	 */
	function uses() {
		try {
			var stored = JSON.parse(window.localStorage.getItem(USES) || '{}')
			return stored && typeof stored === 'object' ? stored : {}
		} catch (e) {
			return {}
		}
	}

	/**
	 * Count one pick of an entry.
	 *
	 * @param {string} name The entry's name.
	 * @spec openspec/specs/workplace-quick-add/spec.md
	 */
	function countUse(name) {
		try {
			var counts = uses()
			counts[name] = (Number(counts[name]) || 0) + 1
			window.localStorage.setItem(USES, JSON.stringify(counts))
		} catch (e) {
			// Storage off: the order stays the shared one.
		}
	}

	/**
	 * The entries, most picked first; ties keep the shared order.
	 *
	 * @param {Array<object>} entries The shared entries.
	 * @return {Array<object>} The same entries, reordered.
	 * @spec openspec/specs/workplace-quick-add/spec.md
	 */
	function mostUsedFirst(entries) {
		var counts = uses()
		return entries
			.map(function (entry, index) {
				return {
					entry: entry,
					index: index,
					count: Number(counts[entry.name]) || 0,
				}
			})
			.sort(function (a, b) {
				return b.count - a.count || a.index - b.index
			})
			.map(function (item) {
				return item.entry
			})
	}

	/**
	 * Draw a divider before an entry whose group differs from the entry above
	 * it in the same list (create-menu-one-entry-per-kind 2.1): files, then
	 * the appointment, then the rest. Entries without a group, the first entry
	 * of a list and the first one under More get none.
	 *
	 * @param {HTMLElement} target The list the entry is added to.
	 * @param {string|undefined} group The entry's group.
	 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-the-new-menu-draws-a-line-between-groups-req-tqqa-023
	 */
	function divideGroups(target, group) {
		var above = target.lastElementChild
		var before =
			above && above.getAttribute('role') === 'menuitem'
				? above.getAttribute('data-group')
				: null
		if (changesGroup(before, group)) {
			target.appendChild(groupDivider())
		}
	}

	/**
	 * Whether an entry starts a new group under an entry of another group.
	 *
	 * @param {string|null} before The group of the entry above, or null when there is none.
	 * @param {*} group The entry's group.
	 * @return {boolean} True when both have a group and the groups differ.
	 */
	function changesGroup(before, group) {
		return (
			typeof group === 'string'
			&& group !== ''
			&& before !== null
			&& before !== ''
			&& before !== group
		)
	}

	/**
	 * The line between two groups of entries.
	 *
	 * @return {HTMLElement} The divider.
	 */
	function groupDivider() {
		var divider = document.createElement('div')
		divider.className = BLOCK + '__divider'
		divider.setAttribute('role', 'separator')
		// Styled here, not in header-workplace.css: the layout sheets a page
		// pays for sit at their byte budget (tests/vitest/layoutBudget.spec.js).
		divider.style.cssText =
			'height:0;margin:4px 8px;border-top:1px solid var(--color-border)'
		return divider
	}

	/**
	 * Whether the active set asks for a written button.
	 *
	 * @return {boolean} True when the set's sheet sets the custom property to 1.
	 * @spec openspec/changes/kvk-header-end/specs/token-sets/spec.md
	 */
	function labelled() {
		return setAsks(LABELLED)
	}

	/**
	 * Whether the active set sets a custom property to 1.
	 *
	 * @param {string} property The custom property.
	 * @return {boolean} True when the set's sheet sets it to 1.
	 * @spec openspec/changes/quick-add-own-only/specs/workplace-quick-add/spec.md
	 */
	function setAsks(property) {
		if (typeof window.getComputedStyle !== 'function') {
			return false
		}
		var value = window
			.getComputedStyle(document.documentElement)
			.getPropertyValue(property)
		return String(value).trim() === '1'
	}

	/**
	 * The open app's own create button text, or '' without one.
	 *
	 * @return {string} The text.
	 * @spec openspec/changes/quick-add-own-only/specs/workplace-quick-add/spec.md
	 */
	function ownCreate() {
		var own = document.querySelector(APP_CREATE)
		return own
			? String(own.textContent || '')
					.replace(/\s+/g, ' ')
					.trim()
			: ''
	}

	/**
	 * The label of a written button: "New" when the set asks for one word on
	 * every page, else the open app's own create button, else the menu's
	 * title.
	 *
	 * @param {object} source The shared Create actions.
	 * @return {string} The label.
	 * @spec openspec/changes/kvk-header-end/specs/token-sets/spec.md
	 * @spec openspec/specs/workplace-quick-add/spec.md
	 */
	function labelOf(source) {
		if (setAsks(GENERIC)) {
			return t('thematiq', 'New')
		}
		return ownCreate() || source.title || t('thematiq', 'Quick add')
	}

	/**
	 * Build the button and its menu, and wire them.
	 *
	 * @param {object} source The shared Create actions.
	 * @return {HTMLElement} The wrapper holding both.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function build(source) {
		var wrap = document.createElement('div')
		wrap.className = BLOCK
		var button = buildButton(source, wrap)
		wrap.appendChild(button)
		var panel = buildPanel(source, button)
		wrap.appendChild(panel)

		var status = document.createElement('p')
		status.className = BLOCK + '__status'
		status.setAttribute('role', 'status')

		var loaded = null
		var moreButton = null
		var moreGroup = null
		var items = function () {
			return Array.prototype.slice
				.call(panel.querySelectorAll('[role="menuitem"]'))
				.filter(function (item) {
					return (
						moreGroup === null
						|| !moreGroup.contains(item)
						|| !moreGroup.hidden
					)
				})
		}
		var foldMore = function (open, focus) {
			if (moreButton === null) {
				return
			}
			moreGroup.hidden = !open
			moreButton.setAttribute('aria-expanded', open ? 'true' : 'false')
			if (focus) {
				var first = moreGroup.querySelector('[role="menuitem"]')
				;(open && first ? first : moreButton).focus()
			}
		}
		var close = function (refocus) {
			foldMore(false, false)
			panel.hidden = true
			button.setAttribute('aria-expanded', 'false')
			if (refocus) {
				button.focus()
			}
		}
		var fill = function (entries) {
			panel.textContent = ''
			if (entries.length === 0) {
				status.textContent = t('thematiq', 'Nothing to create here.')
				panel.appendChild(status)
				return
			}
			var target = panel
			moreButton = null
			moreGroup = null
			mostUsedFirst(entries).forEach(function (entry, index) {
				if (index === VISIBLE) {
					var more = buildMoreEntry(function () {
						foldMore(moreGroup.hidden, true)
					})
					moreButton = more.button
					moreGroup = more.group
					panel.appendChild(moreButton)
					panel.appendChild(moreGroup)
					target = moreGroup
				}
				var item = buildMenuItem(entry)
				item.addEventListener('click', function () {
					countUse(entry.name)
					close(false)
					entry.run(function () {
						status.textContent = source.failed
						panel.appendChild(status)
						panel.hidden = false
						button.setAttribute('aria-expanded', 'true')
					})
				})
				divideGroups(target, entry.group)
				target.appendChild(item)
			})
		}
		var open = function () {
			panel.hidden = false
			button.setAttribute('aria-expanded', 'true')
			if (loaded === null) {
				loaded = Promise.resolve(source.list()).then(fill, function () {
					fill([])
				})
			}
			loaded.then(function () {
				var first = items()[0]
				if (first && !panel.hidden) {
					first.focus()
				}
			})
		}

		button.addEventListener('click', function () {
			if (panel.hidden) {
				open()
			} else {
				close(false)
			}
		})
		panel.addEventListener('keydown', function (event) {
			var list = items()
			var at = list.indexOf(document.activeElement)
			var action = menuKeyAction(event.key, {
				count: list.length,
				inMore:
					moreGroup !== null && moreGroup.contains(document.activeElement),
				onMore: document.activeElement === moreButton,
			})
			if (action === null) {
				return
			}
			if (action !== 'leave') {
				event.preventDefault()
			}
			if (action === 'fold-and-focus') {
				foldMore(false, true)
			} else if (action === 'close-and-focus') {
				close(true)
			} else if (action === 'open-more') {
				foldMore(true, true)
			} else if (action === 'next') {
				list[(at + 1) % list.length].focus()
			} else if (action === 'previous') {
				list[(at - 1 + list.length) % list.length].focus()
			} else {
				close(false)
			}
		})
		document.addEventListener('click', function (event) {
			if (!panel.hidden && !wrap.contains(event.target)) {
				close(false)
			}
		})

		return wrap
	}

	/**
	 * The Create button, with its label when the set asks for one.
	 *
	 * @param {object} source The shared Create actions.
	 * @param {HTMLElement} wrap The wrapper, marked labelled when the button has a label.
	 * @return {HTMLButtonElement} The button.
	 */
	function buildButton(source, wrap) {
		var button = document.createElement('button')
		button.type = 'button'
		button.className = BLOCK + '__button'
		button.setAttribute('aria-label', t('thematiq', 'Quick add'))
		button.setAttribute('aria-haspopup', 'menu')
		button.setAttribute('aria-expanded', 'false')
		button.appendChild(icon(PLUS, true, 22))
		if (labelled()) {
			var label = document.createElement('span')
			label.className = BLOCK + '__label'
			label.textContent = labelOf(source)
			button.appendChild(label)
			button.removeAttribute('aria-label')
			wrap.classList.add(BLOCK + '--labelled')
		}
		return button
	}

	/**
	 * The hidden menu the button opens.
	 *
	 * @param {object} source The shared Create actions.
	 * @param {HTMLButtonElement} button The button, which names the menu in aria-controls.
	 * @return {HTMLElement} The menu.
	 */
	function buildPanel(source, button) {
		var panel = document.createElement('div')
		panel.className = BLOCK + '__menu'
		panel.id = BLOCK + '-menu'
		panel.setAttribute('role', 'menu')
		panel.setAttribute('aria-label', source.title || t('thematiq', 'Quick add'))
		panel.hidden = true
		button.setAttribute('aria-controls', panel.id)
		return panel
	}

	/**
	 * The "More" entry and the hidden group of the entries behind it.
	 *
	 * @param {Function} toggle Called when the entry is clicked.
	 * @return {{button: HTMLButtonElement, group: HTMLElement}} The entry and its group.
	 */
	function buildMoreEntry(toggle) {
		var button = document.createElement('button')
		button.type = 'button'
		button.className = BLOCK + '__item ' + BLOCK + '__more'
		button.setAttribute('role', 'menuitem')
		button.setAttribute('aria-haspopup', 'true')
		button.setAttribute('aria-expanded', 'false')
		button.tabIndex = -1
		var mark = document.createElement('span')
		mark.className = BLOCK + '__mark'
		mark.appendChild(icon(MORE, true, 18, 2.5))
		var name = document.createElement('span')
		name.textContent = t('thematiq', 'More')
		button.appendChild(mark)
		button.appendChild(name)
		var group = document.createElement('div')
		group.className = BLOCK + '__more-group'
		group.id = BLOCK + '-more'
		group.setAttribute('role', 'group')
		group.setAttribute('aria-label', t('thematiq', 'More'))
		group.hidden = true
		button.setAttribute('aria-controls', group.id)
		button.addEventListener('click', function (event) {
			event.stopPropagation()
			toggle()
		})
		return { button: button, group: group }
	}

	/**
	 * One entry of the menu: its icon and name, and its group as a data attribute.
	 *
	 * @param {{icon: string, stroke: number, name: string, group: string}} entry The Create action.
	 * @return {HTMLButtonElement} The menu item, without a click handler.
	 */
	function buildMenuItem(entry) {
		var item = document.createElement('button')
		item.type = 'button'
		item.className = BLOCK + '__item'
		item.setAttribute('role', 'menuitem')
		item.tabIndex = -1
		var mark = document.createElement('span')
		mark.className = BLOCK + '__mark'
		var stroke = typeof entry.stroke === 'number' ? entry.stroke : 0
		mark.appendChild(icon(entry.icon, stroke > 0, 18, stroke))
		var name = document.createElement('span')
		name.textContent = entry.name
		item.appendChild(mark)
		item.appendChild(name)
		if (typeof entry.group === 'string' && entry.group !== '') {
			item.setAttribute('data-group', entry.group)
		}
		return item
	}

	/**
	 * What a key does in the open menu.
	 *
	 * @param {string} key The key.
	 * @param {{count: number, inMore: boolean, onMore: boolean}} where How many items there are, and
	 *   whether the focus is in the More group or on its entry.
	 * @return {string|null} `fold-and-focus`, `close-and-focus`, `open-more`, `next`, `previous`,
	 *   `leave` (Tab), or null when the key does nothing here.
	 */
	function menuKeyAction(key, where) {
		if (key === 'Escape') {
			return where.inMore ? 'fold-and-focus' : 'close-and-focus'
		}
		if (key === 'ArrowRight' && where.onMore) {
			return 'open-more'
		}
		if (key === 'ArrowLeft' && where.inMore) {
			return 'fold-and-focus'
		}
		if (key === 'ArrowDown' && where.count > 0) {
			return 'next'
		}
		if (key === 'ArrowUp' && where.count > 0) {
			return 'previous'
		}
		return key === 'Tab' ? 'leave' : null
	}

	/**
	 * Whether the button no longer stands directly after the bar's search.
	 *
	 * @param {HTMLElement} wrap The button's wrapper.
	 * @return {boolean} True when a search is in the bar and the button does not follow it.
	 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-the-create-button-stands-directly-right-of-the-search
	 */
	function misplaced(wrap) {
		var search = document.querySelector('#header ' + SEARCH)
		return search !== null && search.nextElementSibling !== wrap
	}

	/**
	 * Draw the button directly after the bar's search on every page (before
	 * the bell in a bar without one), once the apps menu has shared its
	 * Create actions with the Create button on, and keep it there.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md
	 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-every-page-shows-the-create-button-in-the-bar-req-tqqa-003
	 */
	function thematiqHeaderCreateMain() {
		if (typeof t !== 'function') {
			return
		}

		var wrap = null
		var ownOnly = setAsks(OWN_ONLY)
		var place = function () {
			var source = window.thematiqCreateActions
			if (
				!source
				|| typeof source.list !== 'function'
				|| source.button !== true
			) {
				return
			}
			if (wrap === null) {
				wrap = build(source)
			}
			var label = wrap.querySelector('.' + BLOCK + '__label')
			if (label !== null && label.textContent !== labelOf(source)) {
				label.textContent = labelOf(source)
			}
			var hide = ownOnly && ownCreate() === ''
			if (wrap.hidden !== hide) {
				// The bar's rules give the wrapper `display: flex`; the
				// style property keeps it out of every shared sheet.
				wrap.hidden = hide
				wrap.style.display = hide ? 'none' : ''
			}
			var search = document.querySelector('#header ' + SEARCH)
			if (search !== null && search.parentNode !== null) {
				if (search.nextElementSibling !== wrap) {
					search.parentNode.insertBefore(wrap, search.nextElementSibling)
				}
				return
			}
			var end = document.querySelector('#header .header-end')
			if (end === null || end.contains(wrap)) {
				return
			}
			var bell = end.querySelector(':scope > #notifications')
			end.insertBefore(wrap, bell)
		}

		place()
		document.addEventListener('thematiq:create-actions', place)
		// Nextcloud re-renders the bar's end after this script on some pages.
		if (typeof MutationObserver === 'function') {
			var header = document.getElementById('header')
			if (header !== null) {
				new MutationObserver(function () {
					if (
						wrap !== null
						&& (!document.contains(wrap) || misplaced(wrap))
					) {
						place()
					}
				}).observe(header, { childList: true, subtree: true })
			}
			// A written button follows the open app's create button, which the
			// app draws after this script.
			var content =
				document.getElementById('content')
				|| document.getElementById('content-vue')
			if (content !== null) {
				new MutationObserver(function () {
					if (
						wrap !== null
						&& (ownOnly
							|| wrap.querySelector('.' + BLOCK + '__label') !== null)
					) {
						place()
					}
				}).observe(content, { childList: true, subtree: true })
			}
		}
	}
})()
