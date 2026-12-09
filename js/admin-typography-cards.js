/**
 * The cards of Lettering and dark variant (#typography) that TqAdminFonts draws with facts: Typefaces
 * (the faces in use, the uploaded fonts, the library), the Dark variant facts and the Contrast report's
 * four figures with its downloads. Website: lettering is js/admin-website-lettering.js.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-lettering-and-dark-variant-is-drawn-as-tqadminfonts-req-aset-108
 */
;(function thematiqTypographyCards() {
	/**
	 * The reader's locale for dates, as Nextcloud sets it on the page.
	 *
	 * @return {string|undefined} The locale, or undefined for the browser's.
	 */
	function userLocale() {
		var locale = document.documentElement.getAttribute('data-locale') || ''
		return locale !== '' ? locale.replace('_', '-') : undefined
	}

	/**
	 * Fill a facts list.
	 *
	 * @param {HTMLElement|null} list The dl.
	 * @param {Array<[string, string]>} rows Label and value.
	 */
	function facts(list, rows) {
		if (list === null) {
			return
		}
		list.replaceChildren()
		rows.forEach(function (row) {
			var dt = document.createElement('dt')
			dt.textContent = row[0]
			var dd = document.createElement('dd')
			dd.textContent = row[1]
			list.appendChild(dt)
			list.appendChild(dd)
		})
	}

	/**
	 * Read JSON from one of the app's admin endpoints.
	 *
	 * @param {string} path The path under /apps/thematiq.
	 * @return {Promise<object>} The body, or an empty object when it fails.
	 */
	function get(path) {
		return fetch(OC.generateUrl('/apps/thematiq' + path), {
			headers: { requesttoken: OC.requestToken },
		})
			.then(function (response) {
				return response.ok ? response.json() : {}
			})
			.catch(function () {
				return {}
			})
	}

	/**
	 * The first family of a font-family value, without quotes.
	 *
	 * @param {string} value The value.
	 * @return {string} The family.
	 */
	function firstFamily(value) {
		return String(value || '')
			.split(',')[0]
			.trim()
			.replace(/^['"]|['"]$/g, '')
	}

	/**
	 * Typefaces: what the headings and the body text are set in, the uploaded fonts and the library.
	 */
	function drawTypefaces() {
		var card = document.getElementById('thematiq-typefaces')
		if (card === null) {
			return
		}
		Promise.all([get('/settings/fonts'), get('/settings/fonts/library')]).then(
			function (data) {
				var uploads = data[0].fonts || []
				var library = data[1].library || []
				var style = getComputedStyle(document.body)
				var tokenFace =
					firstFamily(style.getPropertyValue('--nldesign-font-family'))
					|| firstFamily(style.getPropertyValue('font-family'))
				var tokenHeading =
					firstFamily(
						style.getPropertyValue(
							'--nldesign-component-heading-font-family',
						),
					) || tokenFace

				/**
				 * The face of a role: an uploaded font, a library font, or the token set's.
				 *
				 * @param {string} role heading or body.
				 * @param {string} fallback The token set's face.
				 * @return {string} The fact.
				 */
				function face(role, fallback) {
					var upload = uploads.filter(function (font) {
						return font.role === role
					})[0]
					if (upload !== undefined) {
						return t('thematiq', '{font}, uploaded', {
							font: upload.name || upload.id,
						})
					}
					var picked = library.filter(function (font) {
						return (font.roles || []).indexOf(role) !== -1
					})[0]
					if (picked !== undefined) {
						return t('thematiq', '{font}, from the library', {
							font: picked.name,
						})
					}
					return t('thematiq', '{font}, from the token set', {
						font: fallback,
					})
				}

				var own =
					uploads.length === 0
						? t('thematiq', 'None uploaded')
						: t('thematiq', '{count} uploaded: {fonts}', {
								count: uploads.length,
								fonts: uploads
									.map(function (font) {
										return t('thematiq', '{font} ({role})', {
											font: font.name || font.id,
											role: roleName(font.role).toLowerCase(),
										})
									})
									.join(', '),
							})
				facts(card.querySelector('.thematiq-typefaces__facts'), [
					[t('thematiq', 'Headings'), face('heading', tokenHeading)],
					[t('thematiq', 'Body text'), face('body', tokenFace)],
					[t('thematiq', 'Own fonts'), own],
					[
						t('thematiq', 'Library'),
						n(
							'thematiq',
							'%n approved typeface',
							'%n approved typefaces',
							library.length,
						),
					],
				])
				drawUploads(
					card.querySelector('.thematiq-typefaces__uploads'),
					uploads,
				)
			},
		)
	}

	/**
	 * The name of a font role.
	 *
	 * @param {string} role heading or body.
	 * @return {string} The name.
	 */
	function roleName(role) {
		return role === 'heading' ? t('thematiq', 'Headings') : t('thematiq', 'Text')
	}

	/**
	 * The uploaded fonts, one row each: name, file facts, role and Delete.
	 *
	 * @param {HTMLElement|null} list The list.
	 * @param {Array<object>} uploads The fonts.
	 */
	function drawUploads(list, uploads) {
		if (list === null) {
			return
		}
		list.replaceChildren()
		list.hidden = uploads.length === 0
		uploads.forEach(function (font) {
			var name = font.name || font.id
			var row = document.createElement('div')
			row.className = 'thematiq-typefaces__upload'
			row.setAttribute('role', 'listitem')
			var text = document.createElement('span')
			text.className = 'thematiq-typefaces__upload-text'
			var title = document.createElement('strong')
			title.textContent = name
			var meta = document.createElement('span')
			meta.className = 'thematiq-typefaces__upload-meta'
			var when = font.uploadedAt ? new Date(font.uploadedAt * 1000) : null
			meta.textContent =
				when !== null && !isNaN(when.getTime())
					? t('thematiq', 'WOFF2, {size} kB, uploaded {date}', {
							size: Math.max(1, Math.round((font.size || 0) / 1024)),
							date: when.toLocaleDateString(userLocale(), {
								dateStyle: 'medium',
							}),
						})
					: t('thematiq', 'WOFF2, {size} kB', {
							size: Math.max(1, Math.round((font.size || 0) / 1024)),
						})
			text.appendChild(title)
			text.appendChild(meta)
			var pill = document.createElement('span')
			pill.className = 'thematiq-typefaces__role'
			pill.textContent = roleName(font.role)
			var remove = document.createElement('button')
			remove.type = 'button'
			remove.className = 'button'
			remove.textContent = t('thematiq', 'Delete')
			remove.setAttribute(
				'aria-label',
				t('thematiq', 'Delete font {name}', { name: name }),
			)
			// The Fonts panel's own row asks for confirmation and deletes; this one hands over to it.
			remove.addEventListener('click', function () {
				var rows = document.querySelectorAll(
					'#nldesign-font-list .thematiq-font-row',
				)
				Array.prototype.forEach.call(rows, function (panelRow) {
					var panelTitle = panelRow.querySelector(
						'.thematiq-font-row__title',
					)
					var button = panelRow.querySelector('.thematiq-font-row__button')
					if (
						panelTitle !== null
						&& panelTitle.textContent === name
						&& button !== null
					) {
						button.click()
					}
				})
			})
			row.appendChild(text)
			row.appendChild(pill)
			row.appendChild(remove)
			list.appendChild(row)
		})
	}

	/**
	 * Dark variant: the generator, the colours it adjusts and the contrast warnings.
	 */
	function drawDark() {
		var list = document.querySelector('.thematiq-dark-card__facts')
		if (list === null || window.ThematiqDarkVariant === undefined) {
			return
		}
		window.ThematiqDarkVariant.summary().then(function (summary) {
			// Without dark values nothing was adjusted or measured (#2589).
			var none = summary.stock === true || summary.hasDark === false
			facts(list, [
				[
					t('thematiq', 'Generator'),
					summary.version !== ''
						? t('thematiq', 'version {version}', {
								version: summary.version,
							})
						: summary.stock === true
							? t('thematiq', "Nextcloud's dark theme")
							: t('thematiq', 'Not generated'),
				],
				[
					t('thematiq', 'Adjusted tokens'),
					none
						? t('thematiq', 'Not measured')
						: t('thematiq', '{adjusted} of {total}', {
								adjusted: summary.adjusted,
								total: summary.total,
							}),
				],
				[
					t('thematiq', 'Contrast'),
					none
						? t('thematiq', 'Not measured')
						: summary.warnings === 0
							? t('thematiq', 'No warnings')
							: n(
									'thematiq',
									'%n warning',
									'%n warnings',
									summary.warnings,
								),
				],
			])
		})
	}

	/**
	 * Contrast report: the pairs measured, how many meet AA and AAA, and when it was measured.
	 */
	function drawContrast() {
		var card = document.getElementById('thematiq-contrast-card')
		if (card === null) {
			return
		}
		Array.prototype.forEach.call(
			card.querySelectorAll('[data-thematiq-download]'),
			function (button) {
				button.addEventListener('click', function () {
					var link = document.getElementById(
						'nldesign-compliance-report-'
							+ button.getAttribute('data-thematiq-download'),
					)
					if (link !== null) {
						link.click()
					}
				})
			},
		)
		// The report is the page's heaviest read; its card sits on a tab that is
		// rarely the open one, so it is asked for when the card can be seen.
		whenShown(card, function () {
			fillContrast(card)
		})
	}

	/**
	 * Read the contrast report and write its figures into the card.
	 *
	 * @param {HTMLElement} card The contrast card.
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	function fillContrast(card) {
		get('/settings/compliance-report?format=json').then(function (report) {
			var pairs = report.pairs || []
			// A pair whose colours could not be resolved is not measured, so it
			// neither meets nor fails AA or AAA (#2537).
			var measured = pairs.filter(function (pair) {
				return pair.verdict === 'pass' || pair.verdict === 'fail'
			})
			var unmeasured = pairs.length - measured.length
			var aa = measured.filter(function (pair) {
				return pair.verdict === 'pass'
			}).length
			// AAA asks 7:1 where AA asks 4.5:1, and 4.5:1 where AA asks 3:1.
			var aaa = measured.filter(function (pair) {
				var threshold = pair.threshold >= 4.5 ? 7 : 4.5
				return typeof pair.ratio === 'number' && pair.ratio >= threshold
			}).length
			var share = function (count) {
				if (unmeasured === 0) {
					return t('thematiq', '{count} of {total}', {
						count: count,
						total: pairs.length,
					})
				}
				return measured.length === 0
					? t('thematiq', 'Not measured')
					: t('thematiq', '{count} of {total} measured', {
							count: count,
							total: measured.length,
						})
			}
			var made =
				report.metadata && report.metadata.generatedAt
					? new Date(report.metadata.generatedAt)
					: null
			var rows = [
				[
					t('thematiq', 'Colour pairs'),
					unmeasured === 0
						? String(pairs.length)
						: t('thematiq', '{total} ({count} not measured)', {
								total: pairs.length,
								count: unmeasured,
							}),
				],
				[t('thematiq', 'Meet AA'), share(aa)],
				[t('thematiq', 'Meet AAA'), share(aaa)],
				[
					t('thematiq', 'Measured'),
					made !== null && !isNaN(made.getTime())
						? made.toLocaleString(userLocale(), {
								dateStyle: 'medium',
								timeStyle: 'short',
							})
						: '–',
				],
			]
			var list = card.querySelector('.thematiq-contrast-card__figures')
			list.replaceChildren()
			rows.forEach(function (row) {
				var figure = document.createElement('div')
				var dt = document.createElement('dt')
				dt.textContent = row[0]
				var dd = document.createElement('dd')
				dd.textContent = row[1]
				figure.appendChild(dt)
				figure.appendChild(dd)
				list.appendChild(figure)
			})
		})
	}

	/**
	 * Run `run` once `element` can be seen (window.ThematiqWhenShown), or at once
	 * when that helper is not on the page.
	 *
	 * @param {HTMLElement} element The block.
	 * @param {Function} run The loader.
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	function whenShown(element, run) {
		if (typeof window.ThematiqWhenShown !== 'function') {
			run()
			return
		}
		window.ThematiqWhenShown(element, run)
	}

	/**
	 * Fill the three cards.
	 */
	function init() {
		drawTypefaces()
		drawDark()
		drawContrast()
	}

	document.addEventListener('thematiq:theme-applied', function () {
		drawTypefaces()
		drawDark()
	})

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init)
	} else {
		init()
	}
})()
