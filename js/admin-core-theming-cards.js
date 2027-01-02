/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The cards of the Name, colour and logo tab (#nextcloud), as TqAdminNameColourLogo draws them.
 * Name and links saves Nextcloud's own name, weblink, slogan and legal links through Nextcloud's
 * theming endpoint; Colours and images mirrors General's "Keep the Nextcloud theme in line with
 * the set" switch and applies the set now, or puts Nextcloud's own colours and images back. Dark
 * version of the logo saves which logo the dark mode shows, and uploads an own file.
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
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
	 * The column of Nextcloud's theming form that holds the logo button.
	 *
	 * @param {HTMLElement|null} core Nextcloud's theming section.
	 * @return {Element|null} The column, or null before Nextcloud drew its form.
	 */
	function logoColumn(core) {
		var logo =
			core !== null
				? core.querySelector('input[type="file"][name="logo"]')
				: null
		return logo !== null ? logo.closest('.settings-section > div') : null
	}

	/**
	 * The fields of the column above its divider, leaving out the note.
	 *
	 * @param {Element} column The column.
	 * @param {Element} note The lock note, which is not a field.
	 * @return {Array<HTMLElement>} The fields; without a divider, only those that hold an image.
	 */
	function fieldsAboveDivider(column, note) {
		var fields = []
		var children = Array.prototype.slice.call(column.children)
		for (var i = 0; i < children.length; i++) {
			if (children[i].tagName === 'HR') {
				return fields
			}
			if (children[i] !== note) {
				fields.push(children[i])
			}
		}
		return fields.filter(function (field) {
			return field.querySelector('input[type="file"]') !== null
		})
	}

	/**
	 * Mark a field Nextcloud refused, its message under it and tied to it, or clear the mark.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
	 * @param {HTMLInputElement} input The field.
	 * @param {string} message Nextcloud's message, or '' to clear.
	 */
	function markField(input, message) {
		var error = document.getElementById(input.id + '-error')
		var describedBy = [input.id + '-hint']
		if (message === '') {
			input.removeAttribute('aria-invalid')
		} else {
			input.setAttribute('aria-invalid', 'true')
		}
		if (error !== null) {
			showFieldError(error, message)
			if (message !== '') {
				describedBy.push(error.id)
			}
		}
		input.setAttribute('aria-describedby', describedBy.join(' '))
	}

	/**
	 * Write a refusal into its message element and show it, or hide the element when it is empty.
	 *
	 * @param {HTMLElement} error The message element under the field.
	 * @param {string} message Nextcloud's message, or ''.
	 * @return {void}
	 */
	function showFieldError(error, message) {
		error.textContent = message
		error.hidden = message === ''
	}

	/**
	 * Write the Save line as an outcome: an error is drawn as one, with its icon.
	 *
	 * @param {HTMLElement|null} element The line.
	 * @param {string} text The outcome.
	 * @param {boolean} failed Whether it is an error.
	 */
	function sayOutcome(element, text, failed) {
		say(element, text)
		if (element !== null) {
			element.classList.toggle('thematiq-core-card__status--error', failed)
		}
	}

	/**
	 * Wire Name and links: Save sends every field that changed since the page loaded or last saved.
	 * A value Nextcloud refuses marks its field invalid with Nextcloud's message under it.
	 */
	function wireLinks() {
		var form = document.getElementById('thematiq-core-links-form')
		if (form === null) {
			return
		}
		var status = document.getElementById('thematiq-core-links-status')
		form.addEventListener('input', function (event) {
			if (event.target.getAttribute('aria-invalid') === 'true') {
				markField(event.target, '')
			}
		})
		form.addEventListener('submit', function (event) {
			event.preventDefault()
			var inputs = Array.prototype.slice.call(
				form.querySelectorAll('input[name]'),
			)
			inputs.forEach(function (input) {
				markField(input, '')
			})
			var changed = inputs.filter(function (input) {
				return (
					input.value.trim() !== (input.getAttribute('data-saved') || '')
				)
			})
			if (changed.length === 0) {
				sayOutcome(status, t('thematiq', 'Nothing changed.'), false)
				return
			}
			var button = form.querySelector('button[type="submit"]')
			button.disabled = true
			sayOutcome(status, '', false)
			inTurn(
				changed.map(function (input) {
					return function () {
						var value = input.value.trim()
						return theming('/ajax/updateStylesheet', {
							setting: input.name,
							value: value,
						}).then(
							function () {
								input.value = value
								input.setAttribute('data-saved', value)
							},
							function (error) {
								error.input = input
								throw error
							},
						)
					}
				}),
			)
				.then(function () {
					sayOutcome(status, t('thematiq', 'Saved.'), false)
				})
				.catch(function (error) {
					if (error.input === undefined) {
						sayOutcome(status, error.message, true)
						return
					}
					var label = form.querySelector(
						'label[for="' + error.input.id + '"]',
					)
					markField(error.input, error.message)
					sayOutcome(
						status,
						t(
							'thematiq',
							'{field} was not saved.',
							{
								field:
									label !== null ? label.textContent.trim() : '',
							},
							undefined,
							{ escape: false },
						),
						true,
					)
					error.input.focus()
				})
				.finally(function () {
					button.disabled = false
				})
		})
	}

	/**
	 * While Nextcloud's theme follows the set, lock the fields of Nextcloud's own form the set fills
	 * (the colours, the background, the logos and the favicon: everything above its divider, before
	 * "Disable user theming"), with a note that points to the switch. Nextcloud mounts its form on
	 * its own time, so the lock is laid again whenever the form changes.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
	 * @param {boolean} initial Whether Nextcloud's theme follows the set on arrival.
	 * @return {function(boolean): void} Sets whether the fields are locked.
	 */
	function lockCoreFields(initial) {
		var core = document.getElementById('settings-admin-theming')
		var locked = initial
		var note = document.createElement('p')
		note.className = 'thematiq-core-lock-note'
		note.setAttribute('role', 'note')
		note.textContent = t(
			'thematiq',
			'Thematiq fills these from the active token set while "Keep the Nextcloud theme in line with the set" is on, under Colours and images above. Turn it off to change them here.',
		)

		/**
		 * The fields the set fills, in the column that holds Nextcloud's logo button.
		 *
		 * @return {Array<HTMLElement>} The fields, none before Nextcloud drew its form.
		 */
		function managed() {
			var column = logoColumn(core)
			if (column === null) {
				return []
			}
			return fieldsAboveDivider(column, note)
		}

		/**
		 * Lay the lock, or lift it.
		 */
		function apply() {
			var fields = managed()
			fields.forEach(function (field) {
				field.toggleAttribute('inert', locked)
				field.classList.toggle('thematiq-core-locked', locked)
			})
			if (locked === true && fields.length > 0) {
				if (note.nextElementSibling !== fields[0]) {
					fields[0].parentNode.insertBefore(note, fields[0])
				}
			} else if (note.parentNode !== null) {
				note.parentNode.removeChild(note)
			}
		}

		if (core !== null) {
			new MutationObserver(apply).observe(core, {
				childList: true,
				subtree: true,
			})
		}
		apply()

		return function (follows) {
			if (follows !== locked) {
				locked = follows
				apply()
			}
		}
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

		// The page arrives with the stored setting on the mirror; General's switch carries each change.
		var lock = lockCoreFields(mirror !== null && mirror.checked === true)

		if (mirror !== null && general !== null) {
			// General's switch saves the setting; this one hands its change over and follows the result.
			mirror.addEventListener('change', function () {
				general.checked = mirror.checked
				general.dispatchEvent(new Event('change'))
			})
			general.addEventListener('change', function () {
				mirror.checked = general.checked
				lock(general.checked)
			})
			new MutationObserver(function () {
				mirror.checked = general.checked
				mirror.disabled = general.disabled
				lock(general.checked)
			}).observe(general, { attributes: true })
		}

		/**
		 * Post to one of thematiq's core theming endpoints.
		 *
		 * @param {string} path The endpoint under /apps/thematiq/settings.
		 * @param {object} body The fields.
		 * @return {Promise<object>} The response.
		 */
		function post(path, body) {
			return fetch(OC.generateUrl('/apps/thematiq/settings' + path), {
				method: 'POST',
				headers: {
					requesttoken: OC.requestToken,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(body),
			}).then(function (response) {
				return response.json().then(function (data) {
					if (!response.ok || data.status !== 'ok') {
						throw new Error(String(data.error || response.status))
					}
					return data
				})
			})
		}

		/**
		 * Save the follow setting.
		 *
		 * @param {boolean} follows Whether Nextcloud's theme follows the set.
		 * @return {Promise<object>} The response.
		 */
		function setFollows(follows) {
			return post('/core-theming-follows', { follows: follows })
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
				updateNow.disabled = nothingToUpdate()
				backToStandard.disabled = false
			})
		}

		/**
		 * Whether the active set is Nextcloud's own, so there is no theme to hand Nextcloud.
		 *
		 * @return {boolean} True while "Update the Nextcloud theme now" has nothing to do.
		 */
		function nothingToUpdate() {
			var hint = document.getElementById('thematiq-core-update-now-hint')
			return hint !== null && hint.hidden === false
		}

		// A set applied on the page (not a preview in this session) changes what there is to update.
		document.addEventListener('thematiq:theme-applied', function (event) {
			var hint = document.getElementById('thematiq-core-update-now-hint')
			if (
				updateNow === null
				|| hint === null
				|| !event.detail
				|| event.detail.preview === true
			) {
				return
			}
			var nothing = event.detail.tokenSet === 'nextcloud'
			hint.hidden = !nothing
			updateNow.disabled = nothing
			if (nothing === true) {
				updateNow.setAttribute('aria-describedby', hint.id)
			} else {
				updateNow.removeAttribute('aria-describedby')
			}
		})

		if (updateNow !== null) {
			updateNow.addEventListener('click', function () {
				say(status, t('thematiq', 'Updating the Nextcloud theme…'))
				// Once: the switch keeps the value the administrator chose.
				busy(post('/core-theming-apply', {}))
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
	 * Read a JSON response, rejected with its error on a failure.
	 *
	 * @param {Response} response The response.
	 * @return {Promise<object>} The body.
	 */
	function jsonOrError(response) {
		return response.json().then(function (data) {
			if (!response.ok) {
				throw new Error(String((data && data.error) || response.status))
			}
			return data
		})
	}

	/**
	 * Wire Dark version of the logo: the own file's row shows with its choice; Save uploads a
	 * picked file first, then saves the choice.
	 */
	function wireDarkLogo() {
		var form = document.getElementById('thematiq-core-dark-logo-form')
		if (form === null) {
			return
		}
		var status = document.getElementById('thematiq-core-dark-logo-status')
		var fileRow = document.getElementById('thematiq-core-dark-logo-file-row')
		var fileInput = document.getElementById('thematiq-core-dark-logo-file')
		var current = document.getElementById('thematiq-core-dark-logo-current')

		/**
		 * The checked choice.
		 *
		 * @return {string} `set`, `same`, `custom` or ''.
		 */
		function chosen() {
			var checked = form.querySelector('input[name="mode"]:checked')
			return checked === null ? '' : checked.value
		}

		form.addEventListener('change', function (event) {
			if (event.target && event.target.name === 'mode') {
				fileRow.hidden = chosen() !== 'custom'
			}
		})

		form.addEventListener('submit', function (event) {
			event.preventDefault()
			var mode = chosen()
			var file =
				fileInput.files && fileInput.files.length > 0
					? fileInput.files[0]
					: null
			if (mode === form.dataset.saved && file === null) {
				say(status, t('thematiq', 'Nothing changed.'))
				return
			}
			var button = form.querySelector('button[type="submit"]')
			button.disabled = true
			say(status, '')
			var upload = Promise.resolve()
			if (mode === 'custom' && file !== null) {
				var body = new FormData()
				body.append('file', file)
				upload = fetch(
					OC.generateUrl('/apps/thematiq/settings/dark-logo/file'),
					{
						method: 'POST',
						headers: { requesttoken: OC.requestToken },
						body: body,
					},
				)
					.then(jsonOrError)
					.then(function (data) {
						fileInput.value = ''
						if (data.asset && current !== null) {
							current.textContent = data.asset.name
						}
					})
			}
			upload
				.then(function () {
					return fetch(
						OC.generateUrl('/apps/thematiq/settings/dark-logo'),
						{
							method: 'POST',
							headers: {
								requesttoken: OC.requestToken,
								'Content-Type': 'application/json',
							},
							body: JSON.stringify({ mode: mode }),
						},
					).then(jsonOrError)
				})
				.then(function (data) {
					form.dataset.saved = data.mode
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
	 * Wire the cards.
	 */
	function init() {
		wireLinks()
		wireImages()
		wireDarkLogo()
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init)
	} else {
		init()
	}
})()
