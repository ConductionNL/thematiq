/**
 * Documents block: the document house style profile. An administrator
 * uploads a document logo and a cover image, adds a footer line, and sees
 * the profile the apps that generate documents will read.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/document-house-style/spec.md
 */
;(function thematiqDocumentsInit() {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqWhenVisible)
	} else {
		thematiqWhenVisible()
	}

	/**
	 * Add a labelled line to the preview.
	 *
	 * @param {HTMLElement} list The definition list.
	 * @param {string} term The label.
	 * @param {string} value The value.
	 */
	function row(list, term, value, swatch) {
		var dt = document.createElement('dt')
		dt.textContent = term
		var dd = document.createElement('dd')
		if (swatch && /^#[0-9a-f]{3,8}$/i.test(value)) {
			// The colour next to its value, as TqEmailDocuments draws it.
			var chip = document.createElement('span')
			chip.className = 'nldesign-documents-swatch'
			chip.setAttribute('aria-hidden', 'true')
			chip.style.background = value
			dd.appendChild(chip)
		}
		dd.appendChild(document.createTextNode(value))
		list.appendChild(dt)
		list.appendChild(dd)
	}

	/**
	 * The first family of a font stack, without its quotes.
	 *
	 * @param {string} stack The CSS font-family value.
	 * @return {string} The family.
	 */
	function firstFamily(stack) {
		return String(stack || '')
			.split(',')[0]
			.trim()
			.replace(/^['"]|['"]$/g, '')
	}

	// Stack keywords that name no font of their own: the reader's system picks it.
	var SYSTEM_FONTS = [
		'-apple-system',
		'blinkmacsystemfont',
		'system-ui',
		'ui-sans-serif',
		'ui-serif',
		'ui-monospace',
		'ui-rounded',
		'sans-serif',
		'serif',
		'monospace',
		'cursive',
		'fantasy',
		'math',
		'emoji',
		'fangsong',
	]

	/**
	 * The font apps get, as a reader knows it: the first family of the stack,
	 * "System font" when the stack starts with a system keyword.
	 *
	 * @param {string|null} stack The CSS font-family value.
	 * @return {string} The name.
	 */
	function fontName(stack) {
		var family = firstFamily(stack)
		if (family === '') {
			return t('thematiq', 'not set')
		}
		return SYSTEM_FONTS.indexOf(family.toLowerCase()) !== -1
			? t('thematiq', 'System font')
			: family
	}

	/**
	 * Show the profile.
	 *
	 * @param {HTMLElement} preview The preview element.
	 * @param {object} profile The profile from the server.
	 */
	function renderPreview(preview, profile) {
		preview.textContent = ''
		if (!profile) {
			return
		}
		if (logoUrl(profile) !== '') {
			preview.appendChild(previewLogo(logoUrl(profile)))
		}
		preview.appendChild(profileList(profile))
		if (hasWarnings(profile)) {
			preview.appendChild(contrastWarning())
		}
	}

	/**
	 * The profile's logo URL, or ''.
	 *
	 * @param {object} profile The profile from the server.
	 * @return {string} The URL.
	 */
	function logoUrl(profile) {
		return (profile.logo && profile.logo.url) || ''
	}

	/**
	 * Whether the profile carries a contrast warning.
	 *
	 * @param {object} profile The profile from the server.
	 * @return {boolean} Whether it has warnings.
	 */
	function hasWarnings(profile) {
		return !!(profile.warnings && profile.warnings.length > 0)
	}

	/**
	 * The document logo in the preview.
	 *
	 * @param {string} url The logo's URL.
	 * @return {HTMLElement} The image.
	 */
	function previewLogo(url) {
		var img = document.createElement('img')
		img.src = url
		img.alt = t('thematiq', 'Document logo')
		img.height = 48
		return img
	}

	/**
	 * The profile's house style, colours, fonts and footer as a list.
	 *
	 * @param {object} profile The profile from the server.
	 * @return {HTMLElement} The list.
	 */
	function profileList(profile) {
		var list = document.createElement('dl')
		list.className = 'nldesign-documents-profile'
		row(list, t('thematiq', 'House style'), profile.tokenSet.name)
		row(
			list,
			t('thematiq', 'Primary colour'),
			profile.colours.primary || '',
			true,
		)
		row(list, t('thematiq', 'Text colour'), profile.colours.text || '', true)
		appendFontsAndFooter(list, profile)
		return list
	}

	/**
	 * The font and footer rows of the profile list.
	 *
	 * @param {HTMLElement} list The list.
	 * @param {object} profile The profile from the server.
	 * @return {void}
	 */
	function appendFontsAndFooter(list, profile) {
		row(
			list,
			t('thematiq', 'Font headings'),
			fontName(profile.fonts.heading.family),
		)
		row(list, t('thematiq', 'Font text'), fontName(profile.fonts.body.family))
		row(
			list,
			t('thematiq', 'Footer'),
			profile.footer.lines.join(' · ') || t('thematiq', 'not set'),
		)
	}

	/**
	 * The warning that the text colour does not reach 4.5:1.
	 *
	 * @return {HTMLElement} The warning.
	 */
	function contrastWarning() {
		var warning = document.createElement('p')
		warning.className = 'nldesign-documents-warning'
		warning.textContent = t(
			'thematiq',
			'The text color does not reach 4.5:1 contrast on the document background. Documents may be hard to read.',
		)
		return warning
	}

	/**
	 * Load the block now when it is on screen, else once its panel opens: a closed
	 * panel asks the server for nothing (PERF-HANDOFF thematiq Theming settings).
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 * @return {Promise|undefined} The request when it started at once.
	 */
	function thematiqWhenVisible() {
		var block = document.getElementById('nldesign-documents-preview')
		if (typeof window.ThematiqWhenShown !== 'function') {
			return thematiqDocumentsMain()
		}
		return window.ThematiqWhenShown(block, thematiqDocumentsMain)
	}

	/**
	 * Load the settings and wire the form.
	 *
	 * @return {Promise|undefined} The request.
	 */
	/**
	 * The extension that names an uploaded image of this type.
	 *
	 * @type {Object<string, string>}
	 */
	var ASSET_TYPES = {
		'image/svg+xml': 'svg',
		'image/png': 'png',
		'image/jpeg': 'jpg',
		'image/webp': 'webp',
	}

	function thematiqDocumentsMain() {
		var preview = document.getElementById('nldesign-documents-preview')
		var feedback = document.getElementById('nldesign-documents-feedback')
		var footerLine = document.getElementById('nldesign-documents-footer-line')
		var footerSave = document.getElementById('nldesign-documents-footer-save')
		if (!preview || !feedback || !footerLine || typeof OC === 'undefined') {
			return undefined
		}
		var base = OC.generateUrl('/apps/thematiq/settings/document-style')

		function show(settings) {
			footerLine.value = settings.footerLine || ''
			renderPreview(preview, settings.profile)
			showAssets(settings.assets)
		}

		// What is uploaded: Remove only for an uploaded image; the name says what
		// is there, and a plain cover says so (TqEmailDocuments). Nothing keeps
		// the uploaded file's name, so it names the kind and the type.
		// @spec openspec/specs/document-house-style/spec.md
		function showAssets(assets) {
			;['logo', 'cover'].forEach(function (kind) {
				showAsset(
					kind,
					assets && !Array.isArray(assets) ? assets[kind] : null,
				)
			})
		}

		function showAsset(kind, meta) {
			var remove = document.getElementById(
				'nldesign-documents-' + kind + '-remove',
			)
			var name = document.getElementById(
				'nldesign-documents-' + kind + '-name',
			)
			if (remove) {
				remove.hidden = !meta
			}
			if (name) {
				name.textContent = assetName(kind, meta)
			}
		}

		function assetName(kind, meta) {
			if (meta) {
				return kind + '.' + (ASSET_TYPES[meta.mime] || 'img')
			}
			return kind === 'cover'
				? t('thematiq', 'No image, the cover is plain')
				: t('thematiq', 'No file chosen')
		}

		function send(url, options, done) {
			feedback.textContent = ''
			options.headers = Object.assign(
				{ requesttoken: OC.requestToken },
				options.headers || {},
			)
			return fetch(url, options)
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
								'The document settings could not be saved.',
							)
						return
					}
					show(result.body)
					feedback.textContent = done
				})
				.catch(function () {
					feedback.textContent = t(
						'thematiq',
						'The document settings could not be saved.',
					)
				})
		}

		;['logo', 'cover'].forEach(wireAsset)

		// The pick button opens the file input; a chosen file is sent at once,
		// and Remove deletes the uploaded one.
		function firstFile(input) {
			return input.files && input.files.length > 0 ? input.files[0] : null
		}

		function showChosen(kind, file) {
			var name = document.getElementById(
				'nldesign-documents-' + kind + '-name',
			)
			if (name) {
				name.textContent = file ? file.name : t('thematiq', 'No file chosen')
			}
		}

		function wireAsset(kind) {
			var input = document.getElementById('nldesign-documents-' + kind)
			var pick = document.getElementById('nldesign-documents-' + kind + '-btn')
			if (input && pick) {
				pick.addEventListener('click', function () {
					input.click()
				})
			}
			if (input) {
				input.addEventListener('change', function () {
					upload(kind, input)
				})
			}
			wireRemove(kind)
		}

		function wireRemove(kind) {
			var remove = document.getElementById(
				'nldesign-documents-' + kind + '-remove',
			)
			if (!remove) {
				return
			}
			remove.addEventListener('click', function () {
				send(
					base + '/' + kind,
					{ method: 'DELETE' },
					t('thematiq', 'Image removed.'),
				)
			})
		}

		function upload(kind, input) {
			var file = firstFile(input)
			showChosen(kind, file)
			if (file === null) {
				return
			}
			var form = new FormData()
			form.append('file', file)
			send(
				base + '/' + kind,
				{ method: 'POST', body: form },
				t('thematiq', 'Image saved.'),
			)
		}

		if (footerSave) {
			footerSave.addEventListener('click', function () {
				send(
					base,
					{
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ footerLine: footerLine.value }),
					},
					t('thematiq', 'Footer line saved.'),
				)
			})
		}

		return fetch(base, { headers: { requesttoken: OC.requestToken } })
			.then(function (res) {
				return res.json()
			})
			.then(show)
			.catch(function (err) {
				console.error('Error loading the document settings:', err)
			})
	}

	window.ThematiqDocuments = { renderPreview: renderPreview }
})()
