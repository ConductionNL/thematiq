/**
 * Header style "workplace": the number of unread notifications on the bell.
 *
 * Nextcloud's notifications app draws its bell with a dot while something is
 * unread, never with a number. A set whose board draws the number (board
 * kvk/Header: an 18px badge with "3") says so with the custom property
 * `--thematiq-bell-count: 1` in its override sheet. Then this script asks
 * the notifications API for the signed-in person's own notifications and
 * writes their number on the bell's button as `data-thematiq-bell-count`
 * ("99+" above 99); the set's sheet shows it in the dot. Every other set keeps
 * the dot exactly as before: without the property this script asks nothing.
 *
 * The number follows the dot: when the notifications app draws or drops its
 * dot, the number is asked again, so the script does not poll on its own.
 * Without the notifications app, or when the request fails, the bell keeps
 * its plain dot.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/bell-count/specs/workplace-layout/spec.md
 */
;(function thematiqHeaderBellInit() {
	var FLAG = '--thematiq-bell-count'
	var ATTR = 'data-thematiq-bell-count'
	var TRIGGER = '#header #notifications .header-menu__trigger'
	var DOT = '.notification__dot'
	// Thematiq's own count: the notifications app's list stops at 25 items.
	var URL = '/index.php/apps/thematiq/api/bell-count'

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqHeaderBellMain)
	} else {
		thematiqHeaderBellMain()
	}

	/**
	 * Whether the page's set asks for the number.
	 *
	 * @return {boolean} True with `--thematiq-bell-count: 1`.
	 * @spec openspec/changes/bell-count/specs/workplace-layout/spec.md
	 */
	function wanted() {
		var value = window
			.getComputedStyle(document.documentElement)
			.getPropertyValue(FLAG)
		return String(value).trim() === '1'
	}

	/**
	 * The instance's web root ('' at the domain root).
	 *
	 * @return {string} The root without a trailing slash.
	 * @spec openspec/changes/bell-count/specs/workplace-layout/spec.md
	 */
	function webroot() {
		var root =
			window.OC && typeof window.OC.webroot === 'string'
				? window.OC.webroot
				: ''
		return root.replace(/\/$/, '')
	}

	/**
	 * The request token of the page, for the OCS request.
	 *
	 * @return {string} The token, or '' when the page carries none.
	 * @spec openspec/changes/bell-count/specs/workplace-layout/spec.md
	 */
	function requestToken() {
		if (window.OC && typeof window.OC.requestToken === 'string') {
			return window.OC.requestToken
		}
		var token = document.head
			? document.head.getAttribute('data-requesttoken')
			: null
		return token || ''
	}

	/**
	 * The number as the badge writes it.
	 *
	 * @param {number} count The number of unread notifications.
	 * @return {string} The text, "99+" above 99.
	 * @spec openspec/changes/bell-count/specs/workplace-layout/spec.md
	 */
	function label(count) {
		return count > 99 ? '99+' : String(count)
	}

	/**
	 * The script's main: from the first draw of the bell on, keep its number.
	 *
	 * @return {void}
	 * @spec openspec/changes/bell-count/specs/workplace-layout/spec.md
	 */
	function thematiqHeaderBellMain() {
		if (!wanted() || typeof window.fetch !== 'function') {
			return
		}
		var asked = null
		var asking = false
		var last = 0

		function write(count) {
			last = count
			var trigger = document.querySelector(TRIGGER)
			if (trigger === null) {
				return
			}
			if (count > 0) {
				trigger.setAttribute(ATTR, label(count))
			} else {
				trigger.removeAttribute(ATTR)
			}
		}

		function ask() {
			if (asking) {
				return
			}
			asking = true
			window
				.fetch(webroot() + URL, {
					credentials: 'same-origin',
					headers: {
						'OCS-APIREQUEST': 'true',
						Accept: 'application/json',
						requesttoken: requestToken(),
					},
				})
				.then(function (response) {
					return response.ok ? response.json() : null
				})
				.then(function (body) {
					var count =
						body && typeof body.count === 'number' ? body.count : 0
					write(count > 0 ? Math.floor(count) : 0)
				})
				.catch(function () {
					write(0)
				})
				.then(function () {
					asking = false
				})
		}

		function follow() {
			var dot = document.querySelector(TRIGGER + ' ' + DOT) !== null
			if (dot === asked) {
				// The notifications app redrew its button and dropped the number.
				var trigger = document.querySelector(TRIGGER)
				if (
					dot
					&& last > 0
					&& trigger !== null
					&& !trigger.hasAttribute(ATTR)
				) {
					write(last)
				}
				return
			}
			asked = dot
			if (dot) {
				ask()
			} else {
				write(0)
			}
		}

		follow()
		if (typeof MutationObserver === 'function') {
			var header = document.getElementById('header')
			if (header !== null) {
				new MutationObserver(follow).observe(header, {
					childList: true,
					subtree: true,
				})
			}
		}
	}
})()
