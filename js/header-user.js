/**
 * Header style "workplace": the name and the role of the signed-in person
 * beside the avatar in the top bar (the DqHeader board).
 *
 * Loaded only while the header style resolves to `workplace`, together with
 * css/header-workplace.css. Reads the initial state HeaderUserService
 * provides (`{ name, role }`), puts a label as the first child of
 * Nextcloud's account menu (`#user-menu`) and marks the bar with
 * `data-thematiq-user-chip`. The sheet then hides Nextcloud's own avatar and
 * stretches the menu's button over the label, so a click anywhere on it opens
 * the real menu. The label is `aria-hidden`: the button keeps its own name,
 * and the menu it opens already names the person.
 *
 * When the person uploaded a picture, the state also carries its URL
 * (`avatar`) and the label's avatar shows that picture; a generated avatar
 * gives no URL and the label keeps the initials.
 *
 * Without a name, or without the account menu, it does nothing and the bar
 * keeps Nextcloud's avatar. When the account menu re-renders and drops the
 * label, the label is put back.
 *
 * With the workplace apps menu, the account menu also gets a "Replay
 * walkthrough" entry under Help, which starts the apps menu walkthrough.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
;(function thematiqHeaderUserInit() {
	var CHIP_CLASS = 'thematiq-user-chip'
	var SVG_NS = 'http://www.w3.org/2000/svg'

	var REPLAY_ID = 'thematiq-replay-walkthrough'
	var MENU_ARIA = ['aria-haspopup', 'aria-expanded']

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqHeaderUserMain)
		document.addEventListener('DOMContentLoaded', thematiqReplayEntryMain)
	} else {
		thematiqHeaderUserMain()
		thematiqReplayEntryMain()
	}
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqHeaderMenuAriaMain)
	} else {
		thematiqHeaderMenuAriaMain()
	}

	/**
	 * Move a header menu's popup state from its wrapper to its button.
	 * Nextcloud's header menus (the phone search among them) put
	 * `aria-haspopup` and `aria-expanded` on a plain `div.header-menu`, a role
	 * that allows neither (axe aria-allowed-attr). The button inside opens the
	 * menu, so it carries the state instead.
	 *
	 * @param {Element} header The top bar.
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function moveMenuAria(header) {
		header
			.querySelectorAll(
				'div.header-menu[aria-haspopup], div.header-menu[aria-expanded]',
			)
			.forEach(function (menu) {
				if (menu.hasAttribute('role')) {
					return
				}
				var trigger = menu.querySelector(':scope > .header-menu__trigger')
				if (trigger === null) {
					return
				}
				MENU_ARIA.forEach(function (name) {
					if (menu.hasAttribute(name)) {
						trigger.setAttribute(name, menu.getAttribute(name))
						menu.removeAttribute(name)
					}
				})
			})
	}

	/**
	 * Keep header menus' popup state on their buttons. A menu that opens or
	 * closes writes `aria-expanded` on its wrapper again, so the bar is watched.
	 *
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function thematiqHeaderMenuAriaMain() {
		var header = document.getElementById('header')
		if (header === null) {
			return
		}
		moveMenuAria(header)
		if (typeof MutationObserver === 'function') {
			new MutationObserver(function () {
				moveMenuAria(header)
			}).observe(header, {
				childList: true,
				subtree: true,
				attributes: true,
				attributeFilter: MENU_ARIA,
			})
		}
	}

	/**
	 * Build the "Replay walkthrough" entry as a copy of an entry of the
	 * account menu, so it looks like its neighbours.
	 *
	 * @param {Element} model The entry to copy (`li`).
	 * @param {string} label The entry's text.
	 * @return {Element} The entry.
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-can-be-replayed-req-tqwt-006
	 */
	function buildReplayEntry(model, label) {
		var entry = model.cloneNode(true)
		entry.setAttribute('data-thematiq-replay', '')
		var link = replayLink(entry)
		link.id = REPLAY_ID
		link.setAttribute('href', '#')
		link.removeAttribute('target')
		removeIfPresent(link.querySelector('img'))
		labelReplayLink(link, label)
		link.addEventListener('click', onReplayClick)
		return entry
	}

	/**
	 * The link of a copied entry, made when the copy has none.
	 *
	 * @param {Element} entry The copied entry.
	 * @return {Element} The link.
	 */
	function replayLink(entry) {
		var link = entry.querySelector('a')
		if (link === null) {
			link = document.createElement('a')
			entry.textContent = ''
			entry.appendChild(link)
		}
		return link
	}

	/**
	 * Remove an element when there is one.
	 *
	 * @param {Element|null} element The element, or null.
	 * @return {void}
	 */
	function removeIfPresent(element) {
		if (element !== null) {
			element.remove()
		}
	}

	/**
	 * Write the entry's text into the link, as the neighbours do.
	 *
	 * @param {Element} link The link.
	 * @param {string} label The entry's text.
	 * @return {void}
	 */
	function labelReplayLink(link, label) {
		var name = link.querySelector('.list-item-content__name')
		if (name === null) {
			link.textContent = label
			return
		}
		name.textContent = label
		removeIfPresent(link.querySelector('.list-item-content__subname'))
	}

	/**
	 * Close the account menu and replay the walkthrough.
	 *
	 * @param {Event} event The click.
	 * @return {void}
	 */
	function onReplayClick(event) {
		event.preventDefault()
		var trigger = document.querySelector('#user-menu [aria-expanded="true"]')
		if (trigger !== null) {
			trigger.click()
		}
		if (typeof window.thematiqAppMenuReplay === 'function') {
			window.thematiqAppMenuReplay()
		}
	}

	/**
	 * The apps menu's tour state with its replay label, or null: only the
	 * workplace apps menu carries it.
	 *
	 * @return {object|null} The `walkthrough` part of `thematiq/app-menu`.
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-can-be-replayed-req-tqwt-006
	 */
	function tourState() {
		var tour = null
		try {
			tour = window.OCP.InitialState.loadState(
				'thematiq',
				'app-menu',
				{},
			).walkthrough
		} catch (e) {
			return null
		}
		return hasReplayLabel(tour) ? tour : null
	}

	/**
	 * Whether a tour state carries a replay label.
	 *
	 * @param {object|undefined} tour The `walkthrough` part of the app menu state.
	 * @return {boolean} True with a non-empty label.
	 */
	function hasReplayLabel(tour) {
		return Boolean(
			tour && typeof tour.replayLabel === 'string' && tour.replayLabel !== '',
		)
	}

	/**
	 * Put the entry under Help in the account menu's list, or last.
	 *
	 * @param {Element} list The account menu's list.
	 * @param {string} label The entry's text.
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-can-be-replayed-req-tqwt-006
	 */
	function placeReplayEntry(list, label) {
		var help = list.querySelector(':scope > li #help')
		var after = help !== null ? help.closest('li') : null
		var model = after || list.querySelector('li.account-menu-entry, li')
		if (model === null) {
			return
		}
		list.insertBefore(
			buildReplayEntry(model, label),
			after !== null ? after.nextSibling : null,
		)
	}

	/**
	 * Keep a "Replay walkthrough" entry in the account menu, directly under
	 * Nextcloud's Help entry, or last when Help is not there. Only with the
	 * workplace apps menu, whose state carries the tour.
	 *
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-can-be-replayed-req-tqwt-006
	 */
	function thematiqReplayEntryMain() {
		var tour = tourState()
		if (tour === null) {
			return
		}
		var header = document.getElementById('header')
		if (header === null) {
			return
		}
		keepPlaced(header, function () {
			var list = header.querySelector(
				'#header-menu-user-menu ul, #user-menu ul',
			)
			if (list !== null && list.querySelector('#' + REPLAY_ID) === null) {
				placeReplayEntry(list, tour.replayLabel)
			}
		})
	}

	/**
	 * Run `place` now and again on every change in the bar, so a node a
	 * re-render dropped is put back.
	 *
	 * @param {HTMLElement} header The top bar.
	 * @param {Function} place Puts the node in place.
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function keepPlaced(header, place) {
		place()
		if (typeof MutationObserver === 'function') {
			new MutationObserver(function () {
				place()
			}).observe(header, { childList: true, subtree: true })
		}
	}

	/**
	 * The initials of a name: the first letter of its first and of its last
	 * word, or of its only word.
	 *
	 * @param {string} name The display name.
	 * @return {string} One or two capital letters.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function initialsOf(name) {
		var words = String(name).trim().split(/\s+/).filter(Boolean)
		if (words.length === 0) {
			return ''
		}
		var first = Array.from(words[0])[0] || ''
		var last =
			words.length > 1 ? Array.from(words[words.length - 1])[0] || '' : ''
		return (first + last).toLocaleUpperCase()
	}

	/**
	 * The picture's URL with Nextcloud's avatar version, so a new upload is
	 * fetched instead of the browser's cached copy.
	 *
	 * @param {string} url The avatar route.
	 * @return {string} The URL to load.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function versioned(url) {
		var version = avatarVersion()
		if (version === '') {
			return url
		}
		return (
			url
			+ (url.indexOf('?') === -1 ? '?' : '&')
			+ 'v='
			+ encodeURIComponent(String(version))
		)
	}

	/**
	 * Nextcloud's avatar version for the signed-in person, or '' when the
	 * page carries none.
	 *
	 * @return {string} The version.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function avatarVersion() {
		var version = null
		try {
			version = window.oc_userconfig.avatar.version
		} catch (e) {
			version = null
		}
		return version === null || version === undefined ? '' : version
	}

	/**
	 * Put the person's picture in the avatar; when it does not load, the
	 * initials come back.
	 *
	 * @param {HTMLElement} avatar The label's avatar.
	 * @param {string} url The picture's URL.
	 * @param {string} initials The initials to fall back to.
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function showPicture(avatar, url, initials) {
		var img = document.createElement('img')
		img.className = CHIP_CLASS + '__photo'
		img.setAttribute('alt', '')
		img.setAttribute('src', versioned(url))
		// Sized here, not in the sheet: the layout CSS a page pays is capped
		// (layoutBudget). The picture fills the avatar's shape, a set's
		// hexagon clip included.
		// Pinned to the avatar's box on all four sides, not centred by the
		// flex row: a centred picture lands on a half pixel when the chip
		// does, and drew 1px off the hexagon's edge.
		img.style.cssText =
			'position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover'
		img.addEventListener('error', function () {
			avatar.classList.remove(CHIP_CLASS + '__avatar--photo')
			avatar.style.overflow = ''
			avatar.style.position = ''
			avatar.textContent = initials
		})
		avatar.textContent = ''
		avatar.classList.add(CHIP_CLASS + '__avatar--photo')
		avatar.style.overflow = 'hidden'
		avatar.style.position = 'relative'
		avatar.appendChild(img)
	}

	/**
	 * Build the label: the avatar (the picture, or the initials), the name
	 * and the role, a chevron.
	 *
	 * @param {{name: string, role: string, avatar: string}} person The person.
	 * @return {HTMLElement} The label.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function buildChip(person) {
		var chip = document.createElement('span')
		chip.className = CHIP_CLASS
		chip.setAttribute('aria-hidden', 'true')
		chip.appendChild(chipAvatar(person))
		chip.appendChild(chipText(person))
		chip.appendChild(chipChevron())
		return chip
	}

	/**
	 * The avatar: the person's picture, or their initials.
	 *
	 * @param {{name: string, avatar: string}} person The person.
	 * @return {HTMLElement} The avatar.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function chipAvatar(person) {
		var avatar = document.createElement('span')
		avatar.className = CHIP_CLASS + '__avatar'
		if (person.avatar) {
			showPicture(avatar, person.avatar, initialsOf(person.name))
		} else {
			avatar.textContent = initialsOf(person.name)
		}
		return avatar
	}

	/**
	 * The name, and the role when there is one.
	 *
	 * @param {{name: string, role: string}} person The person.
	 * @return {HTMLElement} The text.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function chipText(person) {
		var text = document.createElement('span')
		text.className = CHIP_CLASS + '__text'
		var name = document.createElement('strong')
		name.className = CHIP_CLASS + '__name'
		name.textContent = person.name
		text.appendChild(name)
		if (person.role) {
			var role = document.createElement('span')
			role.className = CHIP_CLASS + '__role'
			role.textContent = person.role
			text.appendChild(role)
		}
		return text
	}

	/**
	 * The chevron after the text.
	 *
	 * @return {SVGElement} The chevron.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function chipChevron() {
		var chevron = document.createElementNS(SVG_NS, 'svg')
		chevron.setAttribute('class', CHIP_CLASS + '__chevron')
		chevron.setAttribute('viewBox', '0 0 24 24')
		chevron.setAttribute('fill', 'currentColor')
		var path = document.createElementNS(SVG_NS, 'path')
		// Material Design Icons chevron-down, as the board draws it.
		path.setAttribute(
			'd',
			'M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z',
		)
		chevron.appendChild(path)
		return chevron
	}

	/**
	 * Read the person and keep the label in the account menu.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function thematiqHeaderUserMain() {
		var person = readPerson()
		if (person === null) {
			return
		}
		var header = document.getElementById('header')
		if (header === null) {
			return
		}
		// The account menu mounts after this script on some pages, and a
		// re-render can drop a node it did not create: watch the bar and put
		// the label back.
		keepPlaced(header, function () {
			placeChip(header, person)
		})
	}

	/**
	 * The person from the page's initial state, trimmed, or null when the
	 * state is missing or carries no name.
	 *
	 * @return {{name: string, role: string, avatar: string}|null} The person.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function readPerson() {
		if (!canLoadState()) {
			return null
		}
		var person = null
		try {
			person = OCP.InitialState.loadState('thematiq', 'header-user', null)
		} catch (e) {
			return null
		}
		if (!person || typeof person.name !== 'string') {
			return null
		}
		return normalisePerson(person)
	}

	/**
	 * Whether the page offers Nextcloud's initial state.
	 *
	 * @return {boolean} Whether `OCP.InitialState.loadState` can be called.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function canLoadState() {
		return (
			typeof OCP !== 'undefined'
			&& !!OCP.InitialState
			&& typeof OCP.InitialState.loadState === 'function'
		)
	}

	/**
	 * Trim the person's fields; null when the name is blank.
	 *
	 * @param {object} person The person as the state holds it.
	 * @return {{name: string, role: string, avatar: string}|null} The person.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function normalisePerson(person) {
		var name = person.name.trim()
		if (name === '') {
			return null
		}
		return {
			name: name,
			role: typeof person.role === 'string' ? person.role.trim() : '',
			avatar: typeof person.avatar === 'string' ? person.avatar.trim() : '',
		}
	}

	/**
	 * Put the label first in the account menu, once, and mark the bar.
	 *
	 * @param {HTMLElement} header The top bar.
	 * @param {{name: string, role: string, avatar: string}} person The person.
	 * @return {boolean} Whether the menu was there.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function placeChip(header, person) {
		var menu = document.getElementById('user-menu')
		if (menu === null) {
			return false
		}
		if (menu.querySelector(':scope > .' + CHIP_CLASS) === null) {
			menu.insertBefore(buildChip(person), menu.firstChild)
		}
		titleTrigger(menu, person)
		header.setAttribute('data-thematiq-user-chip', '')
		return true
	}

	/**
	 * The label's words are cut at 150px (the sheet); the button's title
	 * carries the full name and role, so a hover shows them.
	 *
	 * @param {HTMLElement} menu The account menu.
	 * @param {{name: string, role: string}} person The person.
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function titleTrigger(menu, person) {
		var trigger = menu.querySelector(':scope > .header-menu__trigger')
		if (trigger !== null) {
			trigger.setAttribute(
				'title',
				person.role ? person.name + ', ' + person.role : person.name,
			)
		}
	}
})()
