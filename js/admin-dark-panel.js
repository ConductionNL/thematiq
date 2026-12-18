/**
 * Dark variant (the TqDark board), the panel of the Theming page at #dark.
 * It reads the active set's light token file and its generated dark file,
 * draws the set in light and in dark, lists the main colours light beside
 * dark with their contrast on the dark background, and sums that up in the
 * contrast check. The dark variant's switch is lent from the overview.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */
;(function thematiqDarkPanel() {
	// The stock set's id, as CssInjectionService::STOCK_TOKEN_SET spells it.
	var STOCK_TOKEN_SET = 'nextcloud'
	/** The colours the table lists: label, token, and what the colour is measured as. */
	var ROWS = [
		['Background', '--nldesign-color-background', 'surface'],
		['Top bar', '--nldesign-color-header-background', 'surface'],
		['Line', '--nldesign-color-border', 'surface'],
		['Line dark', '--nldesign-color-border-dark', 'border'],
		['Text', '--nldesign-color-text', 'text'],
		['Grey text', '--nldesign-color-text-muted', 'text'],
		['Primary', '--nldesign-color-primary', 'text'],
		['Primary on hover', '--nldesign-color-primary-hover', 'text'],
		['Link', '--nldesign-color-link', 'text'],
		['Text on button', '--nldesign-color-button-primary-text', 'button'],
		['Accent', '--nldesign-color-accent', 'text'],
		['Accent text', '--nldesign-color-accent-text', 'text'],
		['Accent soft', '--nldesign-color-accent-light', 'surface'],
		['Warning', '--nldesign-color-warning', 'text'],
		['Success', '--nldesign-color-success', 'text'],
	]
	/**
	 * Nextcloud's light value for a colour a light set file may leave out. Fixed
	 * values, not the page's: in the dark theme the page's are dark (#2590).
	 */
	var NEXTCLOUD_LIGHT = {
		'--nldesign-color-background': '#ffffff',
		'--nldesign-color-text': '#222222',
		'--nldesign-color-border': '#ededed',
	}
	// Nextcloud's dark page, which DarkPaletteService measures on when a set names no background.
	var DARK_GROUND = '#171717'
	/** What a preview draws where the set names no colour, per theme. */
	var PREVIEW_FALLBACK = {
		light: {
			ground: '#f5f6f8',
			card: '#ffffff',
			ink: '#222222',
			line: '#ededed',
		},
		dark: {
			ground: DARK_GROUND,
			// Nextcloud's dark --color-background-dark and --color-border.
			card: '#292929',
			ink: '#ebebeb',
			line: '#292929',
		},
	}
	var state = { light: {}, dark: {}, version: '', rows: [] }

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
	 * An element with a class and, optionally, text.
	 *
	 * @param {string} tag The tag.
	 * @param {string} className The class.
	 * @param {string} [text] The text.
	 * @return {HTMLElement} The element.
	 */
	function el(tag, className, text) {
		var node = document.createElement(tag)
		if (className) {
			node.className = className
		}
		if (text !== undefined) {
			node.textContent = text
		}
		return node
	}

	/**
	 * The custom properties a token file declares, the first value of each.
	 *
	 * @param {string} css The stylesheet.
	 * @return {Object<string,string>} Token => value.
	 */
	function declarations(css) {
		var found = {}
		var pattern = /(--[a-z0-9-]+)\s*:\s*([^;}]+)/gi
		var match
		while ((match = pattern.exec(css)) !== null) {
			if (found[match[1]] === undefined) {
				found[match[1]] = match[2].trim()
			}
		}
		return found
	}

	/**
	 * A token's value with its var() references followed inside the same file,
	 * a var()'s own fallback used where the file names no value.
	 *
	 * @param {Object<string,string>} tokens Token => value.
	 * @param {string} name The token.
	 * @return {string|null} The value, or null when the file gives none.
	 */
	function tokenValue(tokens, name) {
		var follow = function (raw, depth) {
			var text = String(raw).trim()
			var ref = /^var\(\s*(--[\w-]+)\s*(?:,\s*([\s\S]+))?\)$/.exec(text)
			// A var() inside another value (color-mix(), `var(--a,)`) would
			// resolve against the page; give null so a fixed fallback applies.
			if (ref === null) {
				return text !== '' && !/var\(/i.test(text) ? text : null
			}
			if (depth >= 5) {
				return null
			}
			if (tokens[ref[1]] !== undefined) {
				return follow(tokens[ref[1]], depth + 1)
			}
			return ref[2] !== undefined ? follow(ref[2], depth + 1) : null
		}
		return tokens[name] !== undefined ? follow(tokens[name], 0) : null
	}

	/**
	 * Which dark variant the active set has: Nextcloud's own dark theme for the
	 * stock set, a generated dark file, or none.
	 *
	 * @return {string} 'stock', 'generated' or 'none'.
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	function variant() {
		if (activeSet().id === STOCK_TOKEN_SET) {
			return 'stock'
		}
		return Object.keys(state.dark).length > 0 ? 'generated' : 'none'
	}

	/**
	 * A colour as six hex digits in lower case, or null.
	 *
	 * @param {string} value A CSS colour.
	 * @return {string|null} The colour.
	 */
	function hex(value) {
		var text = String(value || '')
			.trim()
			.toLowerCase()
		var short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(text)
		if (short !== null) {
			return (
				'#' + short[1] + short[1] + short[2] + short[2] + short[3] + short[3]
			)
		}
		return /^#[0-9a-f]{6}$/.test(text) ? text : null
	}

	/**
	 * The WCAG contrast ratio of two colours.
	 *
	 * @param {string} a A colour as #rrggbb.
	 * @param {string} b A colour as #rrggbb.
	 * @return {number} The ratio.
	 */
	function ratio(a, b) {
		var lum = function (colour) {
			var c = [1, 3, 5].map(function (i) {
				var v = parseInt(colour.substr(i, 2), 16) / 255
				return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
			})
			return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
		}
		var x = lum(a)
		var y = lum(b)
		return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
	}

	/**
	 * A ratio the way the boards write it: one decimal, two just under 4.5.
	 *
	 * @param {number} value The ratio.
	 * @return {string} The ratio.
	 */
	function formatRatio(value) {
		var digits = value >= 4.4 && value < 4.5 ? 2 : 1
		return tr('{ratio} : 1', { ratio: value.toFixed(digits) })
	}

	/**
	 * The active token set: its id and name.
	 *
	 * @return {{id: string, name: string}} The set.
	 */
	function activeSet() {
		var select = document.getElementById('nldesign-token-set-select')
		if (select === null) {
			return { id: '', name: '' }
		}
		var option = select.options[select.selectedIndex]
		return {
			id: select.value,
			name: option !== undefined ? option.textContent.trim() : select.value,
		}
	}

	/**
	 * The dark background the rows are measured on.
	 *
	 * @return {string} The colour as #rrggbb.
	 */
	function darkGround() {
		return darkValue('--nldesign-color-background') || DARK_GROUND
	}

	/**
	 * A colour the dark file declares, its var() references followed through
	 * the dark tokens over the light ones, as the cascade does.
	 *
	 * @param {string} name The token.
	 * @return {string|null} The colour as #rrggbb, or null.
	 */
	function darkValue(name) {
		if (state.dark[name] === undefined) {
			return null
		}
		return hex(tokenValue(Object.assign({}, state.light, state.dark), name))
	}

	/**
	 * Measure each row: its light and dark value and its verdict.
	 *
	 * @return {void}
	 */
	function measure() {
		var ground = darkGround()
		var button = darkValue('--nldesign-color-button-primary-background')
		state.rows = ROWS.map(function (row) {
			var light = hex(
				tokenValue(state.light, row[1]) || NEXTCLOUD_LIGHT[row[1]] || '',
			)
			var dark = darkValue(row[1])
			var entry = {
				label: tr(row[0]),
				name: row[1],
				kind: row[2],
				light: light,
				dark: dark,
				pass: true,
				verdict: tr('Surface'),
				ratio: null,
			}
			if (dark === null || row[2] === 'surface') {
				entry.verdict = dark === null ? tr('Not measured') : tr('Surface')
				return entry
			}
			var against = row[2] === 'button' && button !== null ? button : ground
			entry.ratio = ratio(dark, against)
			entry.pass = entry.ratio >= (row[2] === 'border' ? 3 : 4.5)
			entry.verdict =
				row[2] === 'button'
					? tr('{ratio} on button', { ratio: formatRatio(entry.ratio) })
					: formatRatio(entry.ratio)
			entry.unchanged = light !== null && light === dark
			return entry
		})
	}

	/**
	 * A swatch and a value.
	 *
	 * @param {string|null} value The colour.
	 * @return {HTMLElement} The cell.
	 */
	function colourCell(value) {
		var cell = el('span', 'thematiq-dark-panel__colour')
		cell.setAttribute('role', 'cell')
		var chip = el('span', 'thematiq-dark-panel__chip')
		if (value !== null) {
			chip.style.background = value
		}
		cell.appendChild(chip)
		cell.appendChild(
			document.createTextNode(
				value !== null ? value.toUpperCase() : tr('No value'),
			),
		)
		return cell
	}

	/**
	 * Draw the table of tokens, light beside dark.
	 *
	 * @param {HTMLElement} panel The panel.
	 * @return {void}
	 */
	function drawRows(panel) {
		var only = panel.querySelector('.thematiq-dark-panel__only-warnings')
		var rows = panel.querySelector('.thematiq-dark-panel__rows')
		var head = el(
			'div',
			'thematiq-dark-panel__row thematiq-dark-panel__row--head',
		)
		head.setAttribute('role', 'row')
		;[tr('Token'), tr('Light'), tr('Dark'), tr('Contrast')].forEach(
			function (text) {
				var cell = el('span', '', text)
				cell.setAttribute('role', 'columnheader')
				head.appendChild(cell)
			},
		)
		var lines = [head]
		state.rows.forEach(function (entry) {
			if (only !== null && only.checked === true && entry.pass === true) {
				return
			}
			var row = el('div', 'thematiq-dark-panel__row')
			row.setAttribute('role', 'row')
			var name = el('span', 'thematiq-dark-panel__name')
			name.setAttribute('role', 'cell')
			name.appendChild(el('span', 'thematiq-dark-panel__label', entry.label))
			name.appendChild(el('code', 'thematiq-dark-panel__token', entry.name))
			if (entry.unchanged === true) {
				name.appendChild(
					el(
						'span',
						'thematiq-dark-panel__note',
						tr('Not converted by the generator'),
					),
				)
			}
			row.appendChild(name)
			row.appendChild(colourCell(entry.light))
			row.appendChild(colourCell(entry.dark))
			var verdict = el('span', 'thematiq-dark-panel__verdict')
			verdict.setAttribute('role', 'cell')
			verdict.appendChild(
				el(
					'span',
					'thematiq-dark-panel__pill thematiq-dark-panel__pill--'
						+ (entry.ratio === null
							? 'surface'
							: entry.pass
								? 'pass'
								: 'warn'),
					entry.verdict,
				),
			)
			row.appendChild(verdict)
			lines.push(row)
		})
		rows.replaceChildren.apply(rows, lines)
	}

	/**
	 * The measured rows that are text or border colours.
	 *
	 * @return {Array<object>} The rows.
	 */
	function measured() {
		return state.rows.filter(function (entry) {
			return entry.ratio !== null
		})
	}

	/**
	 * Draw the contrast check: the score, the bar and what falls short.
	 *
	 * @param {HTMLElement} panel The panel.
	 * @return {void}
	 */
	function drawCheck(panel) {
		var rows = measured()
		var passing = rows.filter(function (entry) {
			return entry.pass
		})
		panel.querySelector('.thematiq-dark-panel__score').textContent = tr(
			'{passing} of {total}',
			{ passing: passing.length, total: rows.length },
		)
		panel.querySelector('.thematiq-dark-panel__bar span').style.width =
			(rows.length > 0 ? Math.round((passing.length / rows.length) * 100) : 0)
			+ '%'
		var list = panel.querySelector('.thematiq-dark-panel__problems')
		list.replaceChildren.apply(
			list,
			rows
				.filter(function (entry) {
					return entry.pass === false
				})
				.map(function (entry) {
					var item = el('li', '')
					item.appendChild(warningIcon())
					var text = el('span', '')
					text.appendChild(el('strong', '', entry.label))
					item.appendChild(text)
					text.appendChild(
						document.createTextNode(
							' '
								+ (entry.unchanged === true
									? tr(
											'is not converted and stays {value}: {ratio}.',
											{
												value: entry.dark.toUpperCase(),
												ratio: formatRatio(entry.ratio),
											},
										)
									: tr('comes out at {ratio}.', {
											ratio: formatRatio(entry.ratio),
										})),
						),
					)
					return item
				}),
		)
	}

	/**
	 * The current user's initials, for the avatar in the previews' top bar.
	 *
	 * @return {string} At most two capitals; empty without a user.
	 */
	function initials() {
		var user =
			typeof window.OC !== 'undefined'
			&& typeof window.OC.getCurrentUser === 'function'
				? window.OC.getCurrentUser()
				: null
		var name = user !== null && user && user.displayName ? user.displayName : ''
		return name
			.split(/\s+/)
			.map(function (part) {
				return part.charAt(0)
			})
			.join('')
			.slice(0, 2)
			.toUpperCase()
	}

	/**
	 * The warning triangle the board draws before each contrast problem.
	 *
	 * @return {SVGElement} The icon, hidden from assistive technology.
	 */
	function warningIcon() {
		var ns = 'http://www.w3.org/2000/svg'
		var svg = document.createElementNS(ns, 'svg')
		svg.setAttribute('viewBox', '0 0 24 24')
		svg.setAttribute('width', '16')
		svg.setAttribute('height', '16')
		svg.setAttribute('aria-hidden', 'true')
		svg.setAttribute('class', 'thematiq-dark-panel__problem-icon')
		var path = document.createElementNS(ns, 'path')
		path.setAttribute(
			'd',
			'M12 2 1 21h22L12 2Zm0 4.2L19.5 19h-15L12 6.2ZM11 10v4h2v-4h-2Zm0 6v2h2v-2h-2Z',
		)
		path.setAttribute('fill', 'currentColor')
		svg.appendChild(path)
		return svg
	}

	/**
	 * The logo a preview's top bar shows, as a CSS image: the set's own logo
	 * from the token file it draws (in dark, the dark logo the generated file
	 * names), else the logo the page itself carries. TqDark draws the light
	 * logo in Light and the dark logo in Dark; without a dark logo the light
	 * one stays, because the dark file then names none and the page's is used.
	 * Both files spell the logo relative to `css/tokens/`: a relative url() in
	 * a custom property resolves where the var() is used, so the generated dark
	 * file writes the light file's form, not one relative to its own folder.
	 *
	 * @param {Object<string,string>} tokens The token file's declarations.
	 * @param {string} folder The folder the url is spelled from, `css/tokens/`.
	 * @return {string} A `url("...")` value, or '' when there is no logo.
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	function logoImage(tokens, folder) {
		var named = /url\(\s*['"]?([^'")]+)['"]?\s*\)/.exec(
			tokens['--nldesign-logo-url'] || '',
		)
		if (named !== null && /^(data:|https?:|\/)/.test(named[1])) {
			return 'url("' + named[1] + '")'
		}
		if (named !== null && window.OC !== undefined) {
			var base = new URL(
				window.OC.linkTo('thematiq', folder + 'x.css'),
				window.location.href,
			)
			return 'url("' + new URL(named[1], base).href + '")'
		}
		var page = getComputedStyle(document.documentElement)
			.getPropertyValue('--nldesign-logo-url')
			.trim()
		return page !== '' && page !== 'none' ? page : ''
	}

	/**
	 * The top bar's logo as an image at its own width, 22 px high: in Light the
	 * set's emblem, in Dark the dark logo, as TqDark draws them. Without an
	 * emblem Light shows the set's logo.
	 *
	 * @param {Object<string,string>} tokens The token file's declarations.
	 * @param {boolean} dark Whether this is the dark preview.
	 * @return {HTMLElement} The logo.
	 */
	function barLogo(tokens, dark) {
		var src = ''
		if (dark !== true) {
			try {
				var caps =
					window.OCP.InitialState.loadState('core', 'capabilities', {})
					|| {}
				var logos = (caps.nldesign && caps.nldesign.logos) || {}
				src = typeof logos.emblem === 'string' ? logos.emblem : ''
			} catch (e) {
				src = ''
			}
		}
		if (src === '') {
			var named = /url\(\s*['"]?([^'")]+)['"]?\s*\)/.exec(
				logoImage(tokens, 'css/tokens/'),
			)
			src = named !== null ? named[1] : ''
		}
		if (src === '') {
			return el('span', 'thematiq-preview__logo')
		}
		var img = el('img', 'thematiq-preview__logo')
		img.src = src
		img.alt = ''
		return img
	}

	/**
	 * A preview card's head: its title and the file it is drawn from.
	 *
	 * @param {string} title The title.
	 * @param {string} note The file.
	 * @return {HTMLElement} The card, still without its drawing.
	 */
	function previewCard(title, note) {
		var card = el(
			'section',
			'thematiq-card thematiq-panel__card thematiq-dark-panel__preview',
		)
		var head = el('div', 'thematiq-panel__card-head')
		head.appendChild(
			el(
				'h2',
				'thematiq-panel__card-title thematiq-dark-panel__aside-title',
				title,
			),
		)
		head.appendChild(el('span', 'thematiq-panel__fact-hint', note))
		card.appendChild(head)
		return card
	}

	/**
	 * The Dark preview of a set without dark values: what users get instead.
	 *
	 * @param {string} kind What variant(): 'stock' or 'none'.
	 * @return {HTMLElement} The card.
	 */
	function noDarkPreview(kind) {
		var card = previewCard(
			tr('Dark'),
			kind === 'stock' ? tr("Nextcloud's dark theme") : tr('Not generated'),
		)
		card.appendChild(
			el(
				'p',
				'thematiq-dark-panel__no-dark',
				kind === 'stock'
					? tr(
							"This set uses Nextcloud's own dark theme, so there is no dark variant of the set to show.",
						)
					: tr('This set has no generated dark variant to show.'),
			),
		)
		return card
	}

	/**
	 * A small drawing of the set in light or dark. Every colour comes from the
	 * set's files or a fixed fallback, never from the page: the page follows the
	 * administrator's own theme (#2590).
	 *
	 * @param {string} title The title.
	 * @param {string} note The file it is drawn from.
	 * @param {Object<string,string>} tokens The tokens; in dark, the light ones with the dark file's over them.
	 * @param {boolean} dark Whether it draws the dark variant.
	 * @return {HTMLElement} The card.
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	function preview(title, note, tokens, dark) {
		var fallback = PREVIEW_FALLBACK[dark === true ? 'dark' : 'light']
		var pick = function (name, otherwise) {
			return tokenValue(tokens, name) || otherwise
		}
		var card = previewCard(title, note)
		var frame = el('div', 'thematiq-dark-panel__frame')
		var inkValue = pick('--nldesign-color-text', fallback.ink)
		// A light ground the set's ink does not reach 4.5:1 on falls back to
		// the light grounds the board draws.
		var ink = hex(inkValue)
		var ground = function (value, otherwise) {
			var colour = hex(value)
			if (colour !== null && ink !== null && ratio(colour, ink) < 4.5) {
				return otherwise
			}
			return value
		}
		var primary = pick('--nldesign-color-primary', null)
		var button = pick(
			'--nldesign-color-button-primary-background',
			primary || 'transparent',
		)
		var colours = {
			'--frame-ground':
				dark === true
					? pick('--nldesign-color-background', fallback.ground)
					: ground(
							pick(
								'--nldesign-component-content-surface-background-color',
								fallback.ground,
							),
							fallback.ground,
						),
			'--frame-ink': inkValue,
			'--frame-bar': pick('--nldesign-color-header-background', fallback.card),
			'--frame-bar-ink': pick('--nldesign-color-header-text', inkValue),
			'--frame-line': pick('--nldesign-color-border', fallback.line),
			'--frame-card':
				dark === true
					? pick('--nldesign-color-background-dark', fallback.card)
					: ground(
							pick('--nldesign-color-background', fallback.card),
							fallback.card,
						),
			'--frame-soft': pick('--nldesign-color-accent-light', 'transparent'),
			'--frame-soft-ink': pick('--nldesign-color-accent-text', inkValue),
			'--frame-muted': pick('--nldesign-color-text-muted', inkValue),
			'--frame-link': pick('--nldesign-color-link', primary || inkValue),
			'--frame-button': button,
			'--frame-button-ink': pick(
				'--nldesign-color-button-primary-text',
				button === 'transparent' ? inkValue : '#ffffff',
			),
		}
		Object.keys(colours).forEach(function (name) {
			frame.style.setProperty(name, colours[name])
		})
		var bar = el('div', 'thematiq-dark-panel__bar-row')
		bar.appendChild(barLogo(tokens, dark))
		bar.appendChild(el('strong', '', tr('Files')))
		bar.appendChild(el('span', 'thematiq-preview__spacer'))
		bar.appendChild(el('span', 'thematiq-preview__avatar', initials()))
		frame.appendChild(bar)
		var body = el('div', 'thematiq-dark-panel__body')
		var nav = el('div', 'thematiq-dark-panel__nav')
		nav.appendChild(el('span', 'thematiq-dark-panel__active', tr('All files')))
		nav.appendChild(el('span', '', tr('Recent')))
		nav.appendChild(el('span', '', tr('Shared')))
		var main = el('div', 'thematiq-dark-panel__main')
		var item = el('div', 'thematiq-dark-panel__item')
		item.appendChild(el('strong', '', tr('Annual report 2026')))
		item.appendChild(
			el('span', 'thematiq-dark-panel__muted', tr('2.4 MB · today')),
		)
		item.appendChild(
			el('span', 'thematiq-dark-panel__link', tr('View documents')),
		)
		var actions = el('div', 'thematiq-dark-panel__actions')
		actions.appendChild(el('span', 'thematiq-dark-panel__button', tr('Save')))
		actions.appendChild(
			el('span', 'thematiq-dark-panel__accent', tr('Deadline passed')),
		)
		main.appendChild(item)
		main.appendChild(actions)
		body.appendChild(nav)
		body.appendChild(main)
		frame.appendChild(body)
		card.appendChild(frame)
		return card
	}

	/**
	 * Draw the panel from the files read.
	 *
	 * @return {void}
	 */
	function draw() {
		var panel = document.querySelector('section[data-thematiq-panel="dark"]')
		if (panel === null) {
			return
		}
		measure()
		var set = activeSet()
		var kind = variant()
		var hasDark = kind === 'generated'
		var previews = panel.querySelector('.thematiq-dark-panel__previews')
		previews.replaceChildren(
			preview(tr('Light'), 'tokens/' + set.id + '.css', state.light, false),
			hasDark
				? preview(
						tr('Dark'),
						'tokens/dark/' + set.id + '.css',
						Object.assign({}, state.light, state.dark),
						true,
					)
				: noDarkPreview(kind),
		)
		panel.querySelector('.thematiq-dark-panel__measured').textContent = hasDark
			? tr(
					'Every dark value is derived from the light one. Contrast measured on the dark background {colour}.',
					{ colour: darkGround().toUpperCase() },
				)
			: kind === 'stock'
				? tr(
						"In dark mode this set uses Nextcloud's own dark theme, so there are no dark values to list or measure.",
					)
				: tr(
						'No dark variant has been generated for this set, so there are no dark values to list or measure.',
					)
		// Without dark values the table and the check would only show empty
		// cells and "0 of 0" (#2589); the line above says why instead.
		var only = panel.querySelector('.thematiq-dark-panel__only-warnings')
		;[
			panel.querySelector('.thematiq-dark-panel__rows'),
			only !== null ? only.closest('label') : null,
			panel.querySelector('.thematiq-dark-panel__check'),
		].forEach(function (node) {
			if (node !== null) {
				node.style.display = hasDark ? '' : 'none'
			}
		})
		if (hasDark) {
			drawRows(panel)
			drawCheck(panel)
		}
		if (
			window.ThematiqPanels !== undefined
			&& window.ThematiqPanels.current() === 'dark'
		) {
			var intro = document.querySelector('#thematiq-lead-line')
			if (intro !== null) {
				intro.replaceChildren.apply(intro, introNodes())
			}
		}
	}

	/**
	 * The line under the breadcrumb: whether the variant is generated, its warnings and the generator.
	 *
	 * @return {Array<Node>} The line.
	 */
	function introNodes() {
		var nodes = []
		var kind = variant()
		nodes.push(
			el(
				'span',
				'thematiq-dark-panel__status thematiq-dark-panel__status--'
					+ (kind === 'generated' ? 'generated' : 'none'),
				kind === 'generated'
					? tr('Generated')
					: kind === 'stock'
						? tr("Nextcloud's dark theme")
						: tr('Not generated'),
			),
		)
		var warnings = measured().filter(function (entry) {
			return entry.pass === false
		}).length
		if (warnings > 0) {
			nodes.push(
				el(
					'span',
					'thematiq-dark-panel__status thematiq-dark-panel__status--warn',
					warnings === 1
						? tr('1 contrast warning')
						: tr('{count} contrast warnings', { count: warnings }),
				),
			)
		}
		if (state.version !== '') {
			nodes.push(
				el(
					'span',
					'thematiq-panel__fact-hint',
					tr('Generator version {version}', { version: state.version }),
				),
			)
		}
		return nodes
	}

	/**
	 * Read the active set's light and dark token files, then draw.
	 *
	 * @return {Promise<void>} Done.
	 */
	function load() {
		return read().then(draw)
	}

	/**
	 * What the Dark variant card on Lettering and dark variant lists: the generator, how many of the
	 * listed colours the dark file changes, and how many fall short of their contrast.
	 *
	 * @return {Promise<{version: string, stock: boolean, hasDark: boolean, adjusted: number, total: number, warnings: number}>} The summary;
	 *     `stock` when the set's dark variant is Nextcloud's own dark theme, `hasDark` when it has dark values.
	 */
	function summary() {
		return read().then(function () {
			measure()
			var dark = state.rows.filter(function (entry) {
				return entry.dark !== null
			})
			return {
				version: state.version,
				stock: variant() === 'stock',
				hasDark: variant() === 'generated',
				adjusted: dark.filter(function (entry) {
					return entry.light !== entry.dark
				}).length,
				total: ROWS.length,
				warnings: measured().filter(function (entry) {
					return entry.pass === false
				}).length,
			}
		})
	}

	/**
	 * Read the active set's light and dark token files into the state.
	 *
	 * @return {Promise<void>} Done.
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	function read() {
		var set = activeSet()
		var file = function (path) {
			return fetch(window.OC.linkTo('thematiq', path))
				.then(function (r) {
					return r.ok ? r.text() : ''
				})
				.catch(function () {
					return ''
				})
		}
		// The stock set has no generated dark file: Nextcloud's own dark theme
		// is its dark variant (dark-mode spec, 'Missing dark file degrades
		// silently'), so asking for one only puts a 404 on every page load.
		return Promise.all([
			file('css/tokens/' + set.id + '.css'),
			set.id === STOCK_TOKEN_SET
				? Promise.resolve('')
				: file('css/tokens/dark/' + set.id + '.css'),
		]).then(function (files) {
			state.light = declarations(files[0])
			state.dark = declarations(files[1])
			var version = /DarkPaletteService v(\d+)/.exec(files[1])
			state.version = version !== null ? version[1] : ''
		})
	}

	window.ThematiqDarkVariant = { summary: summary }

	var only = document.querySelector(
		'section[data-thematiq-panel="dark"] .thematiq-dark-panel__only-warnings',
	)
	if (only !== null) {
		only.addEventListener('change', function () {
			drawRows(document.querySelector('section[data-thematiq-panel="dark"]'))
		})
	}
	document.addEventListener('thematiq:theme-applied', function () {
		if (
			window.ThematiqPanels !== undefined
			&& window.ThematiqPanels.current() === 'dark'
		) {
			load()
		}
	})

	if (window.ThematiqPanels !== undefined) {
		window.ThematiqPanels.register('dark', {
			title: tr('Dark variant'),
			crumb: tr('Dark'),
			crumbs: function () {
				return [
					{ text: tr('Token sets'), href: '#' },
					{ text: activeSet().name },
				]
			},
			intro: introNodes,
			onOpen: function () {
				load()
			},
		})
	}
})()
