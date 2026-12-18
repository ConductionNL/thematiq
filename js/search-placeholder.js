/**
 * The words in the top bar's search field, per app (the DqHeader board:
 * "Zoek zaken, documenten of contacten").
 *
 * Loaded only when SearchPlaceholderService found words for the app being
 * rendered. Reads them from initial state and puts them where Nextcloud's
 * unified search shows its own: the collapsed field's label, the open
 * field's placeholder, and the search dialog's field label. The button and
 * fields keep working as before; only the words change. When the search
 * re-renders and puts its own words back, they are replaced again.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
;(function thematiqSearchPlaceholderInit() {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqSearchPlaceholderMain)
	} else {
		thematiqSearchPlaceholderMain()
	}

	/**
	 * Put the words in every place the unified search shows its own.
	 *
	 * @param {string} text The words.
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function apply(text) {
		document
			.querySelectorAll('.unified-search-input__label')
			.forEach(function (label) {
				if (label.textContent !== text) {
					label.textContent = text
				}
			})
		document
			.querySelectorAll(
				'.unified-search-input input, .unified-search-modal input[data-cy-unified-search-input]',
			)
			.forEach(function (input) {
				if (
					input.getAttribute('placeholder') !== null
					&& input.getAttribute('placeholder') !== text
				) {
					input.setAttribute('placeholder', text)
				}
			})
		document
			.querySelectorAll('.unified-search-modal .input-field__label')
			.forEach(function (label) {
				if (
					label.closest('.input-field')
					&& label
						.closest('.input-field')
						.querySelector('input[data-cy-unified-search-input]')
					&& label.textContent !== text
				) {
					label.textContent = text
				}
			})
	}

	/**
	 * The words for a page: the entry whose key starts its address (longest
	 * key first; `/index.php` and the web root are not part of the address),
	 * else the app's words.
	 *
	 * @param {string} pathname The page's path.
	 * @param {string} text The app's words, or ''.
	 * @param {object} pages Address prefix to words.
	 * @return {string} The words, or '' when there are none.
	 * @spec openspec/changes/named-page-chrome/specs/workplace-layout/spec.md
	 */
	function wordsFor(pathname, text, pages) {
		var path = typeof pathname === 'string' ? pathname : ''
		var root = window.OC && typeof OC.webroot === 'string' ? OC.webroot : ''
		if (root !== '' && path.indexOf(root) === 0) {
			path = path.slice(root.length)
		}
		if (path.indexOf('/index.php/') === 0) {
			path = path.slice('/index.php'.length)
		}
		var best = ''
		Object.keys(pages).forEach(function (key) {
			var words = pages[key]
			if (
				typeof words === 'string'
				&& words.trim() !== ''
				&& key.charAt(0) === '/'
				&& path.indexOf(key) === 0
				&& key.length > best.length
			) {
				best = key
			}
		})
		return best !== '' ? pages[best].trim() : text
	}

	/**
	 * Read the words and keep them in the search field.
	 *
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function thematiqSearchPlaceholderMain() {
		if (
			typeof OCP === 'undefined'
			|| !OCP.InitialState
			|| typeof OCP.InitialState.loadState !== 'function'
		) {
			return
		}

		var text = ''
		var pages = {}
		try {
			text = OCP.InitialState.loadState('thematiq', 'search-placeholder', '')
			pages = OCP.InitialState.loadState(
				'thematiq',
				'search-placeholder-pages',
				{},
			)
		} catch (e) {
			return
		}
		text = typeof text === 'string' ? text.trim() : ''
		pages =
			pages && typeof pages === 'object' && !Array.isArray(pages) ? pages : {}

		var current = function () {
			return wordsFor(window.location.pathname, text, pages)
		}
		if (current() !== '') {
			apply(current())
		}
		// The search mounts after this script and opens its dialog later:
		// watch the page and replace Nextcloud's words wherever they appear.
		// The address is read each time: a single-page app moves between
		// pages without a reload.
		if (typeof MutationObserver === 'function') {
			new MutationObserver(function () {
				var words = current()
				if (words !== '') {
					apply(words)
				}
			}).observe(document.body, {
				childList: true,
				subtree: true,
				characterData: true,
			})
		}
	}
})()
