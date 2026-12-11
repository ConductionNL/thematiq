/**
 * Contrast report (the TqContrastReport board), the panel of the Theming page
 * at #contrast. It reads the report the export endpoint gives as JSON and draws
 * the totals, the colour pairs with an example, their ratio, standard and
 * verdict, and what the report is about. The header's download buttons press
 * the report links js/admin.js wires.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */
;(function thematiqContrastPanel() {
	/**
	 * The user's Nextcloud locale as a BCP 47 tag (en_GB -> en-GB), so dates
	 * and numbers follow the locale set in Personal settings, not the browser.
	 *
	 * @return {string|undefined} The tag; undefined lets the browser decide.
	 */
	function userLocale() {
		var root = document.documentElement
		var tag = (root.getAttribute('data-locale') || root.lang || '')
			.replace(/@.*/, '')
			.replace(/_/g, '-')
		try {
			return tag !== '' ? Intl.getCanonicalLocales(tag)[0] : undefined
		} catch (e) {
			return undefined
		}
	}
	var report = null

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
	 * A ratio in the reader's way of writing numbers.
	 *
	 * @param {number} value The ratio.
	 * @param {number} digits The decimals.
	 * @return {string} The ratio.
	 */
	function ratio(value, digits) {
		return (
			Number(value).toLocaleString(userLocale(), {
				minimumFractionDigits: digits,
				maximumFractionDigits: digits,
			}) + ':1'
		)
	}

	/**
	 * Whether one side of a pair resolved to a colour. A measured pair resolved
	 * both; for one that cannot be assessed, the report's note names each side
	 * it could not resolve, and a value still holding var() never resolved.
	 *
	 * @param {object} pair The report's pair.
	 * @param {string} token The side's token.
	 * @param {string|null} value The side's value.
	 * @return {boolean} Whether it is a colour.
	 * @spec openspec/specs/compliance-evidence/spec.md
	 */
	function resolved(pair, token, value) {
		if (!value || /var\(/i.test(String(value))) {
			return false
		}
		if (pair.verdict === 'pass' || pair.verdict === 'fail') {
			return true
		}
		return String(pair.note || '').indexOf(token + ':') === -1
	}

	/**
	 * What a colour the report could not resolve reads as: "not resolved",
	 * with the token it refers to when the value or the note names one.
	 *
	 * @param {object} pair The report's pair.
	 * @param {string} token The side's token.
	 * @param {string|null} value The side's value.
	 * @return {Array<Node>} The text, the token it refers to in a code element of its own.
	 */
	function notResolved(pair, token, value) {
		var ref = /var\(\s*(--[\w-]+)/.exec(String(value || ''))
		if (ref === null) {
			// Token names are [\w-] only, so they need no escaping here.
			ref = new RegExp(token + ': unresolved reference (--[\\w-]+)').exec(
				String(pair.note || ''),
			)
		}
		if (ref === null) {
			return [document.createTextNode(tr('Not resolved'))]
		}
		var parts = tr('Not resolved, refers to {token}', {
			token: '{token}',
		}).split('{token}')
		var nodes = [document.createTextNode(parts[0])]
		nodes.push(tokenName(ref[1]))
		if (parts.length > 1) {
			nodes.push(document.createTextNode(parts.slice(1).join(ref[1])))
		}
		return nodes
	}

	/**
	 * A token name that breaks only after one of its inner hyphens. The value
	 * line around it breaks anywhere (word-break: break-all), which cut names
	 * mid-word.
	 *
	 * @param {string} name The token, e.g. --nldesign-color-text.
	 * @return {HTMLElement} The name.
	 */
	function tokenName(name) {
		var code = el('code', 'thematiq-contrast-panel__ref')
		code.style.wordBreak = 'normal'
		code.style.overflowWrap = 'normal'
		var piece = ''
		for (var i = 0; i < name.length; i++) {
			piece += name[i]
			// Not inside the leading "--".
			if (name[i] === '-' && i > 1 && name[i - 1] !== '-') {
				code.appendChild(document.createTextNode(piece))
				code.appendChild(document.createElement('wbr'))
				piece = ''
			}
		}
		code.appendChild(document.createTextNode(piece))
		return code
	}

	/**
	 * A colour cell: swatch, token and value. A colour that was not resolved
	 * gets no swatch and says so instead of showing a CSS expression (#2596).
	 *
	 * @param {object} pair The report's pair.
	 * @param {string} token The token.
	 * @param {string|null} value The colour.
	 * @return {HTMLElement} The cell.
	 */
	function colourCell(pair, token, value) {
		var cell = el('td', '')
		var wrap = el('span', 'thematiq-contrast-panel__colour')
		var swatch = el('span', 'thematiq-contrast-panel__swatch')
		var colour = resolved(pair, token, value)
		if (colour) {
			swatch.style.background = value
		} else {
			swatch.style.visibility = 'hidden'
		}
		var text = el('span', 'thematiq-contrast-panel__colour-text')
		text.appendChild(el('code', '', token))
		var shown = el('span', 'thematiq-contrast-panel__value')
		if (colour) {
			shown.textContent = /^#[0-9a-f]{3,8}$/i.test(value)
				? String(value).toUpperCase()
				: String(value)
		} else {
			shown.replaceChildren.apply(shown, notResolved(pair, token, value))
		}
		text.appendChild(shown)
		wrap.appendChild(swatch)
		wrap.appendChild(text)
		cell.appendChild(wrap)
		return cell
	}

	/**
	 * A cell with one element in it.
	 *
	 * @param {HTMLElement} child The element.
	 * @return {HTMLElement} The cell.
	 */
	function cellWith(child) {
		var cell = el('td', '')
		cell.appendChild(child)
		return cell
	}

	/**
	 * The example of a measured pair, in its own colours: text for a text pair,
	 * and for a part (3:1, a border or an icon) a bordered box and a bar, as
	 * TqContrastReport draws it. The shapes only show the colours: the row
	 * already names the pair and its ratio.
	 *
	 * @param {object} pair The report's pair.
	 * @return {HTMLElement} The example.
	 */
	function partOrText(pair) {
		var example
		if (pair.basis === 'ui-component') {
			example = el(
				'span',
				'thematiq-contrast-panel__example thematiq-contrast-panel__example--part',
			)
			example.setAttribute('aria-hidden', 'true')
			var box = el('span', 'thematiq-contrast-panel__part-box')
			box.style.borderColor = pair.foregroundValue
			var bar = el('span', 'thematiq-contrast-panel__part-bar')
			bar.style.background = pair.foregroundValue
			example.append(box, bar)
		} else {
			example = el('span', 'thematiq-contrast-panel__example', tr('Text Aa'))
			example.style.color = pair.foregroundValue
		}
		example.style.background = pair.backgroundValue
		return example
	}

	/**
	 * Draw the colour pairs.
	 *
	 * @param {HTMLElement} panel The panel.
	 * @return {void}
	 */
	function drawRows(panel) {
		var body = panel.querySelector('.thematiq-contrast-panel__rows')
		body.replaceChildren.apply(
			body,
			(report.pairs || []).map(function (pair) {
				var row = el('tr', '')
				row.appendChild(
					colourCell(pair, pair.foreground, pair.foregroundValue),
				)
				row.appendChild(
					colourCell(pair, pair.background, pair.backgroundValue),
				)
				var measured = pair.verdict === 'pass' || pair.verdict === 'fail'
				// No example in colours that were never measured.
				var example = measured
					? partOrText(pair)
					: el(
							'span',
							'thematiq-contrast-panel__value',
							tr('Not measured'),
						)
				row.appendChild(cellWith(example))
				row.appendChild(
					cellWith(
						el(
							'strong',
							'thematiq-contrast-panel__ratio',
							typeof pair.ratio === 'number'
								? ratio(pair.ratio, 2)
								: '–',
						),
					),
				)
				row.appendChild(
					cellWith(
						el(
							'span',
							'',
							pair.basis === 'ui-component'
								? tr('{ratio} part', {
										ratio: ratio(pair.threshold, 1),
									})
								: tr('{ratio} text', {
										ratio: ratio(pair.threshold, 1),
									}),
						),
					),
				)
				var verdict =
					pair.verdict === 'pass'
						? tr('Meets')
						: pair.verdict === 'fail'
							? tr('Too low')
							: tr('Cannot be assessed')
				var pill = el(
					'span',
					'thematiq-contrast-panel__pill thematiq-contrast-panel__pill--'
						+ pair.verdict,
					verdict,
				)
				if (pair.verdict === 'pass' || pair.verdict === 'fail') {
					// The board's 14px check or alert before the verdict.
					var mark = el('span', 'thematiq-contrast-panel__pill-icon')
					mark.setAttribute('aria-hidden', 'true')
					pill.insertBefore(mark, pill.firstChild)
				}
				if (pair.note) {
					pill.title = pair.note
				}
				row.appendChild(cellWith(pill))
				return row
			}),
		)
	}

	/**
	 * Draw the four totals.
	 *
	 * @param {HTMLElement} panel The panel.
	 * @return {void}
	 */
	function drawTiles(panel) {
		var summary = report.summary || {}
		// Pairs that cannot be assessed were not measured (#2537).
		var measured = (summary.passed || 0) + (summary.failed || 0)
		var tiles = panel.querySelector('.thematiq-contrast-panel__tiles')
		tiles.replaceChildren.apply(
			tiles,
			[
				[measured, tr('pairs measured'), 'total'],
				[summary.passed || 0, tr('pass WCAG 2.1 AA'), 'pass'],
				[summary.failed || 0, tr('too low'), 'fail'],
				[summary.unevaluated || 0, tr('cannot be assessed'), 'unevaluated'],
			].map(function (tile) {
				var card = el(
					'div',
					'thematiq-card thematiq-contrast-panel__tile thematiq-contrast-panel__tile--'
						+ tile[2],
				)
				card.appendChild(
					el('span', 'thematiq-contrast-panel__number', String(tile[0])),
				)
				card.appendChild(
					el('span', 'thematiq-contrast-panel__label', tile[1]),
				)
				return card
			}),
		)
	}

	/**
	 * How many own adjustments the report counted, as the board writes it.
	 *
	 * @param {number} [count] The report's overridesCount.
	 * @return {string} The line.
	 * @spec openspec/specs/compliance-evidence/spec.md
	 */
	function overridesLine(count) {
		if (!count) {
			return tr('None')
		}
		return count === 1
			? tr('1 token counted')
			: tr('{count} tokens counted', { count: count })
	}

	/**
	 * Draw what the report is about.
	 *
	 * @param {HTMLElement} panel The panel.
	 * @return {void}
	 */
	function drawAbout(panel) {
		var meta = report.metadata || {}
		var made = meta.generatedAt ? new Date(meta.generatedAt) : null
		var rows = [
			[tr('Token set'), meta.tokenSet ? meta.tokenSet.name : ''],
			[
				tr('Design system'),
				{ nldesign: 'NL Design System', lasuite: 'La Suite' }[
					meta.designSystem
				]
					|| meta.designSystem
					|| '',
			],
			[tr('Own adjustments'), overridesLine(meta.overridesCount)],
			[
				tr('Made'),
				made !== null && !isNaN(made.getTime())
					? made.toLocaleString(userLocale(), {
							dateStyle: 'medium',
							timeStyle: 'short',
						})
					: '',
			],
		]
		var about = panel.querySelector('.thematiq-contrast-panel__about')
		about.replaceChildren.apply(
			about,
			rows.map(function (row) {
				var line = el('div', '')
				line.appendChild(el('span', '', row[0]))
				line.appendChild(el('strong', '', String(row[1])))
				return line
			}),
		)
	}

	/**
	 * The header line: how many pairs pass, for which set.
	 *
	 * @return {string} The line.
	 */
	function line() {
		if (report === null) {
			return ''
		}
		var meta = report.metadata || {}
		var summary = report.summary || {}
		var name = meta.tokenSet ? meta.tokenSet.name : ''
		if (summary.unevaluated > 0) {
			return tr(
				'{passed} of {measured} measured pairs pass, {unmeasured} not measured, token set {name}',
				{
					passed: summary.passed || 0,
					measured: (summary.passed || 0) + (summary.failed || 0),
					unmeasured: summary.unevaluated,
					name: name,
				},
			)
		}
		return tr('{passed} of {total} pairs pass, token set {name}', {
			passed: summary.passed || 0,
			total: (report.pairs || []).length,
			name: name,
		})
	}

	/**
	 * Draw the panel from the report.
	 *
	 * @return {void}
	 */
	function draw() {
		var panel = document.querySelector('section[data-thematiq-panel="contrast"]')
		if (panel === null || report === null) {
			return
		}
		drawTiles(panel)
		drawRows(panel)
		drawAbout(panel)
		if (
			window.ThematiqPanels !== undefined
			&& window.ThematiqPanels.current() === 'contrast'
		) {
			var intro = document.querySelector('#thematiq-lead-line')
			if (intro !== null) {
				intro.textContent = line()
			}
		}
	}

	/**
	 * Read the report as JSON, then draw.
	 *
	 * @return {Promise<void>} Done.
	 */
	function load() {
		return fetch(
			window.OC.generateUrl('/apps/thematiq/settings/compliance-report')
				+ '?format=json',
			{
				headers: { requesttoken: window.OC.requestToken },
			},
		)
			.then(function (r) {
				return r.json()
			})
			.then(function (data) {
				report = data || null
				draw()
			})
			.catch(function () {
				var rows = document.querySelector('.thematiq-contrast-panel__rows')
				if (rows !== null) {
					rows.replaceChildren(el('tr', ''))
					rows.firstChild.appendChild(
						el(
							'td',
							'settings-hint',
							tr('The contrast report could not be loaded.'),
						),
					)
					rows.firstChild.firstChild.setAttribute('colspan', '6')
				}
			})
	}

	/**
	 * The header's download buttons.
	 *
	 * @return {Array<HTMLElement>} The buttons.
	 */
	function actions() {
		return [
			['nldesign-compliance-report-markdown', tr('Download as Markdown')],
			['nldesign-compliance-report-json', tr('Download as JSON')],
		].map(function (entry) {
			var button = el('button', 'thematiq-page-header__action', entry[1])
			button.dataset.thematiqIcon = 'download'
			button.type = 'button'
			button.addEventListener('click', function () {
				var link = document.getElementById(entry[0])
				if (link !== null) {
					link.click()
				}
			})
			return button
		})
	}

	if (window.ThematiqPanels !== undefined) {
		window.ThematiqPanels.register('contrast', {
			title: tr('Contrast report'),
			intro: line,
			actions: actions,
			onOpen: load,
		})
	}
})()
