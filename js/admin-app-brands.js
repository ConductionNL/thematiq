/**
 * Brand per app: map an app to a token set and, optionally, a large and a
 * small logo. One row per branded app with its set, contrast result, logo
 * uploads and a remove button; a form below adds or changes a brand.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/per-app-theming/spec.md
 */
;(function thematiqAppBrandsInit() {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqWhenVisible)
	} else {
		thematiqWhenVisible()
	}

	/**
	 * Load the block now when it is on screen, else once its panel opens: a closed
	 * panel asks the server for nothing (PERF-HANDOFF thematiq Theming settings).
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 * @return {Promise|undefined} The request when it started at once.
	 */
	function thematiqWhenVisible() {
		var block = document.getElementById('nldesign-app-brands-list')
		if (typeof window.ThematiqWhenShown !== 'function') {
			return thematiqAppBrandsMain()
		}
		return window.ThematiqWhenShown(block, thematiqAppBrandsMain)
	}

	/**
	 * Load the block and wire it.
	 *
	 * @return {Promise|undefined} The request.
	 */
	function thematiqAppBrandsMain() {
		var list = document.getElementById('nldesign-app-brands-list')
		var appSelect = document.getElementById('nldesign-app-brands-app')
		var setSelect = document.getElementById('nldesign-app-brands-set')
		var addBtn = document.getElementById('nldesign-app-brands-add')
		var feedback = document.getElementById('nldesign-app-brands-feedback')
		if (
			!list
			|| !appSelect
			|| !setSelect
			|| !addBtn
			|| typeof OC === 'undefined'
		) {
			return undefined
		}
		var base = OC.generateUrl('/apps/thematiq/settings/app-brands')
		var state = { brands: {}, apps: [], tokenSets: [] }

		function request(url, options) {
			options = options || {}
			options.headers = Object.assign(
				{ requesttoken: OC.requestToken },
				options.headers || {},
			)
			return fetch(url, options).then(function (res) {
				return res.json().then(function (body) {
					return { ok: res.ok, body: body }
				})
			})
		}

		function appName(appId) {
			var app = state.apps.find(function (a) {
				return a.id === appId
			})
			return app ? app.name : appId
		}

		function setInfo(setId) {
			return (
				state.tokenSets.find(function (s) {
					return s.id === setId
				}) || { id: setId, name: setId, wcagLevel: null }
			)
		}

		function fillSelect(select, items, label) {
			select.textContent = ''
			items.forEach(function (item) {
				var opt = document.createElement('option')
				opt.value = item.id
				opt.textContent = label(item)
				select.appendChild(opt)
			})
		}

		function logoInput(appId, size) {
			var id = 'nldesign-app-brands-' + appId + '-' + size
			// Nextcloud's own button instead of the browser's file control,
			// which draws in the browser's language and style.
			var wrap = document.createElement('span')
			wrap.className = 'nldesign-file-pick'
			var label = document.createElement('label')
			label.id = id + '-label'
			label.setAttribute('for', id)
			label.textContent =
				size === 'large'
					? t('thematiq', 'Large logo')
					: t('thematiq', 'Small logo')
			var input = document.createElement('input')
			input.type = 'file'
			input.id = id
			input.hidden = true
			input.accept = 'image/png,image/jpeg,image/webp,image/svg+xml'
			var pick = document.createElement('button')
			pick.type = 'button'
			pick.className = 'button'
			pick.id = id + '-btn'
			pick.setAttribute('aria-labelledby', label.id + ' ' + pick.id)
			pick.textContent = t('thematiq', 'Choose image')
			pick.addEventListener('click', function () {
				input.click()
			})
			var name = document.createElement('span')
			name.className = 'nldesign-file-pick__name'
			name.textContent = t('thematiq', 'No file chosen')
			input.addEventListener('change', function () {
				name.textContent =
					input.files && input.files[0]
						? input.files[0].name
						: t('thematiq', 'No file chosen')
				if (!input.files || input.files.length === 0) {
					return
				}
				var form = new FormData()
				form.append('file', input.files[0])
				request(base + '/' + encodeURIComponent(appId) + '/logo/' + size, {
					method: 'POST',
					body: form,
				}).then(function (result) {
					feedback.textContent = result.ok
						? t('thematiq', 'Logo saved.')
						: result.body.error
					load()
				})
			})
			wrap.appendChild(label)
			wrap.appendChild(input)
			wrap.appendChild(pick)
			wrap.appendChild(name)
			return wrap
		}

		// A stored logo as the board's file pill ('large.svg'); without one a
		// muted 'no small logo'. Nothing keeps the uploaded file's name, so the
		// pill names the size and the type.
		// @spec openspec/specs/per-app-theming/spec.md
		function logoPill(meta, size) {
			if (!meta) {
				var none = document.createElement('span')
				none.className = 'nldesign-app-brand-nologo'
				none.textContent =
					size === 'large'
						? t('thematiq', 'no large logo')
						: t('thematiq', 'no small logo')
				return none
			}
			var types = {
				'image/svg+xml': 'svg',
				'image/png': 'png',
				'image/jpeg': 'jpg',
				'image/webp': 'webp',
			}
			var pill = document.createElement('span')
			pill.className = 'nldesign-app-brand-logo'
			pill.textContent =
				(size === 'large' ? t('thematiq', 'large') : t('thematiq', 'small'))
				+ '.'
				+ (types[meta.mime] || 'img')
			return pill
		}

		// The row's actions behind one outlined '...' button, as TqBrandPerApp
		// draws it: the two logo uploads and Remove brand.
		// @spec openspec/specs/per-app-theming/spec.md
		function rowMenu(appId, items) {
			var wrap = document.createElement('span')
			wrap.className = 'nldesign-app-brand-menu'
			var toggle = document.createElement('button')
			toggle.type = 'button'
			toggle.className = 'nldesign-app-brand-menu__toggle'
			toggle.setAttribute(
				'aria-label',
				t('thematiq', 'Actions for {app}', { app: appName(appId) }),
			)
			toggle.setAttribute('aria-expanded', 'false')
			var svgNs = 'http://www.w3.org/2000/svg'
			var dots = document.createElementNS(svgNs, 'svg')
			dots.setAttribute('viewBox', '0 0 24 24')
			dots.setAttribute('width', '20')
			dots.setAttribute('height', '20')
			dots.setAttribute('aria-hidden', 'true')
			var path = document.createElementNS(svgNs, 'path')
			path.setAttribute('fill', 'currentColor')
			path.setAttribute(
				'd',
				'M16,12A2,2 0 0,1 18,10A2,2 0 0,1 20,12A2,2 0 0,1 18,14A2,2 0 0,1 16,12M10,12A2,2 0 0,1 12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12M4,12A2,2 0 0,1 6,10A2,2 0 0,1 8,12A2,2 0 0,1 6,14A2,2 0 0,1 4,12Z',
			)
			dots.appendChild(path)
			toggle.appendChild(dots)
			var panel = document.createElement('div')
			panel.className = 'nldesign-app-brand-menu__panel'
			panel.hidden = true
			items.forEach(function (item) {
				panel.appendChild(item)
			})
			var close = function () {
				panel.hidden = true
				toggle.setAttribute('aria-expanded', 'false')
			}
			toggle.addEventListener('click', function (event) {
				event.stopPropagation()
				var open = panel.hidden
				panel.hidden = !open
				toggle.setAttribute('aria-expanded', open ? 'true' : 'false')
				if (open && typeof toggle.getBoundingClientRect === 'function') {
					// The table scrolls sideways, which would clip a panel inside it:
					// the panel is placed on the viewport, under its button.
					// A fixed box is placed against the nearest ancestor with a filter
					// (Nextcloud's #content-vue blurs its backdrop), so measure where
					// 0,0 lands first and offset from there.
					var box = toggle.getBoundingClientRect()
					panel.style.position = 'fixed'
					panel.style.top = '0px'
					panel.style.left = '0px'
					panel.style.right = 'auto'
					var origin = panel.getBoundingClientRect()
					panel.style.top = Math.round(box.bottom + 4 - origin.top) + 'px'
					panel.style.left =
						Math.round(box.right - panel.offsetWidth - origin.left)
						+ 'px'
				}
				if (open) {
					var first = panel.querySelector('button')
					if (first) {
						first.focus()
					}
				}
			})
			panel.addEventListener('click', function (event) {
				event.stopPropagation()
			})
			panel.addEventListener('keydown', function (event) {
				if (event.key === 'Escape') {
					close()
					toggle.focus()
				}
			})
			document.addEventListener('click', close)
			window.addEventListener('resize', close)
			document.addEventListener(
				'scroll',
				function (event) {
					if (!panel.contains(event.target)) {
						close()
					}
				},
				true,
			)
			wrap.append(toggle, panel)
			return wrap
		}

		// The first brand as everyone sees it, in the aside (TqBrandPerApp's
		// Example card): the app's bar and buttons in the set's colour.
		// @spec openspec/specs/per-app-theming/spec.md
		function renderExample(ids) {
			var card = document.getElementById('nldesign-app-brand-example')
			if (!card) {
				return
			}
			card.hidden = ids.length === 0
			if (ids.length === 0) {
				return
			}
			var appId = ids[0]
			var set = setInfo(state.brands[appId].tokenSet)
			var colour =
				set.theming && typeof set.theming.primary_color === 'string'
					? set.theming.primary_color
					: ''
			var name = appName(appId)
			card.querySelector('#nldesign-app-brand-example-title').textContent = t(
				'thematiq',
				'Example: {app}',
				{ app: name },
			)
			card.querySelector('.nldesign-app-brand-example__app').textContent = name
			card.querySelector('.nldesign-app-brand-example__text').textContent = t(
				'thematiq',
				"This is how everyone sees the {app} pages. The app's name stays as Nextcloud shows it: the app menu and page titles come from Nextcloud.",
				{ app: name },
			)
			var user =
				typeof OC.getCurrentUser === 'function' ? OC.getCurrentUser() : null
			var display =
				user && (user.displayName || user.uid)
					? String(user.displayName || user.uid)
					: ''
			card.querySelector('.nldesign-app-brand-example__avatar').textContent =
				display
					.split(/\s+/)
					.filter(Boolean)
					.slice(0, 2)
					.map(function (part) {
						return part.charAt(0).toUpperCase()
					})
					.join('')
			card.style.setProperty(
				'--nldesign-app-brand-example-colour',
				colour || 'var(--color-primary-element)',
			)
		}

		function render() {
			list.textContent = ''
			var ids = Object.keys(state.brands)
			renderExample(ids)
			document.dispatchEvent(
				new CustomEvent('thematiq:app-brands', { detail: state }),
			)
			if (ids.length === 0) {
				var empty = document.createElement('tr')
				var none = document.createElement('td')
				none.colSpan = 5
				none.className = 'settings-hint'
				none.textContent = t('thematiq', 'No app has its own brand.')
				empty.appendChild(none)
				list.appendChild(empty)
			}
			ids.forEach(function (appId) {
				var brand = state.brands[appId]
				var set = setInfo(brand.tokenSet)
				var row = document.createElement('tr')
				row.className = 'nldesign-app-brand-row'
				row.setAttribute('data-app', appId)

				var appCell = document.createElement('td')
				var title = document.createElement('strong')
				title.textContent = appName(appId)
				var idLine = document.createElement('span')
				idLine.className = 'nldesign-app-brand-id'
				idLine.textContent = appId
				appCell.append(title, idLine)

				var setCell = document.createElement('td')
				var setName = document.createElement('span')
				setName.className = 'nldesign-app-brand-set'
				setName.textContent = set.name
				var swatch = document.createElement('span')
				swatch.className = 'nldesign-app-brand-swatch'
				swatch.setAttribute('aria-hidden', 'true')
				if (set.theming && typeof set.theming.primary_color === 'string') {
					swatch.style.background = set.theming.primary_color
				}
				setCell.append(swatch, setName)

				var logoCell = document.createElement('td')
				logoCell.className = 'nldesign-app-brand-logos'
				logoCell.append(
					logoPill(brand.logoLarge, 'large'),
					logoPill(brand.logoSmall, 'small'),
				)

				var contrastCell = document.createElement('td')
				var contrast = document.createElement('span')
				contrast.className =
					'nldesign-app-brand-contrast'
					+ (set.wcagLevel ? '' : ' nldesign-app-brand-contrast--below')
				contrast.textContent = set.wcagLevel
					? t('thematiq', 'WCAG {level}', { level: set.wcagLevel })
					: t('thematiq', 'Below WCAG AA')
				contrastCell.appendChild(contrast)
				if (brand.stale) {
					var stale = document.createElement('span')
					stale.className = 'nldesign-app-brand-stale'
					stale.textContent = t(
						'thematiq',
						'Not applied: the app is not installed, excluded, or its token set is gone.',
					)
					contrastCell.appendChild(stale)
				}

				var actionCell = document.createElement('td')
				var remove = document.createElement('button')
				remove.type = 'button'
				remove.className = 'nldesign-app-brand-remove'
				remove.textContent = t('thematiq', 'Remove brand')
				remove.setAttribute(
					'aria-label',
					t('thematiq', 'Remove the brand of {app}', {
						app: appName(appId),
					}),
				)
				remove.addEventListener('click', function () {
					request(base + '/' + encodeURIComponent(appId), {
						method: 'DELETE',
					}).then(load)
				})
				actionCell.className = 'nldesign-app-brand-actions'
				actionCell.appendChild(
					rowMenu(appId, [
						logoInput(appId, 'large'),
						logoInput(appId, 'small'),
						remove,
					]),
				)

				row.append(appCell, setCell, logoCell, contrastCell, actionCell)
				list.appendChild(row)
			})
		}

		function load() {
			return request(base)
				.then(function (result) {
					state = result.body
					fillSelect(appSelect, state.apps, function (a) {
						return a.name
					})
					fillSelect(setSelect, state.tokenSets, function (s) {
						return s.name
					})
					render()
				})
				.catch(function (err) {
					console.error('Error loading the brands per app:', err)
				})
		}

		// The optional logos of the Add brand form go up once the brand exists.
		// @spec openspec/specs/per-app-theming/spec.md
		function uploadNewLogos(appId) {
			var uploads = ['large', 'small'].map(function (size) {
				var input = document.getElementById(
					'nldesign-app-brands-new-' + size,
				)
				if (!input || !input.files || input.files.length === 0) {
					return Promise.resolve()
				}
				var form = new FormData()
				form.append('file', input.files[0])
				return request(
					base + '/' + encodeURIComponent(appId) + '/logo/' + size,
					{
						method: 'POST',
						body: form,
					},
				).then(function (result) {
					if (!result.ok) {
						feedback.textContent = result.body.error
					}
					input.value = ''
					var name = document.getElementById(
						'nldesign-app-brands-new-' + size + '-name',
					)
					if (name) {
						name.textContent = t('thematiq', 'No file chosen')
					}
				})
			})
			return Promise.all(uploads)
		}

		;['large', 'small'].forEach(function (size) {
			var input = document.getElementById('nldesign-app-brands-new-' + size)
			var pick = document.getElementById(
				'nldesign-app-brands-new-' + size + '-btn',
			)
			var name = document.getElementById(
				'nldesign-app-brands-new-' + size + '-name',
			)
			if (!input || !pick || !name) {
				return
			}
			pick.addEventListener('click', function () {
				input.click()
			})
			input.addEventListener('change', function () {
				name.textContent =
					input.files && input.files[0]
						? input.files[0].name
						: t('thematiq', 'No file chosen')
			})
		})

		addBtn.addEventListener('click', function () {
			feedback.textContent = ''
			request(base + '/' + encodeURIComponent(appSelect.value), {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ tokenSet: setSelect.value }),
			}).then(function (result) {
				if (!result.ok) {
					feedback.textContent = result.body.error
					return
				}
				feedback.textContent = t('thematiq', 'Brand saved.')
				uploadNewLogos(appSelect.value).then(load)
			})
		})

		return load()
	}
})()
