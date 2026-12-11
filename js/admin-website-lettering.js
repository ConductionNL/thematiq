/**
 * Website: lettering, as TqAdminFonts draws it: a table of each size the active
 * set gives the website, with its weight and a preview in that weight. The
 * sizes are read from the page, so they follow the set it wears.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */
;(function thematiqWebsiteLetteringInit() {
	var SIZES = [
		{
			label: 'Page title',
			sample: 'Waste and recycling',
			token: '--nldesign-website-heading-1-font-size',
			weight: 700,
		},
		{
			label: 'Heading 2',
			sample: 'When do you pick up?',
			token: '--nldesign-website-heading-2-font-size',
			weight: 700,
		},
		{
			label: 'Heading 3',
			sample: 'Bulky waste',
			token: '--nldesign-website-heading-3-font-size',
			weight: 700,
		},
		{
			label: 'Introduction',
			sample: 'This is how we keep the town clean.',
			token: '--nldesign-website-lead-font-size',
			weight: 400,
		},
		{
			label: 'Text',
			sample: 'Put the bin out on the street before 7:30.',
			token: '--nldesign-website-content-font-size',
			weight: 400,
		},
	]

	/**
	 * Translate a string of this app, unescaped: it is only ever set as text.
	 *
	 * @param {string} text The English text.
	 * @param {object} [vars] Placeholders.
	 * @return {string} The translation.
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
		return match[2] === 'rem' ? parseFloat(match[1]) * 16 : parseFloat(match[1])
	}

	/**
	 * Draw the rows into the table, as TqAdminFonts draws them: the role, its size and weight, and a
	 * preview in that weight.
	 *
	 * @param {HTMLElement} list The table body.
	 */
	function draw(list) {
		var style = getComputedStyle(document.body)
		// Everything is read before the table changes: a read after a change
		// to the page makes the browser recalculate every style again.
		var sizes = SIZES.map(function (size) {
			return pixels(style.getPropertyValue(size.token))
		})
		var empty = sizes.every(function (px) {
			return px === null
		})
		var lead = leadText(style, empty)
		list.textContent = ''
		SIZES.forEach(function (size, index) {
			var px = sizes[index]
			if (px === null) {
				return
			}
			var row = document.createElement('tr')
			row.className = 'thematiq-lettering__row'
			;[
				[tr(size.label), 'thematiq-lettering__name'],
				[
					tr('{size} px', { size: Math.round(px) }),
					'thematiq-lettering__size',
				],
				[String(size.weight), 'thematiq-lettering__weight'],
				[tr(size.sample), 'thematiq-lettering__sample'],
			].forEach(function (cell) {
				var td = document.createElement('td')
				td.className = cell[1]
				td.textContent = cell[0]
				row.appendChild(td)
			})
			row.lastChild.style.fontWeight = String(size.weight)
			list.appendChild(row)
		})
		var card = list.closest('section')
		if (card !== null) {
			drawEmpty(list, empty)
			var leadNode = card.querySelector('.thematiq-card__lead')
			if (leadNode !== null) {
				leadNode.textContent = lead
			}
		}
	}

	/**
	 * Without a website size, say so in place of the table's empty body.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-lettering-and-dark-variant-is-drawn-as-tqadminfonts-req-aset-108
	 * @param {HTMLElement} list The table body.
	 * @param {boolean} empty Whether the set gives the website no sizes.
	 */
	function drawEmpty(list, empty) {
		var table = list.closest('table')
		var note = table.parentNode.querySelector('.thematiq-lettering__empty')
		if (note === null) {
			note = document.createElement('p')
			note.className = 'thematiq-lettering__empty'
			note.textContent = tr('The set gives the website no sizes.')
			table.insertAdjacentElement('afterend', note)
		}
		table.hidden = empty
		note.hidden = !empty
	}

	/**
	 * The first family of a font-family list, without its quotes.
	 *
	 * @param {string} value A CSS font-family value.
	 * @return {string} The family, or an empty string.
	 */
	function firstFamily(value) {
		var first = String(value || '')
			.split(',')[0]
			.trim()
		return first.replace(/^['"]|['"]$/g, '').trim()
	}

	/**
	 * The card's lead as TqTheming writes it: the face the website sets its
	 * text in and the weight of its buttons, when the set gives them. Without
	 * website sizes it speaks of none, as the note under it says.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 * @param {CSSStyleDeclaration} style The body's computed style.
	 * @param {boolean} [empty] Whether the set gives the website no sizes.
	 * @return {string} The lead.
	 */
	function leadText(style, empty) {
		var family = firstFamily(style.getPropertyValue('font-family'))
		if (empty === true) {
			return family !== ''
				? tr(
						'The portaliq website reads its lettering from the token set and sets its text in {font}.',
						{ font: family },
					)
				: tr('The portaliq website reads its lettering from the token set.')
		}
		var weight = String(
			style.getPropertyValue('--nldesign-website-button-font-weight') || '',
		).trim()
		if (family !== '' && /^\d{3}$/.test(weight)) {
			return tr(
				'The portaliq website reads these sizes from the token set and sets its text in {font}, its buttons in weight {weight}.',
				{ font: family, weight: weight },
			)
		}
		if (family !== '') {
			return tr(
				'The portaliq website reads these sizes from the token set and sets its text in {font}.',
				{
					font: family,
				},
			)
		}
		return tr('The portaliq website reads these sizes from the token set.')
	}

	/**
	 * The set the page wears, from the initial state.
	 *
	 * @return {string} The set id, or an empty string.
	 */
	function currentSet() {
		try {
			return window.OCP.InitialState.loadState('thematiq', 'currentTokenSet')
		} catch (e) {
			return ''
		}
	}

	/**
	 * Point the In the token set link at the token reference of a set.
	 *
	 * @param {HTMLAnchorElement|null} link The link.
	 * @param {string} id The set id.
	 */
	function pointLink(link, id) {
		if (link === null || !id) {
			return
		}
		var path =
			'/apps/thematiq/api/token-sets/' + encodeURIComponent(id) + '/reference'
		link.href =
			(window.OC && typeof OC.generateUrl === 'function'
				? OC.generateUrl(path)
				: path) + '?format=html'
	}

	/** Find the list and draw it, again when another set is applied. */
	function main() {
		var list = document.querySelector(
			'#thematiq-website-lettering .thematiq-lettering tbody',
		)
		if (list === null) {
			return
		}
		var link = document.querySelector(
			'#thematiq-website-lettering .thematiq-lettering__link',
		)
		draw(list)
		pointLink(link, currentSet())
		document.addEventListener('thematiq:theme-applied', function (event) {
			draw(list)
			pointLink(link, event.detail && event.detail.tokenSet)
		})
	}

	if (typeof module !== 'undefined' && module.exports) {
		module.exports = {
			pixels: pixels,
			firstFamily: firstFamily,
			leadText: leadText,
		}
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', main)
	} else {
		main()
	}
})()
