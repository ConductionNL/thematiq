/**
 * Navigation: a person collapses the app navigation to a column of icons.
 *
 * One button on the navigation folds it to a 68 px column of icons. The choice
 * is kept per browser, so the next app draws the column from its first frame,
 * and another tab follows through the `storage` event. The person's choice is
 * written on the root element as `data-thematiq-nav-collapsed`, which
 * css/navigation-collapse.css reads. A window narrower than 1024 px keeps
 * Nextcloud's own panel and toggle: no button shows and the attribute is off.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
 */
;(function thematiqNavigationCollapseInit() {
	var KEY = 'thematiq.navigation.collapsed'
	var ATTR = 'data-thematiq-nav-collapsed'
	var BUTTON_CLASS = 'thematiq-nav-collapse'
	var WIDE = '(min-width: 1024px)'
	var PANEL = '#app-navigation-vue:not(.app-navigation__content), .app-navigation'
	var SETTINGS = '.app-navigation__settings, #app-settings, .app-settings'

	/**
	 * A string in the person's language, or its English source.
	 *
	 * @param {string} text The English source.
	 * @return {string} The translation.
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function translate(text) {
		if (typeof window.t === 'function') {
			return window.t('thematiq', text)
		}
		return text
	}

	/**
	 * Whether the window is wide enough for the collapse button.
	 *
	 * @return {boolean} True from 1024 px.
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function isWide() {
		return typeof window.matchMedia === 'function' && window.matchMedia(WIDE).matches
	}

	/**
	 * The person's stored choice.
	 *
	 * @return {boolean} True when the navigation was collapsed.
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function stored() {
		try {
			return window.localStorage.getItem(KEY) === '1'
		} catch (error) {
			return false
		}
	}

	/**
	 * Write the choice on the root element, the one place the sheet reads.
	 *
	 * @param {boolean} collapsed Whether the column of icons shows.
	 * @return {void}
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function apply(collapsed) {
		var on = collapsed && isWide()
		if (on) {
			document.documentElement.setAttribute(ATTR, '1')
		} else {
			document.documentElement.removeAttribute(ATTR)
		}
		var button = document.querySelector('.' + BUTTON_CLASS)
		if (button) {
			button.setAttribute('aria-expanded', on ? 'false' : 'true')
			var label = translate(on ? 'Expand menu' : 'Collapse menu')
			button.setAttribute('aria-label', label)
			button.setAttribute('title', label)
		}
	}

	/**
	 * Keep the choice for the next page and the other tabs.
	 *
	 * @param {boolean} collapsed The choice.
	 * @return {void}
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function remember(collapsed) {
		try {
			window.localStorage.setItem(KEY, collapsed ? '1' : '0')
		} catch (error) {
			// Storage is blocked: the choice lasts for this page only.
		}
	}

	/**
	 * Add the button to the navigation panel once.
	 *
	 * @return {void}
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function mountButton() {
		var panel = document.querySelector(PANEL)
		if (!panel || panel.querySelector('.' + BUTTON_CLASS) || !isWide()) {
			return
		}
		var button = document.createElement('button')
		button.type = 'button'
		button.className = BUTTON_CLASS
		button.addEventListener('click', function () {
			var next = document.documentElement.getAttribute(ATTR) !== '1'
			remember(next)
			apply(next)
		})
		panel.insertBefore(button, panel.firstChild)
		apply(stored())
	}

	/**
	 * Opening the settings at the bottom opens the navigation.
	 *
	 * @param {Event} event The click.
	 * @return {void}
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function onClick(event) {
		var target = event.target
		if (
			document.documentElement.getAttribute(ATTR) === '1'
			&& target
			&& typeof target.closest === 'function'
			&& target.closest(SETTINGS)
		) {
			remember(false)
			apply(false)
		}
	}

	/**
	 * Start: set the attribute at once, then the button when the panel exists.
	 *
	 * @return {void}
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function main() {
		apply(stored())
		document.addEventListener('click', onClick, true)
		window.addEventListener('storage', function (event) {
			if (event.key === KEY) {
				apply(event.newValue === '1')
			}
		})
		if (typeof window.matchMedia === 'function') {
			var query = window.matchMedia(WIDE)
			var onChange = function () {
				mountButton()
				apply(stored())
			}
			if (typeof query.addEventListener === 'function') {
				query.addEventListener('change', onChange)
			}
		}
		mountButton()
		if (typeof MutationObserver === 'function') {
			new MutationObserver(mountButton).observe(document.body, { childList: true, subtree: true })
		}
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', main)
	} else {
		main()
	}
})()
