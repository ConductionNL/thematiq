/**
 * Layout and options (the TqLayout board), the panel of the Theming page at
 * #layout. js/admin-panels.js opens it and lends it the Layout card's options;
 * this script says under each what the active token set chooses, fills the
 * website and icon facts, and gives the row under the strip its Everything
 * follows the theme and Save actions. A choice made in the panel stays in the
 * preview and in the session list until Save puts every waiting choice live
 * for everyone; leaving the panel unsaved sets the options back. The overview
 * card still saves each choice at once.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-defaults-on-thematiqs-admin-page-req-tqqt-003
 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
 */
;(function thematiqLayoutPanel() {
	// The stock set's id, as CssInjectionService::STOCK_TOKEN_SET spells it.
	var STOCK_TOKEN_SET = 'nextcloud'
	/**
	 * What each option is called, and what a set that names nothing gives it.
	 * `key` is the option's name in a set's layout block.
	 */
	var OPTIONS = [
		{
			id: 'thematiq-workplace-layout',
			key: 'workplace_layout',
			fallback: 'default',
		},
		{ id: 'thematiq-header-style', key: 'header_style', fallback: 'default' },
		{
			id: 'thematiq-navigation-active-style',
			key: 'navigation_active_style',
			fallback: 'default',
		},
		{
			id: 'thematiq-navigation-width-input',
			key: 'navigation_width',
			fallback: '',
		},
		{ id: 'thematiq-brand-stripe', key: 'brand_stripe', fallback: '0' },
		{
			id: 'thematiq-brand-stripe-placement',
			key: 'brand_stripe_placement',
			fallback: 'header-and-login',
		},
		{
			id: 'thematiq-brand-stripe-edge',
			key: 'brand_stripe_edge',
			fallback: 'bottom',
		},
		{
			id: 'thematiq-workplace-bar-logo',
			key: 'workplace_bar_logo',
			fallback: 'emblem',
		},
		{ id: 'thematiq-login-watermark', key: 'login_watermark', fallback: '1' },
	]
	var CHECKS = [
		'thematiq-showCreateButton',
		'thematiq-showCreateRow',
		'thematiq-showContactsMenu',
		'nldesign-show-menu-labels',
		'nldesign-hide-slogan',
		'nldesign-primary-drives-components',
		'nldesign-dark-variants',
	]
	// The choices waiting for Save, by control id: what the list shows.
	var session = {}
	// What each held control showed when it was last saved, by control id.
	var savedState = {}
	// True while Save hands the waiting choices to their own save handlers.
	var releasing = false
	// The Save button of the open panel, or null.
	var saveButton = null
	// The navigation width field, and the message under it while it is invalid.
	var WIDTH_ID = 'thematiq-navigation-width-input'
	var WIDTH_ERROR_ID = WIDTH_ID + '-error'
	// The layout options Save handed on, until the server stores or refuses them.
	var pending = []
	// Whether the card already said why its options wait for a valid width.
	var widthToldOnce = false

	/**
	 * A translated string of the app, with `{name}` placeholders filled. Not
	 * escaped for HTML: the panel only ever sets it as text.
	 *
	 * @param {string} text The English text.
	 * @param {object} [vars] The placeholders.
	 * @return {string} The text in the reader's language.
	 */
	function tr(text, vars) {
		if (typeof window.t === 'function') {
			return window.t('thematiq', text, vars, undefined, { escape: false })
		}
		return text.replace(/{(\w+)}/g, function (match, key) {
			return vars && key in vars ? String(vars[key]) : match
		})
	}

	/**
	 * Show a short message as Nextcloud's toast; nothing when the page has none.
	 *
	 * @param {string} message The message.
	 * @return {void}
	 */
	function toast(message) {
		try {
			window.OCP.Toast.message(message)
		} catch (e) {
			// A message must never break the change that raised it.
		}
	}

	/**
	 * The active token set's catalogue entry.
	 *
	 * @return {object} The entry, or an empty one.
	 */
	function activeSet() {
		var select = document.getElementById('nldesign-token-set-select')
		var sets = []
		try {
			sets = window.OCP.InitialState.loadState('thematiq', 'tokenSets', [])
		} catch (e) {
			sets = []
		}
		var id = select !== null ? select.value : ''
		return (
			(sets || []).find(function (set) {
				return set.id === id
			}) || { name: id }
		)
	}

	/**
	 * What the active set chooses for an option, as the control's value.
	 *
	 * @param {object} option The option.
	 * @param {object} layout The set's layout block.
	 * @return {string} The value.
	 */
	function themeValue(option, layout) {
		var value = layout[option.key]
		if (value === undefined || value === null) {
			return option.fallback
		}
		if (typeof value === 'boolean') {
			return value === true ? '1' : '0'
		}
		return String(value)
	}

	/**
	 * How a value reads in a sentence: the option's own words, starting small.
	 *
	 * @param {HTMLElement} control The select or field.
	 * @param {string} value The value.
	 * @return {string} The words.
	 */
	function words(control, value) {
		if (control.tagName !== 'SELECT') {
			return value === ''
				? tr("Nextcloud's own width")
				: tr('{width} px', { width: value })
		}
		var match = Array.prototype.find.call(control.options, function (opt) {
			return opt.value === value
		})
		var text = match !== undefined ? match.textContent.trim() : value
		return text.charAt(0).toLowerCase() + text.slice(1)
	}

	/**
	 * Write under each option what the theme chooses.
	 *
	 * @return {void}
	 */
	function sayWhatTheThemeSays() {
		var layout = activeSet().layout || {}
		OPTIONS.forEach(function (option) {
			var control = document.getElementById(option.id)
			if (control === null) {
				return
			}
			var holder = control.closest('.nldesign-option') || control.parentNode
			var line = holder.querySelector('.thematiq-panel__now')
			if (line === null) {
				line = document.createElement('span')
				line.className = 'thematiq-panel__now'
				control.insertAdjacentElement('afterend', line)
			}
			var theme = themeValue(option, layout)
			line.textContent =
				control.value !== '' && control.value === theme
					? tr('Chosen, the theme says the same')
					: tr('The theme says: {choice}', {
							choice: words(control, theme),
						})
		})
	}

	/**
	 * What is wrong with the navigation width: empty follows the theme, else a
	 * whole number within the field's min and max is what the server accepts.
	 *
	 * @param {HTMLInputElement} control The width field.
	 * @return {string} The message, or '' when the width is fine.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-navigation-width-is-an-admin-option
	 */
	function widthProblem(control) {
		var min = Number(control.getAttribute('min') || 200)
		var max = Number(control.getAttribute('max') || 480)
		var value = String(control.value).trim()
		var badInput = control.validity !== undefined && control.validity.badInput
		if (value === '' && badInput !== true) {
			return ''
		}
		var width = Number(value)
		if (
			badInput === true
			|| !/^\d+$/.test(value)
			|| width < min
			|| width > max
		) {
			return tr('Use a width from {min} to {max} pixels.', {
				min: min,
				max: max,
			})
		}
		return ''
	}

	/**
	 * Mark the navigation width field invalid, with its message under it and
	 * tied to it, or clear that again.
	 *
	 * @param {string} [refusal] The server's reason, which marks the field whatever it holds.
	 * @return {boolean} Whether the width is fine.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-navigation-width-is-an-admin-option
	 */
	function checkWidth(refusal) {
		var control = document.getElementById(WIDTH_ID)
		if (control === null) {
			return true
		}
		var problem = refusal || widthProblem(control)
		var error = document.getElementById(WIDTH_ERROR_ID)
		if (error === null) {
			error = el('p', 'thematiq-field-error')
			error.id = WIDTH_ERROR_ID
		}
		control.insertAdjacentElement('afterend', error)
		error.textContent = problem
		error.hidden = problem === ''
		var described = (control.getAttribute('aria-describedby') || '')
			.split(/\s+/)
			.filter(function (id) {
				return id !== '' && id !== WIDTH_ERROR_ID
			})
		if (problem !== '') {
			control.setAttribute('aria-invalid', 'true')
			described.unshift(WIDTH_ERROR_ID)
		} else {
			control.removeAttribute('aria-invalid')
		}
		if (described.length > 0) {
			control.setAttribute('aria-describedby', described.join(' '))
		} else {
			control.removeAttribute('aria-describedby')
		}
		return problem === ''
	}

	/**
	 * The label of a control, as the page shows it.
	 *
	 * @param {HTMLElement} control The control.
	 * @return {string} The label.
	 */
	function labelOf(control) {
		var label = document.querySelector('label[for="' + control.id + '"]')
		return label !== null ? label.textContent.trim() : control.id
	}

	/**
	 * List the choices waiting for Save, and enable Save while there are any.
	 *
	 * @return {void}
	 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
	 */
	function drawSession() {
		var panel = document.querySelector('[data-thematiq-panel="layout"]')
		if (panel === null) {
			return
		}
		var ids = Object.keys(session)
		panel.querySelector('.thematiq-panel__count').textContent = String(
			ids.length,
		)
		panel.querySelector('.thematiq-layout-panel__summary').textContent =
			ids.length === 0
				? tr('No choices waiting to be saved.')
				: ids.length === 1
					? tr('1 choice, only in the preview until you save.')
					: tr('{count} choices, only in the preview until you save.', {
							count: ids.length,
						})
		if (saveButton !== null) {
			// Off while nothing waits, and while the server has the options in hand.
			saveButton.disabled = ids.length === 0 || pending.length > 0
		}
		var list = panel.querySelector('.thematiq-layout-panel__changes')
		list.replaceChildren.apply(
			list,
			ids.map(function (id) {
				var row = document.createElement('div')
				row.className = 'thematiq-layout-panel__change'
				var name = document.createElement('span')
				name.className = 'thematiq-layout-panel__change-name'
				name.textContent = session[id].label
				var value = document.createElement('span')
				value.className = 'thematiq-layout-panel__change-value'
				value.textContent = session[id].value
				row.appendChild(name)
				row.appendChild(value)
				return row
			}),
		)
	}

	/**
	 * Remember a choice for the session list, or forget it when the control
	 * is back at its saved value.
	 *
	 * @param {Event} event The change.
	 * @return {void}
	 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
	 */
	function remember(event) {
		var control = event.target
		if (!(control instanceof HTMLElement) || control.id === '') {
			return
		}
		if (
			control.id in savedState
			&& stateOf(control) === savedState[control.id]
		) {
			delete session[control.id]
			drawSession()
			sayWhatTheThemeSays()
			drawPreviews()
			return
		}
		var option = OPTIONS.find(function (entry) {
			return entry.id === control.id
		})
		var value
		if (option !== undefined) {
			value =
				control.value === ''
					? tr('Follow the theme')
					: words(control, control.value)
		} else if (CHECKS.indexOf(control.id) !== -1) {
			value = control.checked === true ? tr('on') : tr('off')
		} else {
			return
		}
		session[control.id] = { label: labelOf(control), value: value }
		drawSession()
		sayWhatTheThemeSays()
		drawPreviews()
	}

	/**
	 * The ids of every control the panel holds until Save.
	 *
	 * @return {Array<string>} The ids.
	 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
	 */
	function heldIds() {
		return optionIds().concat(CHECKS)
	}

	/**
	 * The ids of the layout options, which one request saves together.
	 *
	 * @return {Array<string>} The ids.
	 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
	 */
	function optionIds() {
		return OPTIONS.map(function (option) {
			return option.id
		})
	}

	/**
	 * What a control shows: a switch's state, or a field's value.
	 *
	 * @param {HTMLElement} control The control.
	 * @return {boolean|string} The state.
	 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
	 */
	function stateOf(control) {
		return control.type === 'checkbox'
			? control.checked === true
			: String(control.value)
	}

	/**
	 * Note what every held control, or the given ones, shows now as its saved state.
	 *
	 * @param {Array<string>} [ids] The controls; every held one when left out.
	 * @return {void}
	 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
	 */
	function snapshot(ids) {
		;(ids || heldIds()).forEach(function (id) {
			var control = document.getElementById(id)
			if (control !== null) {
				savedState[id] = stateOf(control)
			}
		})
	}

	/**
	 * Keep a choice made in the panel in the preview: stop the change before
	 * the control's own save handler hears it, and list it as waiting. Choices
	 * on the overview card, and the ones Save hands on, pass untouched.
	 *
	 * @param {Event} event The change, heard on its way down.
	 * @return {void}
	 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
	 */
	function hold(event) {
		var control = event.target
		var inPanel =
			control instanceof HTMLElement
			&& control.closest('[data-thematiq-panel="layout"]') !== null
		if (control instanceof HTMLElement && control.id === WIDTH_ID) {
			checkWidth()
		}
		// On the card every layout option saves all of them, the width too: while
		// the width is invalid none of them reaches the save handler.
		if (
			inPanel === false
			&& control instanceof HTMLElement
			&& optionIds().indexOf(control.id) !== -1
			&& checkWidth() === false
		) {
			event.stopPropagation()
			// A toast, not a focus move: a change event must not move the reader (WCAG 3.2.2).
			if (control.id !== WIDTH_ID && widthToldOnce === false) {
				widthToldOnce = true
				toast(
					tr(
						'Correct the navigation width first: the layout options are saved together.',
					),
				)
			}
			return
		}
		if (control instanceof HTMLElement && control.id === WIDTH_ID) {
			widthToldOnce = false
		}
		if (
			releasing === true
			|| !(control instanceof HTMLElement)
			|| heldIds().indexOf(control.id) === -1
			|| control.closest('[data-thematiq-panel="layout"]') === null
		) {
			return
		}
		event.stopPropagation()
		if (!(control.id in savedState)) {
			// A control the page added later: its saved state is the other one.
			savedState[control.id] =
				control.type === 'checkbox' ? control.checked !== true : ''
		}
		remember(event)
	}

	/**
	 * Put every waiting choice live: hand each to its own save handler (the
	 * layout options once, since one request carries them all), then empty
	 * the list. The layout options stay listed until the server has stored
	 * them, and stay waiting when it refuses them.
	 *
	 * @return {void}
	 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
	 */
	function save() {
		// One request carries every layout option, so an invalid width holds them all.
		if (checkWidth() === false) {
			document.getElementById(WIDTH_ID).focus()
			return
		}
		var options = optionIds()
		var optionsSent = false
		releasing = true
		try {
			Object.keys(session).forEach(function (id) {
				var control = document.getElementById(id)
				if (control === null) {
					return
				}
				if (options.indexOf(id) !== -1) {
					if (optionsSent === true) {
						return
					}
					optionsSent = true
				}
				control.dispatchEvent(new Event('change', { bubbles: true }))
			})
		} finally {
			releasing = false
		}
		var waiting = {}
		pending = []
		if (optionsSent === true) {
			Object.keys(session).forEach(function (id) {
				if (options.indexOf(id) !== -1) {
					waiting[id] = session[id]
					pending.push(id)
				}
			})
		}
		session = waiting
		snapshot(
			heldIds().filter(function (id) {
				return pending.indexOf(id) === -1
			}),
		)
		drawSession()
	}

	/**
	 * The server stored the layout options Save handed on: they are saved now.
	 *
	 * @return {void}
	 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
	 */
	function settle() {
		pending.forEach(function (id) {
			delete session[id]
		})
		snapshot(pending)
		pending = []
		drawSession()
	}

	/**
	 * The server refused the layout options: they stay in the list, unsaved,
	 * and a refused width is marked with the reason.
	 *
	 * @param {CustomEvent} event The refusal, with the control and the reason.
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-navigation-width-is-an-admin-option
	 */
	function refused(event) {
		var detail = event.detail || {}
		var sent = pending
		pending = []
		if (sent.length > 0 && saveButton === null) {
			// The panel closed meanwhile: as leaving it unsaved, set them back.
			sent.forEach(function (id) {
				var control = document.getElementById(id)
				if (control !== null && id in savedState) {
					if (control.type === 'checkbox') {
						control.checked = savedState[id] === true
					} else {
						control.value = savedState[id]
					}
				}
				delete session[id]
			})
			checkWidth()
		} else if (detail.controlId === WIDTH_ID) {
			checkWidth(detail.reason || '')
		}
		drawSession()
	}

	/**
	 * Set every waiting choice back to its saved state, without saving, and
	 * empty the list: what leaving the panel unsaved does.
	 *
	 * @return {void}
	 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
	 */
	function discard() {
		// What Save already handed to the server stays until the server answers.
		var sent = {}
		Object.keys(session).forEach(function (id) {
			var control = document.getElementById(id)
			if (pending.indexOf(id) !== -1) {
				sent[id] = session[id]
				return
			}
			if (control === null || !(id in savedState)) {
				return
			}
			if (control.type === 'checkbox') {
				control.checked = savedState[id] === true
			} else {
				control.value = savedState[id]
			}
		})
		session = sent
		checkWidth()
		drawSession()
	}

	/**
	 * A size in pixels, or null when the value is not one.
	 *
	 * @param {string} value A CSS length.
	 * @return {number|null} The pixels.
	 */
	function pixels(value) {
		var match = /^(\d+(?:\.\d+)?)(px|rem)$/.exec(String(value).trim())
		if (match === null) {
			return null
		}
		return Math.round(
			match[2] === 'rem' ? parseFloat(match[1]) * 16 : parseFloat(match[1]),
		)
	}

	/**
	 * Fill the website fact from the sizes the set gives the website.
	 *
	 * @return {void}
	 */
	function drawWebsite() {
		var panel = document.querySelector('[data-thematiq-panel="layout"]')
		if (panel === null) {
			return
		}
		var style = getComputedStyle(document.body)
		var parts = []
		var heading = pixels(
			style.getPropertyValue('--nldesign-website-heading-1-font-size'),
		)
		var body = pixels(
			style.getPropertyValue('--nldesign-website-content-font-size'),
		)
		var page = pixels(
			style.getPropertyValue('--nldesign-website-page-max-width'),
		)
		if (heading !== null) {
			parts.push(tr('Heading 1 {size} px', { size: heading }))
		}
		if (body !== null) {
			parts.push(tr('text {size} px', { size: body }))
		}
		if (page !== null) {
			parts.push(tr('page {size} px', { size: page }))
		}
		panel.querySelector('.thematiq-layout-panel__website').textContent =
			parts.length > 0
				? parts.join(', ')
				: tr('The set gives the website no sizes.')
		var source = document.querySelector('.thematiq-lettering__link')
		var link = panel.querySelector('.thematiq-layout-panel__website-link')
		if (source !== null && source.getAttribute('href')) {
			link.setAttribute('href', source.getAttribute('href'))
			link.hidden = false
		} else {
			link.hidden = true
		}
	}

	/**
	 * What an option comes to: the admin's choice, or the theme's.
	 *
	 * @param {string} id The control's id.
	 * @return {string} The value.
	 */
	function effective(id) {
		var option = OPTIONS.find(function (entry) {
			return entry.id === id
		})
		var control = document.getElementById(id)
		if (option === undefined || control === null) {
			return ''
		}
		return control.value !== ''
			? control.value
			: themeValue(option, activeSet().layout || {})
	}

	/**
	 * An element with a class and, optionally, text.
	 *
	 * @param {string} tag The tag.
	 * @param {string} className The class.
	 * @param {string} [text] The text.
	 * @return {HTMLElement} The element.
	 */
	function el(tag, className, text) {
		var node = document.createElement(tag)
		node.className = className
		if (text !== undefined) {
			node.textContent = text
		}
		return node
	}

	/**
	 * The four app icons of Nextcloud's own top bar in the Before drawing:
	 * Files, Calendar, Mail and Talk (Material Design Icons paths).
	 */
	var APP_ICONS = [
		'M20,18H4V8H20M20,6H12L10,4H4C2.89,4 2,4.89 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V8C22,6.89 21.1,6 20,6Z',
		'M12 12H17V17H12V12M19 3H18V1H16V3H8V1H6V3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3M19 5V7H5V5H19M5 19V9H19V19H5Z',
		'M22 6C22 4.9 21.1 4 20 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6M20 6L12 11L4 6H20M20 18H4V8L12 13L20 8V18Z',
		'M15,4V11H5.17L4,12.17V4H15M16,2H3A1,1 0 0,0 2,3V17L6,13H16A1,1 0 0,0 17,12V3A1,1 0 0,0 16,2M21,6H19V15H6V17A1,1 0 0,0 7,18H18L22,22V7A1,1 0 0,0 21,6Z',
	]

	/**
	 * Nextcloud's capabilities as the page received them.
	 *
	 * @return {object} The capabilities, or an empty object.
	 * @spec openspec/specs/admin-settings/spec.md#requirement-each-tool-is-the-page-or-panel-its-board-draws-req-aset-103
	 */
	function capabilities() {
		try {
			return (
				window.OCP.InitialState.loadState('core', 'capabilities', {}) || {}
			)
		} catch (e) {
			return {}
		}
	}

	/**
	 * The organisation's name as the top bar shows it: Nextcloud's theming name.
	 *
	 * @return {string} The name, or ''.
	 * @spec openspec/specs/admin-settings/spec.md#requirement-each-tool-is-the-page-or-panel-its-board-draws-req-aset-103
	 */
	function organisationName() {
		var theming = capabilities().theming || {}
		if (typeof theming.name === 'string' && theming.name.trim() !== '') {
			return theming.name.trim()
		}
		return window.OC && window.OC.theme ? window.OC.theme.name || '' : ''
	}

	/**
	 * The role the workplace top bar shows under the person's name, from the
	 * profile; '' when the page has none.
	 *
	 * @return {string} The role.
	 * @spec openspec/specs/admin-settings/spec.md#requirement-each-tool-is-the-page-or-panel-its-board-draws-req-aset-103
	 */
	function headerRole() {
		var person = null
		try {
			person = window.OCP.InitialState.loadState(
				'thematiq',
				'header-user',
				null,
			)
		} catch (e) {
			person = null
		}
		return person !== null && typeof person.role === 'string'
			? person.role.trim()
			: ''
	}

	/**
	 * The logo at the start of a drawn top bar, as the real bar draws it: the
	 * set's emblem beside the organisation in the workplace bar, Nextcloud's own
	 * header logo otherwise. An empty, decorative placeholder without a logo.
	 *
	 * @param {boolean} emblem Whether to draw the workplace bar's emblem.
	 * @return {HTMLElement} The logo.
	 * @spec openspec/specs/admin-settings/spec.md#requirement-each-tool-is-the-page-or-panel-its-board-draws-req-aset-103
	 */
	function logoImage(emblem) {
		var caps = capabilities()
		var logos = (caps.nldesign && caps.nldesign.logos) || {}
		var theming = caps.theming || {}
		var src = ''
		if (emblem === true && typeof logos.emblem === 'string') {
			src = logos.emblem
		}
		if (src === '' && typeof theming.logoheader === 'string') {
			src = theming.logoheader
		}
		if (src === '' && typeof theming.logo === 'string') {
			src = theming.logo
		}
		if (src === '') {
			return el('span', 'thematiq-preview__logo')
		}
		var img = el(
			'img',
			'thematiq-preview__logo'
				+ (emblem === true ? ' thematiq-preview__logo--emblem' : ''),
		)
		img.src = src
		img.alt = ''
		return img
	}

	/**
	 * One app icon of the drawn top bar.
	 *
	 * @param {string} path The icon's path.
	 * @return {SVGElement} The icon.
	 * @spec openspec/specs/admin-settings/spec.md#requirement-each-tool-is-the-page-or-panel-its-board-draws-req-aset-103
	 */
	function appIcon(path) {
		var ns = 'http://www.w3.org/2000/svg'
		var svg = document.createElementNS(ns, 'svg')
		svg.setAttribute('class', 'thematiq-preview__icon')
		svg.setAttribute('viewBox', '0 0 24 24')
		svg.setAttribute('width', '18')
		svg.setAttribute('height', '18')
		svg.setAttribute('aria-hidden', 'true')
		var shape = document.createElementNS(ns, 'path')
		shape.setAttribute('d', path)
		shape.setAttribute('fill', 'currentColor')
		svg.appendChild(shape)
		return svg
	}

	/**
	 * A small drawing of the workspace: top bar, menu and content.
	 *
	 * @param {boolean} after Whether to draw the choices, or Nextcloud's default.
	 * @return {HTMLElement} The drawing.
	 */
	function workspaceDrawing(after) {
		var light =
			after === true && effective('thematiq-workplace-layout') === 'light'
		var workplace =
			light === true
			&& ['workplace', 'hairline', 'dark'].indexOf(
				effective('thematiq-header-style'),
			) !== -1
		var soft =
			after === true
			&& effective('thematiq-navigation-active-style') === 'soft'
		var user =
			typeof window.OC !== 'undefined'
			&& typeof window.OC.getCurrentUser === 'function'
				? window.OC.getCurrentUser()
				: null
		var name = user !== null && user.displayName ? user.displayName : ''
		var initials = name
			.split(/\s+/)
			.map(function (part) {
				return part.charAt(0)
			})
			.join('')
			.slice(0, 2)
			.toUpperCase()

		var frame = el('div', 'thematiq-preview')
		var bar = el(
			'div',
			'thematiq-preview__bar'
				+ (light === true ? ' thematiq-preview__bar--light' : ''),
		)
		bar.appendChild(logoImage(workplace === true))
		if (workplace === true) {
			var app = el('span', 'thematiq-preview__app')
			app.appendChild(el('span', 'thematiq-preview__org', organisationName()))
			app.appendChild(el('strong', 'thematiq-preview__app-name', tr('Files')))
			bar.appendChild(app)
			bar.appendChild(el('span', 'thematiq-preview__search'))
		} else {
			APP_ICONS.forEach(function (path) {
				bar.appendChild(appIcon(path))
			})
			bar.appendChild(el('span', 'thematiq-preview__spacer'))
		}
		bar.appendChild(el('span', 'thematiq-preview__avatar', initials))
		if (workplace === true) {
			var person = el('span', 'thematiq-preview__person')
			person.appendChild(el('strong', 'thematiq-preview__user', name))
			var role = headerRole()
			if (role !== '') {
				person.appendChild(el('span', 'thematiq-preview__role', role))
			}
			bar.appendChild(person)
		}
		frame.appendChild(bar)

		var body = el('div', 'thematiq-preview__body')
		var nav = el('div', 'thematiq-preview__nav')
		;[tr('All files'), tr('Recent'), tr('Favourites'), tr('Shared')].forEach(
			function (label, index) {
				var entry = el('span', 'thematiq-preview__entry', label)
				if (index === 0) {
					entry.classList.add(
						soft === true
							? 'thematiq-preview__entry--soft'
							: 'thematiq-preview__entry--filled',
					)
				}
				nav.appendChild(entry)
			},
		)
		var content = el('div', 'thematiq-preview__content')
		content.appendChild(el('span', 'thematiq-preview__line'))
		content.appendChild(el('span', 'thematiq-preview__block'))
		content.appendChild(
			el('span', 'thematiq-preview__block thematiq-preview__block--small'),
		)
		body.appendChild(nav)
		body.appendChild(content)
		frame.appendChild(body)
		return frame
	}

	/**
	 * What the choices come to, in one or two sentences.
	 *
	 * @return {string} The sentences.
	 */
	function afterCaption() {
		var light = effective('thematiq-workplace-layout') === 'light'
		var bar =
			light === true && effective('thematiq-header-style') === 'dark'
				? tr('Top bar in the primary colour')
				: light === true
					? ['workplace', 'hairline'].indexOf(
							effective('thematiq-header-style'),
						) !== -1
						? tr('White top bar with your name and role')
						: tr('White top bar')
					: tr('Top bar in the primary colour')
		var width = effective('thematiq-navigation-width-input')
		var parts = [bar]
		if (width !== '') {
			parts.push(tr('menu of {width} px', { width: width }))
		}
		parts.push(
			effective('thematiq-navigation-active-style') === 'soft'
				? tr('the chosen entry in a soft tint')
				: tr('the chosen entry filled'),
		)
		var stripe = effective('thematiq-brand-stripe') === '1'
		var placement = effective('thematiq-brand-stripe-placement')
		var stripeLine =
			stripe === false
				? tr('No brand stripe.')
				: placement === 'login'
					? tr('The brand stripe is only on the login card.')
					: placement === 'header'
						? tr('The brand stripe is only under the top bar.')
						: tr(
								'The brand stripe is under the top bar and on the login card.',
							)
		return parts.join(', ') + '. ' + stripeLine
	}

	/**
	 * A small drawing of the login card.
	 *
	 * @return {HTMLElement} The drawing.
	 */
	function loginDrawing() {
		var stripe =
			effective('thematiq-brand-stripe') === '1'
			&& effective('thematiq-brand-stripe-placement') !== 'header'
		var stage = el('div', 'thematiq-preview-login')
		if (effective('thematiq-login-watermark') === '1') {
			stage.appendChild(el('span', 'thematiq-preview-login__watermark'))
		}
		var card = el('div', 'thematiq-preview-login__card')
		if (stripe === true) {
			var bands = el('div', 'thematiq-preview-login__stripe')
			bands.appendChild(el('span', ''))
			bands.appendChild(el('span', ''))
			bands.appendChild(el('span', ''))
			card.appendChild(bands)
		}
		var form = el('div', 'thematiq-preview-login__form')
		form.appendChild(logoImage(false))
		form.appendChild(el('span', 'thematiq-preview-login__field'))
		form.appendChild(el('span', 'thematiq-preview-login__field'))
		form.appendChild(el('span', 'thematiq-preview-login__button', tr('Log in')))
		card.appendChild(form)
		stage.appendChild(card)
		return stage
	}

	/**
	 * What the login card shows, in one sentence.
	 *
	 * @return {string} The sentence.
	 */
	function loginCaption() {
		var parts = []
		var stripe =
			effective('thematiq-brand-stripe') === '1'
			&& effective('thematiq-brand-stripe-placement') !== 'header'
		parts.push(
			stripe === true
				? tr('Brand stripe on the card')
				: tr('No brand stripe on the card'),
		)
		parts.push(
			effective('thematiq-login-watermark') === '1'
				? tr('emblem large and faint behind it')
				: tr('no emblem behind it'),
		)
		var slogan = document.getElementById('nldesign-hide-slogan')
		parts.push(
			slogan !== null && slogan.checked === true
				? tr('no slogan')
				: tr('with the slogan'),
		)
		return parts.join(', ') + '.'
	}

	/**
	 * A preview card of the aside.
	 *
	 * @param {string} title The title.
	 * @param {string|null} pill The pill beside the title.
	 * @param {HTMLElement} drawing The drawing.
	 * @param {string} caption The line under it.
	 * @param {string} modifier A class for the card.
	 * @return {HTMLElement} The card.
	 */
	function previewCard(title, pill, drawing, caption, modifier) {
		var card = el(
			'section',
			'thematiq-card thematiq-panel__card thematiq-layout-panel__preview '
				+ modifier,
		)
		var head = el('div', 'thematiq-panel__card-head')
		head.appendChild(el('h2', 'thematiq-panel__card-title', title))
		if (pill !== null) {
			head.appendChild(el('span', 'thematiq-layout-panel__pill', pill))
		}
		card.appendChild(head)
		card.appendChild(drawing)
		card.appendChild(el('span', 'thematiq-panel__fact-hint', caption))
		return card
	}

	/**
	 * Draw Before, After and the login card in the aside.
	 *
	 * @return {void}
	 */
	function drawPreviews() {
		var aside = document.querySelector(
			'[data-thematiq-panel="layout"] .thematiq-panel__aside',
		)
		if (aside === null) {
			return
		}
		aside
			.querySelectorAll('.thematiq-layout-panel__preview')
			.forEach(function (card) {
				card.remove()
			})
		aside.appendChild(
			previewCard(
				tr('Before'),
				tr('Nextcloud default'),
				workspaceDrawing(false),
				tr(
					'Top bar in the primary colour, icons only, the chosen entry filled.',
				),
				'thematiq-layout-panel__preview--before',
			),
		)
		aside.appendChild(
			previewCard(
				tr('After'),
				tr('With these choices'),
				workspaceDrawing(true),
				afterCaption(),
				'thematiq-layout-panel__preview--after thematiq-card--result',
			),
		)
		aside.appendChild(
			previewCard(
				tr('Login card'),
				null,
				loginDrawing(),
				loginCaption(),
				'thematiq-layout-panel__preview--login',
			),
		)
		// The entries to sibling panels close the aside, after the login card.
		aside.querySelectorAll('.thematiq-panel__entry').forEach(function (card) {
			aside.appendChild(card)
		})
	}

	/**
	 * Fill the dark variant fact with the version of the generator that wrote
	 * the active set's dark file; hidden when the file names none.
	 *
	 * @return {Promise<void>} Done.
	 * @spec openspec/specs/admin-settings/spec.md#requirement-each-tool-is-the-page-or-panel-its-board-draws-req-aset-103
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	function drawDarkVersion() {
		var panel = document.querySelector('[data-thematiq-panel="layout"]')
		var line =
			panel !== null
				? panel.querySelector('.thematiq-layout-panel__dark-version')
				: null
		var id = activeSet().id
		// The stock set has no generated dark file (Nextcloud's own dark theme
		// is its dark variant): no request, no 404, the line stays hidden.
		if (id === STOCK_TOKEN_SET && line !== null) {
			line.textContent = ''
			line.hidden = true
			return Promise.resolve()
		}
		if (
			line === null
			|| !id
			|| !window.OC
			|| typeof window.OC.linkTo !== 'function'
		) {
			return Promise.resolve()
		}
		return fetch(window.OC.linkTo('thematiq', 'css/tokens/dark/' + id + '.css'))
			.then(function (response) {
				return response.ok ? response.text() : ''
			})
			.catch(function () {
				return ''
			})
			.then(function (text) {
				var version = /DarkPaletteService v(\d+)/.exec(text)
				line.textContent =
					version !== null
						? tr('Generator version {version}', { version: version[1] })
						: ''
				line.hidden = version === null
			})
	}

	/**
	 * Let every option follow the theme again.
	 *
	 * @return {void}
	 */
	function followTheTheme() {
		OPTIONS.forEach(function (option) {
			var control = document.getElementById(option.id)
			if (control === null || control.value === '') {
				return
			}
			control.value = ''
			control.dispatchEvent(new Event('change', { bubbles: true }))
		})
	}

	/**
	 * The panel's actions in the row under the strip: Everything follows the theme, and
	 * Save, which is off while no choice waits.
	 *
	 * @return {Array<HTMLElement>} The buttons.
	 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
	 */
	function actions() {
		var button = document.createElement('button')
		button.type = 'button'
		button.className =
			'thematiq-page-header__action thematiq-layout-panel__follow'
		button.textContent = tr('Everything follows the theme')
		button.dataset.thematiqIcon = 'restore'
		button.addEventListener('click', followTheTheme)
		saveButton = document.createElement('button')
		saveButton.type = 'button'
		saveButton.className =
			'thematiq-page-header__action thematiq-page-header__action--primary thematiq-layout-panel__save'
		saveButton.textContent = tr('Save')
		saveButton.dataset.thematiqIcon = 'check'
		saveButton.disabled = Object.keys(session).length === 0
		saveButton.addEventListener('click', save)
		return [button, saveButton]
	}

	/**
	 * The two create switches and the contacts menu switch of the Menu card,
	 * the administrator's values for everyone: when Save hands a toggle on, it
	 * saves only its own key through the menu defaults, says Saved in the
	 * polite live region, and on a failure says why in an alert and sets the
	 * switch back.
	 * The template disables the create switches with the classic menu; the
	 * contacts menu switch works with both styles and stays enabled.
	 *
	 * @return {void}
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-defaults-on-thematiqs-admin-page-req-tqqt-003
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-contacts-menu-default-on-thematiqs-admin-page-req-tqcm-002
	 */
	function wireCreateSwitches() {
		// The Menu card's switches: the two create switches, and Show titles in
		// the top bar (apps-menu-show-titles REQ-TQMT-005) in its own box.
		Array.prototype.forEach.call(
			document.querySelectorAll(
				'.thematiq-create-switches, .thematiq-menu-switch',
			),
			wireMenuSwitches,
		)
	}

	/**
	 * Save each menu switch of one box through the menu defaults when its
	 * change reaches it (at once on the overview, on Save in the panel), with
	 * the box's own live region and alert.
	 *
	 * @param {HTMLElement} box The box holding the switches.
	 * @return {void}
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-defaults-on-thematiqs-admin-page-req-tqqt-003
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	function wireMenuSwitches(box) {
		var live = box.querySelector('.thematiq-create-switches__live')
		var alertEl = box.querySelector('.thematiq-create-switches__alert')
		if (live === null || alertEl === null) {
			return
		}
		Array.prototype.forEach.call(
			box.querySelectorAll('input[data-menu-key]'),
			function (input) {
				input.addEventListener('change', function () {
					var key = input.dataset.menuKey
					var on = input.checked === true
					var settings = {}
					settings[key] = on
					alertEl.hidden = true
					alertEl.textContent = ''
					live.textContent = ''
					var token =
						window.OC && typeof window.OC.requestToken === 'string'
							? window.OC.requestToken
							: ''
					var url =
						window.OC && typeof window.OC.generateUrl === 'function'
							? window.OC.generateUrl(
									'/apps/thematiq/app-menu/defaults',
								)
							: '/index.php/apps/thematiq/app-menu/defaults'
					fetch(url, {
						method: 'POST',
						headers: {
							requesttoken: token,
							'Content-Type': 'application/json',
						},
						body: JSON.stringify({ settings: settings }),
					})
						.then(function (response) {
							if (!response.ok) {
								throw new Error(String(response.status))
							}
							live.textContent = tr('Saved')
						})
						.catch(function (error) {
							input.checked = !on
							savedState[input.id] = !on
							alertEl.textContent = tr(
								'The setting could not be saved: {reason}',
								{
									reason:
										error && error.message ? error.message : '',
								},
							)
							alertEl.hidden = false
						})
				})
			},
		)
	}

	wireCreateSwitches()
	snapshot()
	document.addEventListener('change', hold, true)
	// js/admin.js says how the request carrying the layout options ended.
	document.addEventListener('thematiq:layout-saved', settle)
	document.addEventListener('thematiq:layout-save-failed', refused)
	// Once marked, the width's message follows the typing, so it clears as soon as the width is fine.
	document.addEventListener('input', function (event) {
		if (
			event.target instanceof HTMLElement
			&& event.target.id === WIDTH_ID
			&& event.target.getAttribute('aria-invalid') === 'true'
		) {
			checkWidth()
		}
	})
	document.addEventListener('thematiq:theme-applied', function () {
		sayWhatTheThemeSays()
		drawWebsite()
		drawPreviews()
		drawDarkVersion()
	})
	var form = document.querySelector('[data-thematiq-panel="layout"] form')
	if (form !== null) {
		form.addEventListener('submit', function (event) {
			event.preventDefault()
		})
	}

	if (window.ThematiqPanels !== undefined) {
		window.ThematiqPanels.register('layout', {
			title: tr('Layout'),
			intro: function () {
				return tr(
					'How the workspace looks on top of the colours. Every option you leave empty follows the active token set, now {name}. Your choice here always wins.',
					{ name: activeSet().name || '' },
				)
			},
			actions: actions,
			onOpen: function () {
				session = {}
				pending = []
				snapshot()
				sayWhatTheThemeSays()
				drawSession()
				drawWebsite()
				drawPreviews()
				drawDarkVersion()
			},
			onClose: function () {
				discard()
				saveButton = null
			},
		})
	}
})()
