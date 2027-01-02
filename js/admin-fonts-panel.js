/**
 * Fonts (the TqFonts board), the panel of the Theming page at #fonts.
 * js/admin.js uploads, lists and assigns the fonts;
 * this script fills Now in use from those lists, draws the library specimens in their own font,
 * and gives the header its line (how many fonts were uploaded) and its Upload font button,
 * which takes the admin to the form.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */
;(function thematiqFontsPanel() {
	var list = document.getElementById('nldesign-font-list')
	var library = document.getElementById('nldesign-font-library')

	/**
	 * A translated string of the app, with `{name}` placeholders filled.
	 *
	 * @param {string} text The English text.
	 * @param {object} [vars] The placeholders.
	 * @return {string} The text in the reader's language.
	 */
	function tr(text, vars) {
		if (typeof window.t === 'function') {
			return window.t('thematiq', text, vars)
		}
		return text.replace(/{(\w+)}/g, function (match, key) {
			return vars && key in vars ? String(vars[key]) : match
		})
	}

	/**
	 * The header line: how many fonts were uploaded.
	 *
	 * @return {string} The line.
	 */
	function line() {
		var count =
			list !== null ? list.querySelectorAll('.thematiq-font-row').length : 0
		return count === 1
			? tr('1 uploaded font')
			: tr('{count} uploaded fonts', { count: count })
	}

	/**
	 * Fill Now in use: the font of the headings and of the body text, from
	 * the rows of the library and the uploads.
	 *
	 * @return {void}
	 */
	function drawNow() {
		var now = document.querySelector('.thematiq-fonts-panel__now')
		if (now === null) {
			return
		}
		var rows = []
		;[
			['heading', tr('Headings')],
			['body', tr('Body text')],
		].forEach(function (role) {
			var row = document.querySelector(
				'.thematiq-font-row--' + role[0] + ' .thematiq-font-row__title',
			)
			if (row !== null) {
				rows.push(nowEntry(role[1], row.textContent))
			}
		})
		now.replaceChildren.apply(now, rows)
	}

	/**
	 * One line of Now in use: the role and the font's name.
	 *
	 * @param {string} role The role, as the panel says it.
	 * @param {string} font The font's name.
	 * @return {HTMLElement} The line.
	 */
	function nowEntry(role, font) {
		var entry = document.createElement('div')
		var label = document.createElement('span')
		label.textContent = role
		var name = document.createElement('strong')
		name.textContent = font
		entry.appendChild(label)
		entry.appendChild(name)
		return entry
	}

	/*
	 * The library specimens (#2591). The bundled faces are declared in the
	 * nldesign design system's font stylesheet, which a set without that system
	 * does not load. The panel registers the faces of the listed families itself,
	 * under a name of its own, so only the specimens use them and the fonts of
	 * the rest of the page stay as they are.
	 */
	var FONT_STYLESHEET = 'css/systems/nldesign/fonts.css'
	var SPECIMEN_PREFIX = 'Thematiq specimen '
	var faceRules = null
	var registered = {}

	/**
	 * The `@font-face` rules of a stylesheet, as FontFace arguments, with their
	 * `url()`s made absolute against the stylesheet.
	 *
	 * @param {string} css The stylesheet.
	 * @param {string} base The stylesheet's absolute URL.
	 * @return {Array<object>} The rules: family, source and descriptors.
	 */
	function parseFaces(css, base) {
		var blocks = css.match(/@font-face\s*\{[^}]*\}/g) || []
		return blocks
			.map(function (block) {
				return faceOf(block, base)
			})
			.filter(function (face) {
				return face !== null
			})
	}

	/**
	 * One `@font-face` block as a FontFace argument, or null without a family or a source.
	 *
	 * @param {string} block The block.
	 * @param {string} base The stylesheet's absolute URL.
	 * @return {object|null} The family, source and descriptors.
	 */
	function faceOf(block, base) {
		var family = /font-family:\s*['"]([^'"]+)['"]/.exec(block)
		var src = /src:\s*([^;]+);/.exec(block)
		if (family === null || src === null) {
			return null
		}
		return {
			family: family[1],
			source: absoluteSources(src[1].trim(), base),
			descriptors: descriptorsOf(block),
		}
	}

	/**
	 * The FontFace descriptors a block declares.
	 *
	 * @param {string} block The block.
	 * @return {object} The descriptors, by FontFace name.
	 */
	function descriptorsOf(block) {
		var descriptors = {}
		;[
			['font-weight', 'weight'],
			['font-style', 'style'],
			['font-display', 'display'],
			['unicode-range', 'unicodeRange'],
		].forEach(function (pair) {
			var value = new RegExp(pair[0] + ':\\s*([^;]+);').exec(block)
			if (value !== null) {
				descriptors[pair[1]] = value[1].trim()
			}
		})
		return descriptors
	}

	/**
	 * A `src` list with every `url()` made absolute against the stylesheet.
	 *
	 * @param {string} src The `src` value.
	 * @param {string} base The stylesheet's absolute URL.
	 * @return {string} The list.
	 */
	function absoluteSources(src, base) {
		return src.replace(/url\(['"]?([^'")]+)['"]?\)/g, function (all, path) {
			return 'url(' + JSON.stringify(new URL(path, base).href) + ')'
		})
	}

	/**
	 * The bundled `@font-face` rules, fetched once.
	 *
	 * @return {Promise<Array<object>>} The rules; none where the browser cannot register faces.
	 */
	function loadFaceRules() {
		if (faceRules !== null) {
			return faceRules
		}
		if (!canRegisterFaces()) {
			faceRules = Promise.resolve([])
			return faceRules
		}
		var url = new URL(
			window.OC.linkTo('thematiq', FONT_STYLESHEET),
			window.location.href,
		).href
		faceRules = fetchFaceRules(url)
		return faceRules
	}

	/**
	 * Fetch and parse the stylesheet's rules; none when it does not answer.
	 *
	 * @param {string} url The stylesheet's absolute URL.
	 * @return {Promise<Array<object>>} The rules.
	 */
	function fetchFaceRules(url) {
		return fetch(url)
			.then(function (response) {
				return response.ok ? response.text() : ''
			})
			.then(function (css) {
				return parseFaces(css, url)
			})
			.catch(function () {
				return []
			})
	}

	/**
	 * Whether the browser can register faces and the page can link to the stylesheet.
	 *
	 * @return {boolean} Whether the specimens can get their faces.
	 */
	function canRegisterFaces() {
		return (
			typeof window.FontFace === 'function'
			&& document.fonts !== undefined
			&& window.OC !== undefined
			&& typeof window.OC.linkTo === 'function'
		)
	}

	/**
	 * Draw each library specimen in its own font: register the faces of the
	 * listed families that are not registered yet, and point the specimens at them.
	 *
	 * @return {Promise<void>} Settles when the specimens are pointed at their faces.
	 */
	function drawSpecimens() {
		if (library === null) {
			return Promise.resolve()
		}
		return loadFaceRules().then(function (faces) {
			library.querySelectorAll('.thematiq-font-row').forEach(function (row) {
				drawSpecimen(row, faces)
			})
		})
	}

	/**
	 * Point one library row's sample at its family's specimen face, once that
	 * face is registered.
	 *
	 * @param {Element} row The library row.
	 * @param {Array<object>} faces The bundled rules.
	 * @return {void}
	 */
	function drawSpecimen(row, faces) {
		var title = row.querySelector('.thematiq-font-row__title')
		var sample = row.querySelector('.thematiq-font-row__sample')
		if (title === null || sample === null) {
			return
		}
		var family = title.textContent
		if (registered[family] === undefined) {
			registered[family] = registerFamily(family, faces)
		}
		if (registered[family] === true) {
			sample.style.fontFamily = specimenStack(family)
		}
	}

	/**
	 * The font stack of a specimen: its own face, the family, then the page's font.
	 *
	 * @param {string} family The family.
	 * @return {string} The `font-family` value.
	 */
	function specimenStack(family) {
		return (
			JSON.stringify(SPECIMEN_PREFIX + family)
			+ ', '
			+ JSON.stringify(family)
			+ ', var(--font-face)'
		)
	}

	/**
	 * Register the specimen faces of one family under the panel's own name.
	 *
	 * @param {string} family The family.
	 * @param {Array<object>} faces The bundled rules.
	 * @return {boolean} Whether any face of the family was registered.
	 */
	function registerFamily(family, faces) {
		var found = false
		faces.forEach(function (face) {
			if (face.family !== family) {
				return
			}
			document.fonts.add(
				new window.FontFace(
					SPECIMEN_PREFIX + family,
					face.source,
					face.descriptors,
				),
			)
			found = true
		})
		return found
	}

	/**
	 * What the panel draws when it opens: Now in use and the specimens.
	 *
	 * @return {void}
	 */
	function open() {
		drawNow()
		drawSpecimens()
	}

	/**
	 * Redraw what follows the lists: Now in use, the specimens once the panel
	 * has drawn them, and the header line while open.
	 *
	 * @return {void}
	 */
	function follow() {
		drawNow()
		if (faceRules !== null) {
			drawSpecimens()
		}
		if (
			window.ThematiqPanels !== undefined
			&& window.ThematiqPanels.current() === 'fonts'
		) {
			var intro = document.querySelector('#thematiq-lead-line')
			if (intro !== null) {
				intro.textContent = line()
			}
		}
	}

	/**
	 * The header's Upload font button.
	 *
	 * @return {Array<HTMLElement>} The button.
	 */
	function actions() {
		var button = document.createElement('button')
		button.type = 'button'
		button.className = 'thematiq-page-header__action'
		button.textContent = tr('Upload font')
		button.dataset.thematiqIcon = 'upload'
		button.addEventListener('click', function () {
			var name = document.getElementById('nldesign-font-name')
			if (name !== null) {
				name.scrollIntoView({ block: 'center' })
				name.focus()
			}
		})
		return [button]
	}

	if (typeof MutationObserver === 'function') {
		;[list, library].forEach(function (target) {
			if (target !== null) {
				new MutationObserver(follow).observe(target, { childList: true })
			}
		})
	}

	if (window.ThematiqPanels !== undefined) {
		window.ThematiqPanels.register('fonts', {
			title: tr('Typefaces'),
			intro: line,
			actions: actions,
			onOpen: open,
		})
	}
})()
