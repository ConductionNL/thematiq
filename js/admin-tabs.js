/**
 * The tabs of the Theming admin page, as launchpad's admin page draws them:
 * an underline strip under the page header, the open tab in the URL fragment
 * (#general, #nextcloud, #appearance, #more).
 *
 * A tab is a `[data-thematiq-tab="<id>"]` panel in templates/settings/admin.php;
 * the Name, colour and logo tab is Nextcloud's own theming form
 * (#settings-admin-theming). Without a tab in the fragment the last open tab
 * stays (General on arrival). A panel's hash (#layout, #fonts) opens that panel
 * over the tabs (js/admin-panels.js); its tab is the one holding a link to it,
 * so closing the panel lands there. The Preview's own fragment
 * (#preview=<tab>/<component>) belongs to the tab holding the preview.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
 */
;(function thematiqTabs() {
	var NEXTCLOUD = 'nextcloud'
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
	 * The tab a fragment names: a tab itself, the tab holding a link to the
	 * panel it opens, or the tab holding the preview for a preview fragment.
	 *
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
			holder = document.querySelector('a[href="#' + panel + '"]')
		}
		var tab = holder !== null ? holder.closest('[data-thematiq-tab]') : null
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
	}

	/**
	 * Follow the fragment: open the tab it names, or keep the open one.
	 *
	 * @return {void}
	 */
	function follow() {
		var id = tabFor(window.location.hash.replace(/^#/, ''))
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
