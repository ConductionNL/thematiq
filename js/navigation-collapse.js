/**
 * Header style "workplace": the button that collapses an app's navigation to a
 * column of icons, and opens it again.
 *
 * Every app that draws Nextcloud's own navigation (NcAppNavigation) gets the
 * button on the edge of it, from 1024px wide. The choice holds for every app
 * and is kept per browser. The root carries it as
 * `data-thematiq-navigation="collapsed"`; css/navigation-collapse.css draws
 * the column.
 *
 * An entry that only unfolds others, and the settings at the bottom, have
 * nothing to show in the column: a click on one opens the navigation first.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-person-collapses-the-app-navigation-to-icons
 */
;(function thematiqNavigationCollapseInit() {
	var ATTR = 'data-thematiq-navigation'
	var KEY = 'thematiq-navigation'
	var COLLAPSED = 'collapsed'
	var BUTTON = 'thematiq-nav-collapse'
	var NAVIGATION = '.app-navigation:has(> #app-navigation-vue)'
	var CHEVRON =
		'<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M9.78 12.78a.75.75 0 0 1-1.06 0L4.47 8.53a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 1 1 1.06 1.06L6.06 8l3.72 3.72a.75.75 0 0 1 0 1.06Z"/></svg>'
	var root = document.documentElement

	// Before the app draws, so a collapsed navigation is never seen open first.
	if (stored() === COLLAPSED) {
		root.setAttribute(ATTR, COLLAPSED)
	}
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqNavigationCollapseMain)
	} else {
		thematiqNavigationCollapseMain()
	}

	/**
	 * The choice this browser keeps.
	 *
	 * @return {string|null} `collapsed`, or null.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-person-collapses-the-app-navigation-to-icons
	 */
	function stored() {
		try {
			return window.localStorage.getItem(KEY)
		} catch (e) {
			return null
		}
	}

	/**
	 * Whether the navigation is collapsed.
	 *
	 * @return {boolean} True for the column of icons.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-person-collapses-the-app-navigation-to-icons
	 */
	function collapsed() {
		return root.getAttribute(ATTR) === COLLAPSED
	}

	/**
	 * Write the state on the button.
	 *
	 * @param {Element} button The button.
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-person-collapses-the-app-navigation-to-icons
	 */
	function label(button) {
		var text = collapsed()
			? t('thematiq', 'Expand menu')
			: t('thematiq', 'Collapse menu')
		button.setAttribute('aria-expanded', String(!collapsed()))
		button.setAttribute('aria-label', text)
		button.title = text
	}

	/**
	 * Collapse or open the navigation, here and in the other tabs of this browser.
	 *
	 * @param {boolean} collapse True for the column of icons.
	 * @param {boolean} keep Whether this browser remembers it.
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-person-collapses-the-app-navigation-to-icons
	 */
	function show(collapse, keep) {
		if (collapse) {
			root.setAttribute(ATTR, COLLAPSED)
		} else {
			root.removeAttribute(ATTR)
		}
		document.querySelectorAll('.' + BUTTON).forEach(label)
		if (keep) {
			try {
				if (collapse) {
					window.localStorage.setItem(KEY, COLLAPSED)
				} else {
					window.localStorage.removeItem(KEY)
				}
			} catch (e) {
				// Without storage the choice holds for this page.
			}
		}
		// Calendars and lists measure themselves when the window changes size.
		window.dispatchEvent(new Event('resize'))
	}

	/**
	 * Put the button on a navigation that has none.
	 *
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-person-collapses-the-app-navigation-to-icons
	 */
	function place() {
		var navigation = document.querySelector(NAVIGATION)
		if (
			navigation === null
			|| navigation.querySelector(':scope > .' + BUTTON) !== null
		) {
			return
		}
		var button = document.createElement('button')
		button.type = 'button'
		button.className = BUTTON
		button.setAttribute('aria-controls', 'app-navigation-vue')
		button.innerHTML = CHEVRON
		label(button)
		button.addEventListener('click', function () {
			show(!collapsed(), true)
		})
		navigation.appendChild(button)
	}

	/**
	 * Whether a control has nothing to show while the navigation is collapsed:
	 * an entry without a page of its own that unfolds others, or a button that
	 * unfolds settings inside the navigation.
	 *
	 * @param {Element} control The link or button.
	 * @return {boolean} True when the navigation has to open first.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-person-collapses-the-app-navigation-to-icons
	 */
	function needsWidth(control) {
		if (control.classList.contains('app-navigation-entry-link')) {
			var href = control.getAttribute('href')
			return (
				control.closest('.app-navigation-entry--collapsible') !== null
				&& (href === null || href === '' || href === '#')
			)
		}
		var header = control.parentElement
		var next = header !== null ? header.nextElementSibling : null
		return (
			header !== null
			&& /(^|\s)_header_/.test(header.className)
			&& next !== null
			&& /(^|\s)_content_/.test(next.className)
		)
	}

	/**
	 * The script's main: keep the button on the navigation, name what the
	 * column shows without a name, and follow the other tabs.
	 *
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-person-collapses-the-app-navigation-to-icons
	 */
	function thematiqNavigationCollapseMain() {
		place()
		if (typeof MutationObserver === 'function') {
			var queued = false
			// An app draws its navigation after this script, and can draw it again.
			new MutationObserver(function () {
				if (queued) {
					return
				}
				queued = true
				window.requestAnimationFrame(function () {
					queued = false
					place()
				})
			}).observe(document.body, { childList: true, subtree: true })
		}

		document.addEventListener(
			'click',
			function (event) {
				var control =
					collapsed() && event.target instanceof Element
						? event.target.closest(
								'#app-navigation-vue a, #app-navigation-vue button',
							)
						: null
				if (control !== null && needsWidth(control)) {
					show(false, true)
				}
			},
			true,
		)

		// A link has its name as a title already; a button and a conversation do not.
		document.addEventListener('pointerover', function (event) {
			if (!collapsed() || !(event.target instanceof Element)) {
				return
			}
			var control = event.target.closest(
				'#app-navigation-vue a, #app-navigation-vue button',
			)
			if (control === null || control.title !== '') {
				return
			}
			var name = control.querySelector(
				'.list-item-content__name, .button-vue__text',
			)
			var text = (
				name !== null
					? name.textContent
					: control.getAttribute('aria-label') || ''
			).trim()
			if (text !== '') {
				control.title = text
			}
		})

		window.addEventListener('storage', function (event) {
			if (event.key === KEY) {
				show(event.newValue === COLLAPSED, false)
			}
		})
	}
})()
