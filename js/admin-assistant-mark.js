/**
 * AI assistant block: the approved mark. An administrator turns it on, sets
 * the organisation name and logo (both default to what the house style
 * already has) and sees a preview of the mark as users get it.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/assistant-approved-mark/spec.md
 */
;(function thematiqAssistantMarkInit() {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqWhenVisible)
	} else {
		thematiqWhenVisible()
	}

	/**
	 * Draw the mark as the assistant panel shows it. With the mark off, or on
	 * without a name, say so instead of leaving the preview empty.
	 *
	 * @param {HTMLElement} preview The preview element.
	 * @param {object} mark The mark: `{enabled, label, logo}`.
	 */
	function renderPreview(preview, mark) {
		preview.textContent = ''
		if (!mark || mark.enabled !== true || !mark.label) {
			var none = document.createElement('p')
			none.className = 'thematiq-panel__fact-hint nldesign-assistant-mark-none'
			none.textContent =
				mark && mark.enabled === true
					? t(
							'thematiq',
							'Enter the organisation name before you turn on the approved mark.',
						)
					: t('thematiq', 'Off, users see no mark')
			preview.appendChild(none)
			return
		}
		var figure = document.createElement('p')
		figure.className = 'nldesign-assistant-mark-sample'
		if (mark.logo && mark.logo.url) {
			var img = document.createElement('img')
			img.src = mark.logo.url
			img.alt = mark.logo.alt
			img.height = 24
			img.style.verticalAlign = 'middle'
			img.style.marginInlineEnd = '0.5em'
			img.addEventListener('error', function () {
				img.remove()
			})
			figure.appendChild(img)
		}
		figure.appendChild(document.createTextNode(mark.label))
		preview.appendChild(figure)
	}

	/**
	 * The mark the form describes, before it is saved: an empty field takes its
	 * default (the placeholder), as the server does.
	 *
	 * @param {HTMLInputElement} toggle The checkbox.
	 * @param {HTMLInputElement} name The organisation field.
	 * @param {HTMLInputElement} logo The logo field.
	 * @return {object} The mark: `{enabled, label, logo}`.
	 */
	function draft(toggle, name, logo) {
		if (toggle.checked !== true) {
			return { enabled: false }
		}
		var organisation = name.value.trim() || (name.placeholder || '').trim()
		if (organisation === '') {
			return { enabled: true, label: '' }
		}
		var url = logo.value.trim() || (logo.placeholder || '').trim()
		// A replacer function, so a `$&` in the name stays as typed.
		var named = function (text) {
			return text.replace('%s', function () {
				return organisation
			})
		}
		return {
			enabled: true,
			label: named(t('thematiq', 'Approved by %s')),
			logo: usableLogo(url)
				? { url: url, alt: named(t('thematiq', '%s logo')) }
				: null,
		}
	}

	/**
	 * Whether a logo address is worth loading: what the server accepts (a path
	 * on this server or https), and for https a complete host, not half typed.
	 *
	 * @param {string} url The address.
	 * @return {boolean} Whether to load it.
	 */
	function usableLogo(url) {
		if (url.charAt(0) === '/') {
			return url.charAt(1) !== '/'
		}
		try {
			var parsed = new URL(url)
			return (
				parsed.protocol === 'https:'
				&& /\.[a-z0-9-]+$/i.test(parsed.hostname)
			)
		} catch (e) {
			return false
		}
	}

	/**
	 * Load the block now when it is on screen, else once its panel opens: a closed
	 * panel asks the server for nothing (PERF-HANDOFF thematiq Theming settings).
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 * @return {Promise|undefined} The request when it started at once.
	 */
	function thematiqWhenVisible() {
		var block = document.getElementById('nldesign-assistant-mark-enabled')
		if (typeof window.ThematiqWhenShown !== 'function') {
			return thematiqAssistantMarkMain()
		}
		return window.ThematiqWhenShown(block, thematiqAssistantMarkMain)
	}

	/**
	 * Load the settings, wire the form.
	 *
	 * @return {Promise|undefined} The request.
	 */
	function thematiqAssistantMarkMain() {
		var toggle = document.getElementById('nldesign-assistant-mark-enabled')
		var name = document.getElementById('nldesign-assistant-mark-organisation')
		var logo = document.getElementById('nldesign-assistant-mark-logo')
		var preview = document.getElementById('nldesign-assistant-mark-preview')
		var saveBtn = document.getElementById('nldesign-assistant-mark-save')
		var feedback = document.getElementById('nldesign-assistant-mark-feedback')
		if (!toggle || !name || !logo || !saveBtn || typeof OC === 'undefined') {
			return undefined
		}
		var url = OC.generateUrl('/apps/thematiq/settings/assistant-mark')
		var typing = null
		var drawn = null

		/**
		 * Fill the form with what the server saved, and tell the panel's header.
		 *
		 * @param {object} settings The saved settings.
		 */
		function fill(settings) {
			toggle.checked = settings.enabled === true
			name.value = settings.organisation || ''
			name.placeholder = settings.organisationDefault || ''
			logo.value = settings.logo || ''
			logo.placeholder = settings.logoDefault || ''
			document.dispatchEvent(
				new CustomEvent('thematiq:assistant-mark', {
					detail: { enabled: settings.enabled === true },
				}),
			)
		}

		/**
		 * Preview what the form says, saved or not. The preview is a live region,
		 * so an unchanged mark is not drawn (and announced) again.
		 */
		function redraw() {
			clearTimeout(typing)
			var mark = draft(toggle, name, logo)
			var key = JSON.stringify(mark)
			if (preview === null || key === drawn) {
				return
			}
			drawn = key
			renderPreview(preview, mark)
		}

		toggle.addEventListener('change', redraw)
		// Let the typing settle before the preview changes.
		;[name, logo].forEach(function (field) {
			field.addEventListener('input', function () {
				clearTimeout(typing)
				typing = setTimeout(redraw, 300)
			})
			field.addEventListener('change', redraw)
		})

		saveBtn.addEventListener('click', function () {
			feedback.textContent = ''
			saveBtn.disabled = true
			fetch(url, {
				method: 'POST',
				headers: {
					requesttoken: OC.requestToken,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					enabled: toggle.checked,
					organisation: name.value,
					logo: logo.value,
				}),
			})
				.then(function (res) {
					return res.json().then(function (body) {
						return { ok: res.ok, body: body }
					})
				})
				.then(function (result) {
					if (!result.ok) {
						feedback.textContent =
							result.body.error
							|| t(
								'thematiq',
								'The AI assistant settings could not be saved.',
							)
						if (result.body.error) {
							toggle.checked = false
							redraw()
						}
						return
					}
					fill(result.body)
					redraw()
					feedback.textContent = t(
						'thematiq',
						'AI assistant settings saved.',
					)
				})
				.catch(function () {
					feedback.textContent = t(
						'thematiq',
						'The AI assistant settings could not be saved.',
					)
				})
				.then(function () {
					saveBtn.disabled = false
				})
		})

		return fetch(url, { headers: { requesttoken: OC.requestToken } })
			.then(function (res) {
				return res.json()
			})
			.then(function (settings) {
				fill(settings)
				redraw()
			})
			.catch(function (err) {
				console.error('Error loading the AI assistant settings:', err)
			})
	}

	window.ThematiqAssistantMark = { renderPreview: renderPreview }
})()
