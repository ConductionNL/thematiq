/**
 * The tabs of the Theming admin page, as launchpad's admin page draws them:
 * an underline strip under the page header, the eight tabs TqAdminHeader draws,
 * the open tab in the URL fragment (#general, #nextcloud, #sets, #layout,
 * #typography, #tokens, #groups, #log).
 *
 * A tab's own cards are a `[data-thematiq-tab="<id>"]` block in
 * templates/settings/admin.php; the Name, colour and logo tab is Nextcloud's own
 * theming form (#settings-admin-theming). The panels a tab holds are listed,
 * hidden, in its `[data-thematiq-subtabs="<id>"]` list (page-header.php): a
 * panel's hash (#fonts, #own-sets) opens the tab that holds it and the panel
 * inside it (js/admin-panels.js). A tab with a landing panel opens on it.
 * An empty fragment opens General; one that names no tab keeps the open tab.
 * The old #appearance and #more fragments open the tab that now holds their
 * first card. The Preview's own fragment
 * (#preview=<tab>/<component>) belongs to the tab holding the preview's panel.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
 * @spec openspec/specs/admin-settings/spec.md
 */
;(function thematiqTabs() {
	var NEXTCLOUD = 'nextcloud'
	// The fragments of the four-tab strip, and the tab that now holds their first card.
	var MOVED = { appearance: 'layout', more: 'tokens' }
	var buttons = Array.prototype.slice.call(
		document.querySelectorAll('[data-thematiq-tab-button]'),
	)
	if (buttons.length === 0) {
		return
	}
	var ids = buttons.map(function (button) {
		return button.getAttribute('data-thematiq-tab-button')
	})
	var open = ids[0]
	var coreCards = document.getElementById('thematiq-core-cards')

	/**
	 * The panel of a tab.
	 *
	 * @param {string} id The tab's id.
	 * @return {HTMLElement|null} The panel, or null when the page has none.
	 */
	function panelOf(id) {
		if (id === NEXTCLOUD) {
			return document.getElementById('settings-admin-theming')
		}
		return document.querySelector('[data-thematiq-tab="' + id + '"]')
	}

	/**
	 * The tab a fragment names: a tab itself, the tab whose list holds the panel
	 * it opens, the tab holding a link to that panel, or the tab holding the
	 * preview for a preview fragment. A panel no tab names belongs to General.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 * @param {string} hash The fragment without the #.
	 * @return {string|null} The tab's id, or null when the fragment names none.
	 */
	function tabFor(hash) {
		if (ids.indexOf(hash) !== -1) {
			return hash
		}
		// A bare `#` names the start of the page, never an empty one.
		if (hash === '') {
			return ids[0]
		}
		var holder = null
		if (hash.indexOf('preview=') === 0) {
			holder = document.getElementById('nldesign-preview')
		} else {
			var panel = hash.split('/')[0]
			var listed = document.querySelector(
				'[data-thematiq-subtabs] [data-thematiq-subtab="' + panel + '"]',
			)
			if (listed !== null) {
				return listed
					.closest('[data-thematiq-subtabs]')
					.getAttribute('data-thematiq-subtabs')
			}
			holder = document.querySelector('a[href="#' + panel + '"]')
			if (
				holder === null
				&& document.querySelector('[data-thematiq-panel="' + panel + '"]')
					!== null
			) {
				return ids[0]
			}
		}
		var tab = holder !== null ? holder.closest('[data-thematiq-tab]') : null
		// The preview lives in a panel (Components and tokens): the tab that lists the panel.
		var home = holder !== null ? holder.closest('[data-thematiq-panel]') : null
		if (tab === null && home !== null) {
			return tabFor(home.getAttribute('data-thematiq-panel'))
		}
		return tab !== null ? tab.getAttribute('data-thematiq-tab') : null
	}

	/**
	 * Show one tab and hide the others.
	 *
	 * @param {string} id The tab's id.
	 * @return {void}
	 */
	function show(id) {
		open = id
		document.documentElement.dataset.thematiqOpenTab = id
		buttons.forEach(function (button) {
			var mine = button.getAttribute('data-thematiq-tab-button')
			var selected = mine === id
			button.setAttribute('aria-selected', selected ? 'true' : 'false')
			button.setAttribute('tabindex', selected ? '0' : '-1')
			button.classList.toggle('thematiq-tabs__tab--active', selected)
			var panel = panelOf(mine)
			if (panel !== null) {
				panel.hidden = !selected
			}
		})
		if (coreCards !== null) {
			coreCards.hidden = id !== NEXTCLOUD
		}
		if (
			window.ThematiqPanels !== undefined
			&& typeof window.ThematiqPanels.dressTab === 'function'
		) {
			window.ThematiqPanels.dressTab()
		}
	}

	/**
	 * Follow the fragment: open the tab it names, or keep the open one.
	 *
	 * @return {void}
	 */
	function follow() {
		var hash = window.location.hash.replace(/^#/, '')
		if (Object.prototype.hasOwnProperty.call(MOVED, hash) === true) {
			hash = MOVED[hash]
			window.history.replaceState(null, '', '#' + hash)
			if (window.ThematiqPanels !== undefined) {
				window.ThematiqPanels.open(hash)
			}
		}
		var id = tabFor(hash)
		show(id !== null ? id : open)
	}

	/**
	 * Open a tab through the fragment, so reload and the back button keep it.
	 *
	 * @param {string} id The tab's id.
	 * @return {void}
	 */
	function choose(id) {
		if (window.location.hash === '#' + id) {
			show(id)
			return
		}
		var focused = document.activeElement
		window.location.hash = id
		// Following the fragment moves focus to the element with that id (Nextcloud's
		// #nextcloud logo link) or to the page; it stays on the tab the user is on.
		if (buttons.indexOf(focused) !== -1) {
			focused.focus({ preventScroll: true })
		}
	}

	var core = panelOf(NEXTCLOUD)
	if (core !== null) {
		core.setAttribute('role', 'tabpanel')
		core.setAttribute('aria-labelledby', 'thematiq-tab-button-' + NEXTCLOUD)
	}
	// Name, colour and logo draws thematiq's cards (TqAdminNameColourLogo) above Nextcloud's own form.
	if (coreCards !== null && core !== null && core.parentNode !== null) {
		core.parentNode.insertBefore(coreCards, core)
	}

	buttons.forEach(function (button, index) {
		button.addEventListener('click', function () {
			choose(button.getAttribute('data-thematiq-tab-button'))
		})
		button.addEventListener('keydown', function (event) {
			var to = null
			if (event.key === 'ArrowRight') {
				to = (index + 1) % buttons.length
			} else if (event.key === 'ArrowLeft') {
				to = (index + buttons.length - 1) % buttons.length
			} else if (event.key === 'Home') {
				to = 0
			} else if (event.key === 'End') {
				to = buttons.length - 1
			}
			if (to === null) {
				return
			}
			event.preventDefault()
			buttons[to].focus()
			choose(ids[to])
		})
	})

	window.addEventListener('hashchange', follow)
	follow()

	window.ThematiqTabs = {
		ids: function () {
			return ids.slice()
		},
		open: function () {
			return open
		},
		isTab: function (hash) {
			return ids.indexOf(String(hash || '').replace(/^#/, '')) !== -1
		},
	}
})()
