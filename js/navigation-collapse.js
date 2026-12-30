/**
 * Workplace header styles: a person collapses the app navigation to a column of icons.
 *
 * The script puts one button on the inline end edge of every navigation that nc-vue's
 * NcAppNavigation draws (`.app-navigation` with a child `#app-navigation-vue`), from 1024 px
 * wide, also when the app draws that navigation later or again. The choice holds for every app
 * (`localStorage` key `thematiq-navigation`), is on the root as
 * `data-thematiq-navigation="collapsed"` before the app draws, and other tabs follow it. Without
 * storage the choice holds for the page. The look is css/navigation-collapse.css.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
 */
;(function thematiqNavigationCollapseInit() {
	var KEY = 'thematiq-navigation'
	var ATTR = 'data-thematiq-navigation'
	var BUTTON_CLASS = 'thematiq-nav-collapse'
	var MIN_WIDTH = 1024
	var NAVIGATION = '.app-navigation'
	var UNFOLDING = '.app-navigation-entry--collapsible'
	var SETTINGS = '#app-settings__header button, .app-navigation-settings__trigger'
	var scheduled = false

	// Set before the app draws, so its first paint is already the column.
	if (stored() === 'collapsed') {
		document.documentElement.setAttribute(ATTR, 'collapsed')
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqNavigationCollapseMain)
	} else {
		thematiqNavigationCollapseMain()
	}

	/**
	 * The stored choice.
	 *
	 * @return {string|null} 'collapsed', or null when open or when storage is unavailable.
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function stored() {
		try {
			return window.localStorage.getItem(KEY)
		} catch (e) {
			return null
		}
	}

	/**
	 * Whether the navigation is collapsed now.
	 *
	 * @return {boolean} True while the root says so.
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function isCollapsed() {
		return document.documentElement.getAttribute(ATTR) === 'collapsed'
	}

	/**
	 * The words of the button for the current state.
	 *
	 * @return {string} "Expand menu" while collapsed, "Collapse menu" otherwise.
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function label() {
		return isCollapsed()
			? t('thematiq', 'Expand menu')
			: t('thematiq', 'Collapse menu')
	}

	/**
	 * Make a button say what it does now.
	 *
	 * @param {HTMLElement} button The collapse button.
	 * @return {void}
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function refresh(button) {
		var text = label()
		button.setAttribute('aria-label', text)
		button.setAttribute('title', text)
		button.setAttribute('aria-expanded', isCollapsed() ? 'false' : 'true')
	}

	/**
	 * Draw the button on one navigation.
	 *
	 * @return {HTMLElement} The new button.
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function build() {
		var button = document.createElement('button')
		button.type = 'button'
		button.className = BUTTON_CLASS
		button.setAttribute('aria-controls', 'app-navigation-vue')
		button.innerHTML =
			'<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">'
			+ '<path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.6" '
			+ 'stroke-linecap="round" stroke-linejoin="round"/></svg>'
		refresh(button)
		button.addEventListener('click', function () {
			apply(!isCollapsed(), true)
		})
		return button
	}

	/**
	 * Every navigation that nc-vue's NcAppNavigation draws.
	 *
	 * @return {Array<HTMLElement>} The navigation elements.
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function navigations() {
		var found = []
		var inner = document.querySelectorAll(NAVIGATION + ' > #app-navigation-vue')
		for (var i = 0; i < inner.length; i++) {
			found.push(inner[i].parentElement)
		}
		return found
	}

	/**
	 * Put the button on every navigation that has none, and take it off below 1024 px.
	 *
	 * @return {void}
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function place() {
		var wide = window.innerWidth >= MIN_WIDTH
		var present = document.querySelectorAll('.' + BUTTON_CLASS)
		var i
		if (wide === false) {
			for (i = 0; i < present.length; i++) {
				present[i].parentNode.removeChild(present[i])
			}
			return
		}
		var all = navigations()
		for (i = 0; i < all.length; i++) {
			if (all[i].querySelector(':scope > .' + BUTTON_CLASS) === null) {
				all[i].appendChild(build())
			}
		}
	}

	/**
	 * Run place() once per animation frame however many nodes the app drew.
	 *
	 * @return {void}
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function schedule() {
		if (scheduled === true) {
			return
		}
		scheduled = true
		window.requestAnimationFrame(function () {
			scheduled = false
			place()
		})
	}

	/**
	 * Collapse or open the navigation.
	 *
	 * @param {boolean} collapse True to collapse.
	 * @param {boolean} remember True to keep the choice for the browser.
	 * @return {void}
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function apply(collapse, remember) {
		if (collapse === true) {
			document.documentElement.setAttribute(ATTR, 'collapsed')
		} else {
			document.documentElement.removeAttribute(ATTR)
		}
		if (remember === true) {
			try {
				if (collapse === true) {
					window.localStorage.setItem(KEY, 'collapsed')
				} else {
					window.localStorage.removeItem(KEY)
				}
			} catch (e) {
				// Without storage the choice holds for this page only.
			}
		}
		var buttons = document.querySelectorAll('.' + BUTTON_CLASS)
		for (var i = 0; i < buttons.length; i++) {
			refresh(buttons[i])
		}
		// Calendars and lists measure their width again.
		window.dispatchEvent(new Event('resize'))
	}

	/**
	 * Give a control in the collapsed column its visible name as a tooltip.
	 *
	 * @param {MouseEvent} event The pointer event.
	 * @return {void}
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function tooltip(event) {
		if (isCollapsed() === false || event.target.closest === undefined) {
			return
		}
		var control = event.target.closest(NAVIGATION + ' a, ' + NAVIGATION + ' button')
		if (control === null || control.hasAttribute('title') === true) {
			return
		}
		var name = (control.textContent || '').replace(/\s+/g, ' ').trim()
		if (name !== '') {
			control.setAttribute('title', name)
		}
	}

	/**
	 * Open the navigation first for an entry that only unfolds others and for the settings.
	 *
	 * @param {MouseEvent} event The click, seen in the capture phase.
	 * @return {void}
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function openFirst(event) {
		if (isCollapsed() === false || event.target.closest === undefined) {
			return
		}
		if (event.target.closest(NAVIGATION + ' ' + SETTINGS) !== null) {
			apply(false, true)
			return
		}
		var link = event.target.closest(NAVIGATION + ' ' + UNFOLDING + ' a')
		if (link === null) {
			return
		}
		var href = link.getAttribute('href')
		if (href === null || href === '' || href === '#') {
			apply(false, true)
		}
	}

	/**
	 * Start the script once the page has a body.
	 *
	 * @return {void}
	 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
	 */
	function thematiqNavigationCollapseMain() {
		place()
		new window.MutationObserver(schedule).observe(document.body, {
			childList: true,
			subtree: true,
		})
		window.addEventListener('resize', schedule)
		document.addEventListener('mouseover', tooltip)
		document.addEventListener('click', openFirst, true)
		window.addEventListener('storage', function (event) {
			if (event.key === KEY) {
				apply(event.newValue === 'collapsed', false)
			}
		})
	}
})()
