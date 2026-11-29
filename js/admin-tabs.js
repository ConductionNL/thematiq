/**
 * The tabs of the Theming admin page, as launchpad's admin page draws them:
 * an underline strip under the page header, the eight tabs TqBeheerKop draws,
 * the open tab in the URL fragment (#general, #nextcloud, #sets, #layout,
 * #typography, #tokens, #groups, #log).
 *
 * A tab's own cards are a `[data-thematiq-tab="<id>"]` block in
 * templates/settings/admin.php; the Name, colour and logo tab is Nextcloud's own
 * theming form (#settings-admin-theming). The panels a tab holds are listed in
 * its `[data-thematiq-subtabs="<id>"]` row under the strip (page-header.php): a
 * panel's hash (#fonts, #own-sets) opens the tab that holds it and the panel
 * inside it (js/admin-panels.js), and that row shows only for the open tab. A
 * tab with a landing panel opens on it. Without a tab in the fragment the last
 * open tab stays (General on arrival). The old #appearance and #more fragments
 * open the tab that now holds their first card. The Preview's own fragment
 * (#preview=<tab>/<component>) belongs to the tab holding the preview.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
 * @spec openspec/changes/admin-settings-tabs-boards/specs/admin-settings/spec.md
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
	 * The tab a fragment names: a tab itself, the tab whose row lists the panel
	 * it opens, the tab holding a link to that panel, or the tab holding the
	 * preview for a preview fragment. A panel no tab names belongs to General.
	 *
	 * @spec openspec/changes/admin-settings-tabs-boards/specs/admin-settings/spec.md
	 * @param {string} hash The fragment without the #.
	 * @return {string|null} The tab's id, or null when the fragment names none.
	 */
	function tabFor(hash) {
		if (ids.indexOf(hash) !== -1) {
			return hash
		}
		if (hash === '') {
			return null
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
		return tab !== null ? tab.getAttribute('data-thematiq-tab') : null
	}

	/**
	 * Mark the open panel in the row under the strip.
	 *
	 * @spec openspec/changes/admin-settings-tabs-boards/specs/admin-settings/spec.md
	 * @param {string} id The open tab.
	 * @param {string} hash The fragment without the #.
	 * @return {void}
	 */
	function markRow(id, hash) {
		var panel = hash.split('/')[0]
		document.querySelectorAll('[data-thematiq-subtabs]').forEach(function (row) {
			var mine = row.getAttribute('data-thematiq-subtabs') === id
			row.hidden = !mine || row.querySelector('a') === null
			row.querySelectorAll('a[data-thematiq-subtab]').forEach(function (link) {
				var target = link.getAttribute('href').replace(/^#/, '')
				if (mine && (target === panel || target === hash)) {
					link.setAttribute('aria-current', 'page')
				} else {
					link.removeAttribute('aria-current')
				}
			})
		})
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
		markRow(open, hash)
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
		window.location.hash = id
	}

	var core = panelOf(NEXTCLOUD)
	if (core !== null) {
		core.setAttribute('role', 'tabpanel')
		core.setAttribute('aria-labelledby', 'thematiq-tab-button-' + NEXTCLOUD)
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
