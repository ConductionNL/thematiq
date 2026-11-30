/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The cards of the Name, colour and logo tab (#nextcloud), as TqAdminNameColourLogo draws them.
 * Name and links saves Nextcloud's own name, weblink, slogan and legal links through Nextcloud's
 * theming endpoint; Colours and images mirrors General's "Keep the Nextcloud theme in line with
 * the set" switch and applies the set now, or puts Nextcloud's own colours and images back.
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
 */
;(function thematiqCoreThemingCards() {
	// The images and colours "Back to standard Nextcloud" undoes; name and links stay.
	var IMAGE_SETTINGS = [
		'primary_color',
		'background_color',
		'logo',
		'logoheader',
		'background',
		'favicon',
	]

	/**
	 * Post a form body to one of Nextcloud's theming endpoints.
	 *
	 * @param {string} path The endpoint under /apps/theming.
	 * @param {object} body The fields.
	 * @return {Promise<object>} The parsed response, rejected on an error.
	 */
	function theming(path, body) {
		return fetch(OC.generateUrl('/apps/theming' + path), {
			method: 'POST',
			headers: {
				requesttoken: OC.requestToken,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(body),
		}).then(function (response) {
			return response.json().then(function (data) {
				if (!response.ok) {
					var message = data && data.data && data.data.message
					throw new Error(message || String(response.status))
				}
				return data
			})
		})
	}

	/**
	 * Run the calls one after another, so Nextcloud's theming cache bumps once per value.
	 *
	 * @param {Array<function(): Promise>} calls The calls.
	 * @return {Promise} Settles after the last call.
	 */
	function inTurn(calls) {
		return calls.reduce(function (chain, call) {
			return chain.then(call)
		}, Promise.resolve())
	}

	/**
	 * Write a line into a card's status region.
	 *
	 * @param {HTMLElement|null} element The region.
	 * @param {string} text The line.
	 */
	function say(element, text) {
		if (element !== null) {
			element.textContent = text
		}
	}

	/**
	 * Wire Name and links: Save sends every field that changed since the page loaded or last saved.
	 */
	function wireLinks() {
		var form = document.getElementById('thematiq-core-links-form')
		if (form === null) {
			return
		}
		var status = document.getElementById('thematiq-core-links-status')
		form.addEventListener('submit', function (event) {
			event.preventDefault()
			var inputs = Array.prototype.slice.call(
				form.querySelectorAll('input[name]'),
			)
			var changed = inputs.filter(function (input) {
				return (
					input.value.trim() !== (input.getAttribute('data-saved') || '')
				)
			})
			if (changed.length === 0) {
				say(status, t('thematiq', 'Nothing changed.'))
				return
			}
			var button = form.querySelector('button[type="submit"]')
			button.disabled = true
			say(status, '')
			inTurn(
				changed.map(function (input) {
					return function () {
						var value = input.value.trim()
						return theming('/ajax/updateStylesheet', {
							setting: input.name,
							value: value,
						}).then(function () {
							input.value = value
							input.setAttribute('data-saved', value)
						})
					}
				}),
			)
				.then(function () {
					say(status, t('thematiq', 'Saved.'))
				})
				.catch(function (error) {
					say(status, error.message)
				})
				.finally(function () {
					button.disabled = false
				})
		})
	}

	/**
	 * Wire Colours and images: the switch mirrors General's, and the two buttons act on Nextcloud's theme.
	 */
	function wireImages() {
		var mirror = document.getElementById('thematiq-core-follows-mirror')
		var general = document.getElementById('thematiq-core-theming-follows')
		var status = document.getElementById('thematiq-core-images-status')
		var updateNow = document.getElementById('thematiq-core-update-now')
		var backToStandard = document.getElementById(
			'thematiq-core-back-to-standard',
		)

		if (mirror !== null && general !== null) {
			// General's switch saves the setting; this one hands its change over and follows the result.
			mirror.addEventListener('change', function () {
				general.checked = mirror.checked
				general.dispatchEvent(new Event('change'))
			})
			general.addEventListener('change', function () {
				mirror.checked = general.checked
			})
			new MutationObserver(function () {
				mirror.checked = general.checked
				mirror.disabled = general.disabled
			}).observe(general, { attributes: true })
		}

		/**
		 * Save the follow setting.
		 *
		 * @param {boolean} follows Whether Nextcloud's theme follows the set.
		 * @return {Promise<object>} The response.
		 */
		function setFollows(follows) {
			return fetch(
				OC.generateUrl('/apps/thematiq/settings/core-theming-follows'),
				{
					method: 'POST',
					headers: {
						requesttoken: OC.requestToken,
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({ follows: follows }),
				},
			).then(function (response) {
				return response.json().then(function (data) {
					if (!response.ok || data.status !== 'ok') {
						throw new Error(String(data.error || response.status))
					}
					return data
				})
			})
		}

		/**
		 * Disable both buttons while one works, and reload when it is done so the facts are current.
		 *
		 * @param {Promise} work The work.
		 */
		function busy(work) {
			updateNow.disabled = true
			backToStandard.disabled = true
			work.then(function () {
				window.location.reload()
			}).catch(function (error) {
				say(status, error.message)
				updateNow.disabled = false
				backToStandard.disabled = false
			})
		}

		if (updateNow !== null) {
			updateNow.addEventListener('click', function () {
				say(status, t('thematiq', 'Updating the Nextcloud theme…'))
				busy(setFollows(true))
			})
		}
		if (backToStandard !== null) {
			backToStandard.addEventListener('click', function () {
				say(
					status,
					t(
						'thematiq',
						"Putting Nextcloud's own colours and images back…",
					),
				)
				// The switch goes off first, or the next change of set would apply the set again.
				busy(
					setFollows(false).then(function () {
						return inTurn(
							IMAGE_SETTINGS.map(function (setting) {
								return function () {
									return theming('/ajax/undoChanges', {
										setting: setting,
									})
								}
							}),
						)
					}),
				)
			})
		}
	}

	/**
	 * Wire both cards.
	 */
	function init() {
		wireLinks()
		wireImages()
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init)
	} else {
		init()
	}
})()
