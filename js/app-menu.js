/**
 * The apps menu of the workplace top bar: one ordered list.
 *
 * Loaded with the workplace header style (AppMenuService), with the menu as
 * initial state (`thematiq/app-menu`): groups ([{title, apps: [{id,
 * description?}]}]) for the default order and each app's second line, order
 * (the signed-in user's keys), external ({title, note, apps: [{key, label,
 * line, url, icon}]}), labels, hint and manageLabel, and the set's
 * externalTitle, externalOpen, settingsLabel, count and hintPlace (the
 * apps-menu-board-options change) and title (the panel's own heading). Every key is optional.
 *
 * Nextcloud's menu is one grid of app tiles rendered by Vue. When it opens,
 * this script marks the grid `data-thematiq-app-menu` and lays the entries
 * out by CSS `order`: the first nine, an "All apps" button, the folded rest
 * (Nextcloud apps, then the external apps under their own heading), and a
 * footer with the hints and the "manage apps" link Nextcloud's outlined tile
 * points to. The tiles stay where Vue put them in the DOM and are folded with
 * an attribute, never a class, because Vue rewrites `class` on every render.
 * Text only, never markup.
 *
 * A person reorders the entries by dragging or with Alt and an arrow key; the
 * order is saved on the server for that person. Because the screen order is
 * no longer Nextcloud's data order, the script handles the grid's arrow keys
 * itself. The menu also opens on hover and pins on click (`opening()`).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
;(function thematiqAppMenuInit() {
	var BLOCK = 'thematiq-app-menu'
	// The menu settings where nobody set one (AppMenuSettings::DEFAULTS).
	var DEFAULTS = {
		style: 'workplace',
		columns: 4,
		rows: 6,
		rowsAboveFold: 2,
		showCreateButton: true,
		showCreateRow: true,
		showExternalApps: true,
		shape: 'round',
		tiles: false,
		titles: true,
		topBarTitles: false,
		payoff: true,
		iconSize: 'large',
		iconColour: 'brand',
		hidden: [],
		folded: [],
	}
	var RANGES = { columns: [2, 5], rows: [1, 12], rowsAboveFold: [1, 12] }
	// The allowed words of the choice settings (AppMenuSettings::CHOICES).
	var CHOICES = {
		style: ['workplace', 'classic'],
		shape: ['round', 'square'],
		iconSize: ['small', 'large'],
		iconColour: ['brand', 'neutral'],
	}
	var FOOTER = 99999
	var DRAG_START = 6
	var HOVER_OPEN = 150
	var HOVER_CLOSE = 180
	// On the root while the apps menu is open because the pointer rested on
	// its button, until the next key press.
	var PEEK = 'data-thematiq-app-menu-peek'
	var REOPEN_WINDOW = 600
	var SAVE_DELAY = 400
	var TRIGGERS = '.app-menu__waffle, .app-menu__current-app'
	var SVG_NS = 'http://www.w3.org/2000/svg'
	var CREATE_ROW = 99900
	// The shared name tooltip of icon-only entries and pins (apps-menu-show-titles):
	// shown this long after the pointer rests, at once on keyboard focus.
	var TIP_DELAY = 300
	var TIP_HIDE = 120
	var TIP = BLOCK + '__tooltip'
	var TIP_TARGET = 'data-thematiq-tip'
	var PINS_MAX = 6
	var PINS = 'thematiq-app-pins'
	var CREATE_MAX = 4
	var CREATE_TRIES = 20
	var TEMPLATES_URL = '/ocs/v2.php/apps/files/api/v1/templates'
	// The apps menu walkthrough (apps-menu-walkthrough): its bundle under js/,
	// the newest step's sinceVersion in src/walkthrough/apps-menu.json (a test
	// keeps the two equal), the tour's id and the first-time setup wizard,
	// while which no tour starts.
	var TOUR_SCRIPT = 'vendor/menuWalkthrough.js'
	var TOUR_LATEST = '1.2.49'
	var TOUR_ID = 'apps-menu'
	var TOUR_HOST = 'thematiq-menu-walkthrough'
	var SETUP_WIZARD = '[data-thematiq-setup-wizard]'
	var CHEVRON_DOWN = 'M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z'
	var CHEVRON_UP = 'M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z'
	// The kinds of the Create row, in the row's order: the label key, the
	// icon, and the mimetypes or app a Files template creator must offer.
	var KINDS = [
		{
			kind: 'document',
			label: 'newDocument',
			icon: 'M6,2A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2H6M6,4H13V9H18V20H6V4M8,12V14H16V12H8M8,16V18H13V16H8Z',
			mimetypes: [
				'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
				'application/vnd.oasis.opendocument.text',
				'text/markdown',
			],
		},
		{
			kind: 'spreadsheet',
			label: 'newSpreadsheet',
			icon: 'M4,3H20A2,2 0 0,1 22,5V19A2,2 0 0,1 20,21H4A2,2 0 0,1 2,19V5A2,2 0 0,1 4,3M4,7V10H8V7H4M10,7V10H14V7H10M20,10V7H16V10H20M4,12V15H8V12H4M4,20H8V17H4V20M10,12V15H14V12H10M10,20H14V17H10V20M20,20V17H16V20H20M20,12H16V15H20V12Z',
			mimetypes: [
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
				'application/vnd.oasis.opendocument.spreadsheet',
			],
		},
		{
			kind: 'presentation',
			label: 'newPresentation',
			icon: 'M2,3H10A2,2 0 0,1 12,1A2,2 0 0,1 14,3H22V5H21V16H15.25L17,22H15L13.25,16H10.75L9,22H7L8.75,16H3V5H2V3M5,5V14H19V5H5Z',
			mimetypes: [
				'application/vnd.openxmlformats-officedocument.presentationml.presentation',
				'application/vnd.oasis.opendocument.presentation',
			],
		},
		{
			kind: 'whiteboard',
			label: 'newWhiteboard',
			icon: 'M20.71,4.63L19.37,3.29C19,2.9 18.35,2.9 17.96,3.29L9,12.25L11.75,15L20.71,6.04C21.1,5.65 21.1,5 20.71,4.63M7,14A3,3 0 0,0 4,17C4,18.31 2.84,19 2,19C2.92,20.22 4.5,21 6,21A4,4 0 0,0 10,17A3,3 0 0,0 7,14Z',
			app: 'whiteboard',
			mimetypes: ['application/vnd.excalidraw+json'],
		},
	]
	var COG =
		'M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z'
	var MORE_ICON =
		'M16,12A2,2 0 0,1 18,10A2,2 0 0,1 20,12A2,2 0 0,1 18,14A2,2 0 0,1 16,12M10,12A2,2 0 0,1 12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12M4,12A2,2 0 0,1 6,10A2,2 0 0,1 8,12A2,2 0 0,1 6,14A2,2 0 0,1 4,12Z'
	var PLUS_ICON = 'M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z'
	// The open app's create button, or a create action the page declares
	// where it has no app navigation (`[data-page-create]`, a hidden link).
	var OWN_CREATE = '#app-navigation-vue .app-navigation-new, [data-page-create]'
	var FILE_ICON =
		'M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z'
	// The kinds the shared create list knows beyond the Create row's four, so
	// that every entry gets its kind's icon and label and each kind is listed
	// once: `names` matches a Nextcloud navigation action by its name.
	var LIST_KINDS = [
		{
			kind: 'diagram',
			label: 'newDiagram',
			icon: 'M4,2H10V8H8V11H16V8H14V2H20V8H18V13H13V16H15V22H9V16H11V13H6V8H4V2M6,4V6H8V4H6M16,4V6H18V4H16M11,18V20H13V18H11Z',
			app: 'drawio',
			mimetypes: ['application/x-drawio', 'application/vnd.jgraph.mxfile'],
			names: /diagram/i,
		},
		{
			kind: 'text',
			label: 'newTextFile',
			icon: 'M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20M8,12H16V14H8V12M8,16H13V18H8V16Z',
			app: 'text',
			mimetypes: ['text/markdown', 'text/plain'],
			names: /\b(text|tekst)/i,
		},
		{
			kind: 'event',
			label: 'newEvent',
			icon: 'M19,19H5V8H19M16,1V3H8V1H6V3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3H18V1M17,12H12V17H17V12Z',
			app: 'calendar',
			mimetypes: [],
			names: /\b(event|afspraak|gebeurtenis|appointment)/i,
		},
	]
	// How a navigation action's name names one of the Create row's kinds.
	var ROW_NAMES = {
		document: /\bdocument/i,
		spreadsheet: /spreadsheet|rekenblad/i,
		presentation: /presentati/i,
		whiteboard: /whiteboard/i,
	}
	// The editors preferred for a kind when several apps offer it.
	var PREFERRED_APPS = ['eurooffice']

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqAppMenuMain)
	} else {
		thematiqAppMenuMain()
	}

	/**
	 * A non-empty string from an object, or the empty string.
	 *
	 * @param {object} source The object.
	 * @param {string} key The key.
	 * @return {string} The text.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function text(source, key) {
		return source && typeof source[key] === 'string' ? source[key].trim() : ''
	}

	/**
	 * Whether an address may be linked: http(s) or a path on this server.
	 *
	 * @param {string} url The address.
	 * @return {boolean} True when it may be linked.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function linkable(url) {
		return typeof url === 'string' && /^(https?:\/\/|\/(?!\/))/i.test(url)
	}

	/**
	 * The app id a tile links to: the segment after `/apps/`, else the id of
	 * the navigation entry with the tile's address. An app may put another
	 * program in the menu (integration_openproject links to OpenProject's own
	 * address), and that address holds no app id.
	 *
	 * @param {HTMLAnchorElement} tile The tile.
	 * @return {string} The id, or the empty string.
	 * @spec openspec/specs/apps-menu-order/spec.md
	 */
	function appIdOf(tile) {
		var own = tile.getAttribute('data-thematiq-link-tile')
		if (own) {
			return own
		}
		var href = tile.getAttribute('href') || ''
		return appIdOfHref(href) || navigationIdOf(href)
	}

	/**
	 * The id of the navigation entry with this address.
	 *
	 * @param {string} href The address.
	 * @return {string} The id, or the empty string.
	 * @spec openspec/specs/apps-menu-order/spec.md
	 */
	function navigationIdOf(href) {
		var entry = navigationEntries().filter(function (candidate) {
			return candidate && candidate.href === href
		})[0]
		return href !== '' && entry ? text(entry, 'id') : ''
	}

	/**
	 * A row that spans the grid: the toggle, a heading, the line or the footer.
	 *
	 * @param {Element} grid The grid.
	 * @param {string} key A key that finds the row again.
	 * @param {number} order Its place.
	 * @return {HTMLElement} The row.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function row(grid, key, order) {
		var el = grid.querySelector(':scope > [data-thematiq-row="' + key + '"]')
		if (el === null) {
			el = document.createElement('div')
			el.setAttribute('data-thematiq-row', key)
			el.setAttribute('role', 'none')
			grid.appendChild(el)
		}
		el.style.order = String(order)
		return el
	}

	/**
	 * Fold an element away, or show it.
	 *
	 * @param {Element} el The element.
	 * @param {boolean} folded Whether it is folded.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function fold(el, folded) {
		if (folded) {
			el.setAttribute('data-thematiq-folded', '')
		} else {
			el.removeAttribute('data-thematiq-folded')
		}
	}

	/**
	 * The menu settings of this page: the shipped values, overlaid with the
	 * effective settings the server sent (the administrator's, then the
	 * person's own). A value of the wrong kind keeps the shipped one; a number
	 * is held inside its range.
	 *
	 * @param {object} menu The menu.
	 * @return {object} Every key of DEFAULTS.
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-menu-is-drawn-from-the-settings
	 */
	function settingsOf(menu) {
		var given =
			menu.settings && typeof menu.settings === 'object' ? menu.settings : {}
		var out = {}
		Object.keys(DEFAULTS).forEach(function (key) {
			out[key] =
				typeof given[key] === typeof DEFAULTS[key]
					? given[key]
					: DEFAULTS[key]
		})
		Object.keys(CHOICES).forEach(function (key) {
			if (CHOICES[key].indexOf(out[key]) === -1) {
				out[key] = DEFAULTS[key]
			}
		})
		out.hidden = Array.isArray(given.hidden) ? given.hidden : []
		out.folded = Array.isArray(given.folded) ? given.folded : []
		Object.keys(RANGES).forEach(function (key) {
			out[key] = Math.max(
				RANGES[key][0],
				Math.min(RANGES[key][1], Math.round(out[key])),
			)
		})
		return out
	}

	/**
	 * A 24px icon, drawn in the text colour, hidden from assistive technology.
	 *
	 * @param {string} d The path data.
	 * @return {SVGElement} The icon.
	 * @spec openspec/specs/apps-menu-create/spec.md
	 */
	function icon(d) {
		var svg = document.createElementNS(SVG_NS, 'svg')
		svg.setAttribute('viewBox', '0 0 24 24')
		svg.setAttribute('width', '18')
		svg.setAttribute('height', '18')
		svg.setAttribute('fill', 'currentColor')
		svg.setAttribute('aria-hidden', 'true')
		var path = document.createElementNS(SVG_NS, 'path')
		path.setAttribute('d', d)
		svg.appendChild(path)
		return svg
	}

	/**
	 * The title at the top of the panel ("Apps", or the menu's own `title`),
	 * added once per grid.
	 *
	 * With the set's `hintPlace` "title", the drag hint sits beside it
	 * instead of in the footer, and the keyboard hint stays for assistive
	 * technology only.
	 *
	 * @param {Element} grid The grid.
	 * @param {object} labels The texts.
	 * @param {object} menu The menu.
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-apps-menu-has-a-title-and-a-chevron-on-its-toggle
	 * @spec openspec/changes/apps-menu-board-options/specs/workplace-layout/spec.md#requirement-a-token-set-may-shape-the-apps-menus-sections-and-footer
	 */
	function title(grid, labels, menu) {
		// The set's or the administrator's `title` names the panel; else "Apps".
		var words = text(menu || {}, 'title') || text(labels, 'title')
		if (
			words === ''
			|| grid.querySelector(':scope > [data-thematiq-row="title"]') !== null
		) {
			return
		}
		var el = row(grid, 'title', 1)
		el.className = BLOCK + '__title-row'
		var h = document.createElement('h2')
		h.className = BLOCK + '__apps-title'
		h.id = 'thematiq-app-menu-title'
		h.textContent = words
		el.appendChild(h)
		var beside = text(menu || {}, 'hint') || text(labels, 'dragHint')
		if (hintAtTitle(menu) && beside !== '') {
			appendTitleHint(el, beside, text(labels, 'moveHint'))
		}
		if (grid.getAttribute('role') === 'menu') {
			grid.setAttribute('aria-labelledby', h.id)
		}
	}

	/**
	 * Put the drag hint beside the title, and the keyboard hint after it for
	 * assistive technology only.
	 *
	 * @param {Element} el The title row.
	 * @param {string} beside The drag hint.
	 * @param {string} moveHint The keyboard hint, or an empty string.
	 * @spec openspec/changes/apps-menu-board-options/specs/workplace-layout/spec.md#requirement-a-token-set-may-shape-the-apps-menus-sections-and-footer
	 */
	function appendTitleHint(el, beside, moveHint) {
		el.setAttribute('data-thematiq-hint-place', 'title')
		var hint = document.createElement('span')
		hint.className = BLOCK + '__title-hint'
		hint.textContent = beside
		el.appendChild(hint)
		if (moveHint !== '') {
			var keys = document.createElement('span')
			keys.className = 'hidden-visually'
			keys.textContent = moveHint
			el.appendChild(keys)
		}
	}

	/**
	 * Whether the set puts the drag hint beside the title (`hintPlace`).
	 *
	 * @param {object} menu The menu.
	 * @return {boolean} True for "title".
	 * @spec openspec/changes/apps-menu-board-options/specs/workplace-layout/spec.md#requirement-a-token-set-may-shape-the-apps-menus-sections-and-footer
	 */
	function hintAtTitle(menu) {
		return (
			text(menu || {}, 'hintPlace') === 'title'
			&& (text(menu || {}, 'title') !== ''
				|| text((menu || {}).labels || {}, 'title') !== '')
		)
	}

	/**
	 * The template creators Nextcloud's Files offers this person, fetched once
	 * per page from the Files templates API. Resolves to an empty list when
	 * Files does not answer.
	 *
	 * @return {Promise<Array<object>>} The creators.
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
	 */
	function creators() {
		if (window.thematiqAppMenuCreators) {
			return window.thematiqAppMenuCreators
		}
		if (typeof fetch !== 'function' || typeof OC === 'undefined') {
			return Promise.resolve([])
		}
		window.thematiqAppMenuCreators = fetch(
			(OC.webroot || '') + TEMPLATES_URL + '?format=json',
			{
				headers: {
					'OCS-APIRequest': 'true',
					Accept: 'application/json',
					requesttoken: OC.requestToken,
				},
			},
		)
			.then(function (res) {
				return res.ok ? res.json() : null
			})
			.then(function (body) {
				var data = body && body.ocs ? body.ocs.data : null
				return Array.isArray(data)
					? data.filter(function (creator) {
							return (
								creator
								&& text(creator, 'label') !== ''
								&& /^\.[a-z0-9]{1,10}$/i.test(
									creator.extension || '',
								)
							)
						})
					: []
			})
			.catch(function () {
				return []
			})
		return window.thematiqAppMenuCreators
	}

	/**
	 * The creator for each kind of the Create row, in the row's order. A kind
	 * no installed app offers is left out.
	 *
	 * @param {Array<object>} list The creators.
	 * @return {Array<{kind: object, creator: object}>} The row.
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
	 */
	function rowCreators(list) {
		var taken = []
		list = preferred(list)
		return KINDS.map(function (kind) {
			var found = null
			kind.mimetypes.some(function (type) {
				found =
					list.filter(function (creator) {
						return (
							taken.indexOf(creator) === -1
							&& (Array.isArray(creator.mimetypes)
								? creator.mimetypes.indexOf(type) !== -1
								: false)
						)
					})[0] || null
				return found !== null
			})
			if (found === null && kind.app) {
				found =
					list.filter(function (creator) {
						return (
							creator.app === kind.app && taken.indexOf(creator) === -1
						)
					})[0] || null
			}
			if (found !== null) {
				taken.push(found)
			}
			return { kind: kind, creator: found }
		}).filter(function (item) {
			return item.creator !== null
		})
	}

	/**
	 * The creators with the preferred editors first, otherwise in Nextcloud's
	 * order, so a kind two apps offer goes to the instance's default editor.
	 *
	 * @param {Array<object>} list The creators.
	 * @return {Array<object>} The same creators, reordered.
	 * @spec openspec/specs/workplace-quick-add/spec.md
	 */
	function preferred(list) {
		var rank = function (creator) {
			var at = PREFERRED_APPS.indexOf(creator && creator.app)
			return at === -1 ? PREFERRED_APPS.length : at
		}
		return list
			.map(function (creator, index) {
				return { creator: creator, index: index }
			})
			.sort(function (a, b) {
				return rank(a.creator) - rank(b.creator) || a.index - b.index
			})
			.map(function (item) {
				return item.creator
			})
	}

	/**
	 * The kind a Files creator makes: one of the Create row's kinds or of
	 * LIST_KINDS, by its mimetypes first and its app second; null when none.
	 *
	 * @param {object} creator The creator.
	 * @return {object|null} The kind.
	 * @spec openspec/specs/workplace-quick-add/spec.md
	 */
	function creatorKind(creator) {
		// LIST_KINDS first: the row takes markdown for a document only when no office app offers one.
		var all = LIST_KINDS.concat(KINDS)
		var types = Array.isArray(creator.mimetypes) ? creator.mimetypes : []
		var byType = all.filter(function (kind) {
			return kind.mimetypes.some(function (type) {
				return types.indexOf(type) !== -1
			})
		})[0]
		if (byType) {
			return byType
		}
		return (
			all.filter(function (kind) {
				return kind.app && kind.app === creator.app
			})[0] || null
		)
	}

	/**
	 * The kind a Nextcloud navigation action creates, read from its name;
	 * null when the name names none.
	 *
	 * @param {object} action The action.
	 * @return {object|null} The kind.
	 * @spec openspec/specs/workplace-quick-add/spec.md
	 */
	function actionKind(action) {
		var name = text(action, 'name')
		var row = KINDS.filter(function (kind) {
			return ROW_NAMES[kind.kind] && ROW_NAMES[kind.kind].test(name)
		})
		var listed = LIST_KINDS.filter(function (kind) {
			return kind.names.test(name)
		})
		// A whiteboard or diagram name can also say "document"; the narrower kind wins.
		var order = listed.concat(row).sort(function (a, b) {
			var narrow = ['whiteboard', 'diagram', 'event']
			return (
				(narrow.indexOf(a.kind) === -1 ? 1 : 0)
				- (narrow.indexOf(b.kind) === -1 ? 1 : 0)
			)
		})
		return order[0] || null
	}

	/**
	 * A file name that Files accepts: the creator's label without slashes,
	 * numbered from the second try, with the creator's extension.
	 *
	 * @param {object} creator The creator.
	 * @param {number} attempt The try, from 1.
	 * @return {string} The name.
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-a-create-action-makes-the-file-and-opens-it
	 */
	function fileName(creator, attempt) {
		var base = text(creator, 'label').replace(/[\\/]/g, ' ').trim()
		return base + (attempt > 1 ? ' (' + attempt + ')' : '') + creator.extension
	}

	/**
	 * Create an empty file of a creator in the person's home folder through
	 * the Files templates API, and open it. A name that is taken is tried
	 * again with a number.
	 *
	 * @param {object} creator The creator.
	 * @param {Function} failed Called when the file could not be made.
	 * @return {Promise<void>} Settles when done.
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-a-create-action-makes-the-file-and-opens-it
	 */
	function createFile(creator, failed) {
		var attempt = function (n) {
			return fetch(
				(OC.webroot || '') + TEMPLATES_URL + '/create?format=json',
				{
					method: 'POST',
					headers: {
						'OCS-APIRequest': 'true',
						Accept: 'application/json',
						'Content-Type': 'application/json',
						requesttoken: OC.requestToken,
					},
					body: JSON.stringify({
						filePath: '/' + fileName(creator, n),
						templatePath: '',
						templateType: 'user',
					}),
				},
			).then(function (res) {
				if (res.status === 403 && n < CREATE_TRIES) {
					return attempt(n + 1)
				}
				if (!res.ok) {
					throw new Error('create')
				}
				return res.json().then(function (body) {
					var id =
						body && body.ocs && body.ocs.data
							? body.ocs.data.fileid
							: null
					if (typeof id !== 'number' && !/^\d+$/.test(String(id))) {
						throw new Error('create')
					}
					window.location.assign(OC.generateUrl('/f/{id}', { id: id }))
				})
			})
		}
		return attempt(1).catch(failed)
	}

	/**
	 * Run one of Nextcloud's own navigation actions: a link opens, an action
	 * without one goes to the app that registered it over the event bus.
	 *
	 * @param {object} action The navigation entry.
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
	 */
	function runAction(action) {
		if (linkable(action.href)) {
			window.location.assign(action.href)
		} else if (
			window._nc_event_bus
			&& typeof window._nc_event_bus.emit === 'function'
		) {
			window._nc_event_bus.emit('core:navigation:action', action)
		}
	}

	/**
	 * Nextcloud's own navigation actions (`core/navigationActions`), the
	 * entries its app menu draws in its action row. Empty before Nextcloud 35.
	 *
	 * @return {Array<object>} The actions with a name.
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
	 */
	function coreActions() {
		var list = []
		try {
			list = OCP.InitialState.loadState('core', 'navigationActions', [])
		} catch (e) {
			list = []
		}
		return Array.isArray(list)
			? list.filter(function (action) {
					return action && text(action, 'name') !== ''
				})
			: []
	}

	/**
	 * A button of the Create row: a round chip with the icon and the name.
	 *
	 * @param {string} name The name.
	 * @param {string} d The icon's path data.
	 * @param {Function} onClick What it does.
	 * @return {HTMLButtonElement} The button.
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
	 */
	function chip(name, d, onClick) {
		var button = document.createElement('button')
		button.type = 'button'
		button.className = BLOCK + '__create'
		var circle = document.createElement('span')
		circle.className = BLOCK + '__create-icon'
		circle.appendChild(icon(d))
		var label = document.createElement('span')
		label.className = BLOCK + '__create-label'
		label.textContent = name
		button.appendChild(circle)
		button.appendChild(label)
		button.addEventListener('click', onClick)
		return button
	}

	/**
	 * The create menu's entries as the set or the administrator wrote them
	 * (`create_items`), in that order: the open app's own create action, a
	 * Files kind, or a page. An entry whose target is missing here (no own
	 * create button, no creator of the kind, an app not in the navigation)
	 * is left out.
	 *
	 * The open app's own action names what it creates; a written entry with
	 * that same name steps back for it, so nothing is listed twice (the
	 * zuidwaard set lists Nieuwe lead for every page, and Pipelinq's own
	 * button already reads so).
	 *
	 * @param {Array<object>} items The cleaned `createItems`.
	 * @return {Promise<Array<object>>} `{name, icon, stroke?, run}` entries.
	 * @spec openspec/changes/header-create-items/specs/workplace-quick-add/spec.md
	 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-a-written-entry-with-the-own-actions-name-steps-back-for-it
	 */
	function configuredCreate(items) {
		var needsFiles = items.some(function (item) {
			return typeof item.kind === 'string'
		})
		var files = needsFiles ? creators() : Promise.resolve([])
		return files.then(function (list) {
			var row = rowCreators(list)
			var navigation = navigationIds()
			var ownName = ''
			items.forEach(function (item) {
				var own =
					item.own === true && ownName === ''
						? configuredEntry(item, row, navigation)
						: null
				if (own !== null) {
					ownName = own.name
				}
			})
			var entries = []
			items.forEach(function (item) {
				var entry = configuredEntry(item, row, navigation)
				if (
					entry !== null
					&& item.own !== true
					&& ownName !== ''
					&& entry.name === ownName
				) {
					return
				}
				if (entry !== null) {
					if (typeof item.path === 'string' && item.path !== '') {
						entry.icon = item.path
						entry.stroke =
							typeof item.stroke === 'number' ? item.stroke : 0
					}
					entries.push(entry)
				}
			})
			return entries
		})
	}

	/**
	 * One configured entry, or null when its target is missing on this page.
	 *
	 * @param {object} item The cleaned entry.
	 * @param {Array<object>} row The Files creator per kind.
	 * @param {Array<string>} navigation The app ids in the navigation.
	 * @return {object|null} `{name, icon, run}`.
	 * @spec openspec/changes/header-create-items/specs/workplace-quick-add/spec.md
	 */
	function configuredEntry(item, row, navigation) {
		var label = text(item, 'label')
		if (item.own === true) {
			return ownEntry(label)
		}
		if (typeof item.kind === 'string') {
			return kindEntry(item.kind, label, row)
		}
		if (typeof item.href !== 'string' || !linkable(item.href)) {
			return null
		}
		if (typeof item.app === 'string' && navigation.indexOf(item.app) === -1) {
			return null
		}
		return {
			name: label,
			icon: FILE_ICON,
			run: function () {
				window.location.assign((OC.webroot || '') + item.href)
			},
		}
	}

	/**
	 * The entry that clicks the page's own create button, or null when the
	 * page has none or it has no text.
	 *
	 * @param {string} label The configured label.
	 * @return {object|null} `{name, icon, run}`.
	 * @spec openspec/changes/header-create-items/specs/workplace-quick-add/spec.md
	 */
	function ownEntry(label) {
		var own = document.querySelector(OWN_CREATE)
		var ownText = own
			? String(own.textContent || '')
					.replace(/\s+/g, ' ')
					.trim()
			: ''
		if (own === null || (label === '' && ownText === '')) {
			return null
		}
		return {
			name: label || ownText,
			icon: PLUS_ICON,
			run: function () {
				var target = own.matches('button, a')
					? own
					: own.querySelector('button, a')
				;(target || own).click()
			},
		}
	}

	/**
	 * The entry that creates a file of one kind, or null when this page has
	 * no creator for that kind.
	 *
	 * @param {string} kind The configured kind.
	 * @param {string} label The configured label.
	 * @param {Array<object>} row The Files creator per kind.
	 * @return {object|null} `{name, icon, run}`.
	 * @spec openspec/changes/header-create-items/specs/workplace-quick-add/spec.md
	 */
	function kindEntry(kind, label, row) {
		var found = row.filter(function (entry) {
			return entry.kind.kind === kind
		})[0]
		if (!found) {
			return null
		}
		return {
			name: label,
			icon: found.kind.icon,
			run: function (failed) {
				return createFile(found.creator, failed)
			},
		}
	}

	/**
	 * The entries of Nextcloud's own navigation (`core` / `apps`).
	 *
	 * @return {Array<object>} The entries.
	 * @spec openspec/changes/app-menu-pins-shared-bar/specs/apps-menu-pins/spec.md
	 */
	function navigationEntries() {
		var apps = []
		try {
			apps = OCP.InitialState.loadState('core', 'apps', [])
		} catch (e) {
			apps = []
		}
		var list = Array.isArray(apps) ? apps : Object.values(apps || {})
		return list.filter(Boolean)
	}

	/**
	 * The ids of the apps in the person's navigation.
	 *
	 * @return {Array<string>} The ids.
	 * @spec openspec/changes/header-create-items/specs/workplace-quick-add/spec.md
	 */
	function navigationIds() {
		return navigationEntries()
			.map(function (entry) {
				return entry.id || appIdOfHref(entry.href)
			})
			.filter(Boolean)
	}

	/**
	 * The id of the navigation entry a tile's address belongs to, for an
	 * entry that links to another program and has no `/apps/` segment.
	 *
	 * @param {string} href The tile's address.
	 * @return {string} The entry's id, or the empty string.
	 * @spec openspec/changes/app-menu-pins-shared-bar/specs/apps-menu-pins/spec.md
	 */
	function navigationIdOfHref(href) {
		if (!href) {
			return ''
		}
		var hit = navigationEntries().filter(function (entry) {
			return typeof entry.id === 'string' && entry.href === href
		})[0]
		return hit ? hit.id : ''
	}

	/**
	 * The shared create list when no entries are written: one entry per kind,
	 * each with its kind's icon and the label in the person's language. The
	 * Create row's kinds come first, then the other file kinds, then an
	 * appointment, then creators and actions of no known kind. A creator or a
	 * navigation action of a kind already listed is left out, so three
	 * whiteboard apps make one "New whiteboard". An entry carries its group
	 * (`files`, `schedule`, `other`) so a menu can draw dividers between them.
	 *
	 * @param {Array<object>} list The creators.
	 * @param {object} labels The menu's labels.
	 * @return {Array<object>} `{name, icon, group, run}` entries.
	 * @spec openspec/specs/workplace-quick-add/spec.md
	 */
	function defaultCreate(list, labels) {
		var ordered = preferred(list)
		var row = rowCreators(ordered)
		var seen = []
		var names = []
		var entries = []
		var add = function (entry, kind) {
			var key = String(entry.name).toLowerCase()
			if (
				(kind && seen.indexOf(kind.kind) !== -1)
				|| names.indexOf(key) !== -1
			) {
				return
			}
			if (kind) {
				seen.push(kind.kind)
			}
			names.push(key)
			entries.push(entry)
		}
		row.forEach(function (item) {
			add(
				{
					name:
						text(labels, item.kind.label) || text(item.creator, 'label'),
					icon: item.kind.icon,
					group: 'files',
					run: function (failed) {
						return createFile(item.creator, failed)
					},
				},
				item.kind,
			)
		})
		var others = ordered.filter(function (creator) {
			return !row.some(function (item) {
				return item.creator === creator
			})
		})
		var actions = coreActions()
		var fileEntry = function (creator, kind) {
			return {
				name:
					(kind && text(labels, kind.label))
					|| text(creator, 'actionLabel')
					|| text(creator, 'label'),
				icon: kind ? kind.icon : FILE_ICON,
				group:
					kind && kind.kind === 'event'
						? 'schedule'
						: kind
							? 'files'
							: 'other',
				run: function (failed) {
					return createFile(creator, failed)
				},
			}
		}
		var actionEntry = function (action, kind) {
			return {
				name: (kind && text(labels, kind.label)) || text(action, 'name'),
				icon: kind ? kind.icon : PLUS_ICON,
				group:
					kind && kind.kind === 'event'
						? 'schedule'
						: kind
							? 'files'
							: 'other',
				run: function () {
					runAction(action)
				},
			}
		}
		// The known kinds in their order: file kinds, then the appointment.
		LIST_KINDS.forEach(function (kind) {
			var creator = others.filter(function (candidate) {
				return creatorKind(candidate) === kind
			})[0]
			if (creator) {
				add(fileEntry(creator, kind), kind)
				return
			}
			var action = actions.filter(function (candidate) {
				return actionKind(candidate) === kind
			})[0]
			if (action) {
				add(actionEntry(action, kind), kind)
			}
		})
		others.forEach(function (creator) {
			add(fileEntry(creator, creatorKind(creator)), creatorKind(creator))
		})
		actions.forEach(function (action) {
			add(actionEntry(action, actionKind(action)), actionKind(action))
		})
		var groups = ['files', 'schedule', 'other']
		return entries
			.map(function (entry, index) {
				return { entry: entry, index: index }
			})
			.sort(function (a, b) {
				return (
					groups.indexOf(a.entry.group) - groups.indexOf(b.entry.group)
					|| a.index - b.index
				)
			})
			.map(function (item) {
				return item.entry
			})
	}

	/**
	 * Offer the Create row's actions to the other scripts of the bar (the top
	 * bar's Quick add menu, js/header-create.js), so both list the same things
	 * in the same order: `window.thematiqCreateActions.list()` resolves to
	 * `{name, icon, run}` entries: the row's kinds, the other creators, then
	 * Nextcloud's navigation actions. Shared while the Create button
	 * (`showCreateButton`, read by Quick add as `button`) or the Create row
	 * (`showCreateRow`) is on, so Quick add works without the row; with both
	 * off nothing is shared and the templates API is never asked.
	 * Announced with the `thematiq:create-actions` event.
	 *
	 * @param {object} menu The menu.
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
	 */
	function shareCreateActions(menu) {
		var labels = menu.labels || {}
		var settings = settingsOf(menu)
		var on = text(labels, 'create') !== ''
		if (!on || (!settings.showCreateButton && !settings.showCreateRow)) {
			window.thematiqCreateActions = undefined
			return
		}
		var items = Array.isArray(menu.createItems) ? menu.createItems : []
		window.thematiqCreateActions = {
			button: settings.showCreateButton === true,
			title: text(labels, 'create'),
			failed: text(labels, 'createFailed'),
			list: function () {
				if (items.length > 0) {
					return configuredCreate(items)
				}
				return creators().then(function (list) {
					return defaultCreate(list, labels)
				})
			},
		}
		if (typeof window.CustomEvent === 'function') {
			document.dispatchEvent(new window.CustomEvent('thematiq:create-actions'))
		}
	}

	/**
	 * Mark the popover while the Create row is drawn, so Nextcloud's own
	 * action row (`.app-menu-actions`, drawn from `core/navigationActions`)
	 * steps back: the Create row already offers those actions under More, and
	 * the menu shows one create section. With the row off the mark goes and
	 * Nextcloud's row stays, so no action is lost.
	 *
	 * @param {Element} grid The grid.
	 * @param {boolean} on Whether the Create row is drawn.
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
	 */
	function markCreate(grid, on) {
		var pop = grid.closest('.app-menu__popover')
		if (pop === null) {
			return
		}
		if (on) {
			pop.setAttribute('data-thematiq-create', '')
		} else {
			pop.removeAttribute('data-thematiq-create')
		}
	}

	/**
	 * The Create row above the footer: New document, New spreadsheet, New
	 * presentation and New whiteboard when an installed app offers them, and
	 * More, which unfolds every creator and every Nextcloud navigation action.
	 * Drawn once the creators are known; hidden when there are none, and
	 * never drawn with `showCreateRow` off.
	 *
	 * @param {Element} grid The grid.
	 * @param {object} menu The menu.
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
	 */
	function createRow(grid, menu) {
		var labels = menu.labels || {}
		var off = text(labels, 'create') === '' || !settingsOf(menu).showCreateRow
		var heading = grid.querySelector(
			':scope > [data-thematiq-row="create-title"]',
		)
		if (off) {
			markCreate(grid, false)
			;['create-title', 'create', 'create-more'].forEach(function (key) {
				var el = grid.querySelector(
					':scope > [data-thematiq-row="' + key + '"]',
				)
				if (el !== null) {
					fold(el, true)
				}
			})
			return
		}
		if (heading !== null) {
			markCreate(grid, true)
			fold(heading, false)
			var drawn = grid.querySelector(':scope > [data-thematiq-row="create"]')
			if (drawn !== null) {
				fold(drawn, false)
			}
			return
		}
		creators().then(function (list) {
			if (
				grid.querySelector(':scope > [data-thematiq-row="create-title"]')
				!== null
			) {
				return
			}
			var actions = coreActions()
			var items = rowCreators(list).slice(0, CREATE_MAX)
			if (list.length === 0 && actions.length === 0) {
				return
			}
			var live = function (message) {
				var region = grid.querySelector(
					':scope > [data-thematiq-row="live"]',
				)
				if (region !== null && message !== '') {
					region.textContent = message
				}
			}
			var failed = function () {
				live(text(labels, 'createFailed'))
			}
			markCreate(grid, true)
			var head = row(grid, 'create-title', CREATE_ROW)
			head.className = BLOCK + '__heading ' + BLOCK + '__create-heading'
			var h = document.createElement('h3')
			h.className = BLOCK + '__title'
			h.id = 'thematiq-app-menu-create'
			h.textContent = text(labels, 'create')
			head.appendChild(h)

			var bar = row(grid, 'create', CREATE_ROW + 1)
			bar.className = BLOCK + '__create-row'
			bar.setAttribute('role', 'group')
			bar.setAttribute('aria-labelledby', h.id)
			items.forEach(function (item) {
				var name =
					text(labels, item.kind.label) || text(item.creator, 'label')
				bar.appendChild(
					chip(name, item.kind.icon, function () {
						createFile(item.creator, failed)
					}),
				)
			})

			var more = row(grid, 'create-more', CREATE_ROW + 2)
			more.className = BLOCK + '__create-more'
			more.id = 'thematiq-app-menu-create-more'
			fold(more, true)
			list.forEach(function (creator) {
				more.appendChild(
					chip(
						text(creator, 'actionLabel') || text(creator, 'label'),
						FILE_ICON,
						function () {
							createFile(creator, failed)
						},
					),
				)
			})
			actions.forEach(function (action) {
				more.appendChild(
					chip(
						text(action, 'name'),
						actionKind(action) ? actionKind(action).icon : PLUS_ICON,
						function () {
							runAction(action)
						},
					),
				)
			})
			var moreButton = chip(text(labels, 'more'), MORE_ICON, function () {
				var open = moreButton.getAttribute('aria-expanded') === 'true'
				moreButton.setAttribute('aria-expanded', open ? 'false' : 'true')
				fold(more, open)
			})
			moreButton.setAttribute('aria-expanded', 'false')
			moreButton.setAttribute('aria-controls', more.id)
			bar.appendChild(moreButton)
			createChipTitles(grid, !settingsOf(menu).titles)
		})
	}

	/**
	 * The Create row's chips icon only while titles are off; its More keeps
	 * its text, it is not an app entry (apps-menu-show-titles).
	 *
	 * @param {Element} grid The grid.
	 * @param {boolean} off Whether titles are off.
	 * @return {void}
	 * @spec openspec/specs/apps-menu-settings/spec.md
	 */
	function createChipTitles(grid, off) {
		grid.querySelectorAll(
			':scope > [data-thematiq-row="create"] > .'
				+ BLOCK
				+ '__create:not([aria-controls])',
		).forEach(function (button) {
			var label = button.querySelector('.' + BLOCK + '__create-label')
			iconOnly(button, label ? label.textContent.trim() : '', '', off)
		})
	}

	/**
	 * A tile of the menu's own for every grouped app with an `href` that
	 * Nextcloud draws no tile for (an app without a navigation entry), added
	 * once per grid. It carries the app's id, so its title, description,
	 * glyph and place come from the groups like any tile's.
	 *
	 * @param {Element} grid The grid.
	 * @param {Array<object>} groups The menu's groups.
	 * @return {void}
	 * @spec openspec/changes/app-menu-link-tiles/specs/workplace-layout/spec.md
	 */
	function linkTiles(grid, groups) {
		var drawn = {}
		Array.prototype.forEach.call(
			grid.querySelectorAll(
				':scope > a.app-item:not([data-thematiq-external])',
			),
			function (tile) {
				drawn[appIdOf(tile)] = true
			},
		)
		groups.forEach(function (group) {
			;(group.apps || []).forEach(function (app) {
				if (
					!app
					|| typeof app.id !== 'string'
					|| drawn[app.id]
					|| typeof app.href !== 'string'
					|| !/^\/[A-Za-z0-9_./-]{0,200}$/.test(app.href)
					|| /\/\/|\.\./.test(app.href)
				) {
					return
				}
				drawn[app.id] = true
				var a = document.createElement('a')
				a.className = 'app-item'
				a.setAttribute('data-thematiq-link-tile', app.id)
				a.setAttribute('role', 'menuitem')
				a.setAttribute('tabindex', '-1')
				a.href = app.href
				var circle = document.createElement('span')
				circle.className = 'app-item__circle'
				var label = document.createElement('span')
				label.className = 'app-item__label'
				label.textContent = text(app, 'title') || app.id
				a.appendChild(circle)
				a.appendChild(label)
				grid.appendChild(a)
			})
		})
	}

	/**
	 * The external apps as links of their own, added once per grid. Text and
	 * path data only, never markup.
	 *
	 * @param {Element} grid The grid.
	 * @param {object|undefined} section {title, note, apps: [{key, label, line, url, icon}]}.
	 * @param {object} [menu] The menu: a glyph its `appIcons` give an external
	 *   app's key replaces the app's own icon (app-menu-app-icons).
	 * @return {Array<HTMLAnchorElement>} The links, in the section's order.
	 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md
	 */
	function externalLinks(grid, section, menu) {
		var existing = Array.prototype.slice.call(
			grid.querySelectorAll(':scope > a[data-thematiq-external]'),
		)
		if (existing.length > 0 || !section || !Array.isArray(section.apps)) {
			return existing
		}
		var note = text(section, 'note')
		return section.apps
			.filter(function (app) {
				return (
					text(app, 'label') !== ''
					&& /^[a-z0-9_-]{1,80}$/.test(app.key || '')
					&& /^https?:\/\//i.test(app.url || '')
				)
			})
			.map(function (app) {
				var a = document.createElement('a')
				a.className = 'app-item ' + BLOCK + '__external'
				a.setAttribute('data-thematiq-external', app.key)
				a.setAttribute('role', 'menuitem')
				a.setAttribute('tabindex', '-1')
				a.href = app.url
				a.target = '_blank'
				a.rel = 'noopener noreferrer'
				var circle = document.createElement('span')
				circle.className = 'app-item__circle'
				var svg = document.createElementNS(SVG_NS, 'svg')
				svg.setAttribute('viewBox', '0 0 24 24')
				svg.setAttribute('width', '20')
				svg.setAttribute('height', '20')
				svg.setAttribute('aria-hidden', 'true')
				var own = configuredGlyph(menu, app.key)
				var stroke = own ? own.stroke : app.stroke === true ? 1.75 : 0
				if (stroke) {
					svg.setAttribute('fill', 'none')
					svg.setAttribute('stroke', 'currentColor')
					svg.setAttribute('stroke-width', String(stroke))
					svg.setAttribute('stroke-linecap', 'round')
					svg.setAttribute('stroke-linejoin', 'round')
				} else {
					svg.setAttribute('fill', 'currentColor')
				}
				var d = own ? own.path : app.icon
				if (/^[MmLlHhVvCcSsQqTtAaZz0-9 .,-]+$/.test(d || '')) {
					var path = document.createElementNS(SVG_NS, 'path')
					path.setAttribute('d', d)
					svg.appendChild(path)
				}
				if (
					!own
					&& linkable(app.iconUrl)
					&& !/^https?:/i.test(app.iconUrl)
				) {
					var img = document.createElement('img')
					img.className = BLOCK + '__external-icon'
					img.src = app.iconUrl
					img.alt = ''
					circle.appendChild(img)
				} else {
					circle.appendChild(svg)
				}
				var label = document.createElement('span')
				label.className = 'app-item__label'
				label.textContent = text(app, 'label')
				a.appendChild(circle)
				a.appendChild(label)
				if (text(app, 'line') !== '') {
					var line = document.createElement('span')
					line.className = BLOCK + '__description'
					line.textContent = text(app, 'line')
					a.appendChild(line)
				}
				if (note !== '') {
					var hidden = document.createElement('span')
					hidden.className = 'hidden-visually'
					hidden.textContent = ' (' + note + ')'
					a.appendChild(hidden)
				}
				grid.appendChild(a)
				return a
			})
	}

	/**
	 * Every entry of an open grid: Nextcloud's tiles and the external links,
	 * each with its key and its place in the default order. The outlined
	 * "more apps" tile is not an entry: it becomes the footer's link.
	 *
	 * @param {Element} grid The grid.
	 * @param {object} menu The menu.
	 * @return {{entries: Array<{key: string, el: Element, external: boolean, rank: number}>, manage: (string|null)}} The entries and the manage address.
	 * @spec openspec/specs/apps-menu-order/spec.md
	 */
	function collect(grid, menu) {
		var settings = settingsOf(menu)
		// A payoff without a title reads as a stray line (REQ-TQMT-002).
		var payoff = settings.payoff && settings.titles
		var place = {}
		var groups = Array.isArray(menu.groups) ? menu.groups : []
		var n = 0
		// The first section is the organisation's own work apps; the menu
		// draws them in the brand's wash, every other app in grey.
		groups.forEach(function (group, g) {
			;(group.apps || []).forEach(function (app) {
				if (app && typeof app.id === 'string' && !(app.id in place)) {
					place[app.id] = { rank: n++, app: app, work: g === 0 }
				}
			})
		})

		linkTiles(grid, groups)
		var entries = []
		var seen = {}
		var manage = null
		var tiles = grid.querySelectorAll(
			':scope > a.app-item:not([data-thematiq-external])',
		)
		Array.prototype.forEach.call(tiles, function (tile, i) {
			var circle = tile.querySelector('.app-item__circle')
			var icon = tile.querySelector('img.app-item__icon')
			if (circle !== null && icon !== null && icon.getAttribute('src')) {
				circle.style.setProperty(
					'--thematiq-app-icon',
					'url("' + icon.getAttribute('src').replace(/["\\]/g, '') + '")',
				)
			}
			if (tile.classList.contains('app-item--outlined')) {
				if (manage === null) {
					manage = tile.getAttribute('href')
				}
				tile.setAttribute('data-thematiq-outlined', '')
				tile.style.order = String(FOOTER - 1)
				return
			}
			var id =
				appIdOf(tile)
				|| navigationIdOfHref(tile.getAttribute('href'))
				|| 'tile-' + i
			var key = id
			for (var k = 2; key in seen; k++) {
				key = id + '-' + k
			}
			seen[key] = true
			var spot = place[id]
			// app-menu-app-icons: the configured glyph replaces the app's own icon.
			var configured = configuredIcon(menu, id)
			if (circle !== null && configured !== '') {
				circle.style.setProperty('--thematiq-app-icon', configured)
			}
			var description = spot && payoff ? text(spot.app, 'description') : ''
			var drawn = tile.querySelector('.' + BLOCK + '__description')
			if (!payoff && drawn !== null) {
				drawn.remove()
			}
			if (description !== '' && drawn === null) {
				var span = document.createElement('span')
				span.className = BLOCK + '__description'
				span.setAttribute('aria-hidden', 'true')
				span.textContent = description
				tile.appendChild(span)
			}
			if (spot && spot.work) {
				tile.setAttribute('data-thematiq-work', '')
			} else {
				tile.removeAttribute('data-thematiq-work')
			}
			var label = tile.querySelector('.app-item__label')
			// app-menu-app-title: the configured name replaces the app's own;
			// menu-app-titles: else the block's `appTitles`.
			var title =
				(spot ? text(spot.app, 'title') : '') || configuredTitle(menu, id)
			if (
				title !== ''
				&& label !== null
				&& label.textContent.trim() !== title
			) {
				label.textContent = title
			}
			if (title !== '' && tile.hasAttribute('title')) {
				tile.setAttribute('title', title)
			}
			iconOnly(
				tile,
				label ? label.textContent.trim() : '',
				'',
				!settings.titles,
			)
			entries.push({
				key: key,
				el: tile,
				external: false,
				work: !!(spot && spot.work),
				rank: spot ? spot.rank : 1000 + i,
			})
		})
		var external = []
		if (settings.showExternalApps) {
			external = externalLinks(grid, menu.external, menu)
		} else {
			grid.querySelectorAll(':scope > a[data-thematiq-external]').forEach(
				function (a) {
					fold(a, true)
				},
			)
		}
		if (!payoff) {
			external.forEach(function (a) {
				var line = a.querySelector('.' + BLOCK + '__description')
				if (line !== null) {
					line.remove()
				}
			})
		}
		var note = text(menu.external || {}, 'note')
		external.forEach(function (a) {
			var label = a.querySelector('.app-item__label')
			iconOnly(
				a,
				label ? label.textContent.trim() : '',
				note,
				!settings.titles,
			)
		})
		external.forEach(function (a, i) {
			entries.push({
				key: a.getAttribute('data-thematiq-external'),
				el: a,
				external: true,
				rank: 100000 + i,
			})
		})
		return { entries: entries, manage: manage }
	}

	/**
	 * The entries in the person's order: the stored keys first, in that
	 * order, then every other entry in the default order.
	 *
	 * @param {Array<object>} entries The entries.
	 * @param {Array<string>} order The stored keys.
	 * @return {Array<object>} The entries, sorted.
	 * @spec openspec/specs/apps-menu-order/spec.md#requirement-the-order-is-stored-for-the-person-on-the-server
	 */
	function sorted(entries, order) {
		var index = {}
		;(Array.isArray(order) ? order : []).forEach(function (key, i) {
			if (typeof key === 'string' && !(key in index)) {
				index[key] = i
			}
		})
		var length = Object.keys(index).length
		return entries.slice().sort(function (a, b) {
			var ra = a.key in index ? index[a.key] : length + a.rank
			var rb = b.key in index ? index[b.key] : length + b.rank
			return ra - rb
		})
	}

	/**
	 * Fill a text with `{name}` placeholders.
	 *
	 * @param {string} template The text.
	 * @param {object} values The values.
	 * @return {string} The text.
	 * @spec openspec/specs/apps-menu-order/spec.md#requirement-a-person-orders-the-apps-menu
	 */
	function fill(template, values) {
		return template.replace(/\{(\w+)\}/g, function (all, name) {
			return name in values ? String(values[name]) : all
		})
	}

	/**
	 * The visible name of an entry, for the live region.
	 *
	 * @param {Element} el The entry.
	 * @return {string} The name.
	 * @spec openspec/specs/apps-menu-order/spec.md#requirement-a-person-orders-the-apps-menu
	 */
	function nameOf(el) {
		var named = el.getAttribute('data-thematiq-name')
		if (named) {
			return named
		}
		var label = el.querySelector('.app-item__label')
		return (label ? label.textContent : el.textContent).trim()
	}

	/**
	 * Draw an entry as its icon alone, or as before (apps-menu-show-titles).
	 * Icon only: the name is the entry's `aria-label` (an external app's ends
	 * in its note, "(opens in a new tab)") and the shared tooltip's text; the
	 * drawn name is taken out of the layout and the accessibility tree by the
	 * menu's `data-titles="false"`, so a screen reader reads the name once.
	 * Nextcloud's own tiles are Vue's nodes, so their label is never removed
	 * from the DOM. `data-thematiq-name` keeps the name for nameOf().
	 *
	 * @param {Element} el The entry.
	 * @param {string} name Its name.
	 * @param {string} note A note the accessible name ends in, or ''.
	 * @param {boolean} on Whether titles are off for this menu.
	 * @return {void}
	 * @spec openspec/specs/apps-menu-settings/spec.md
	 */
	function iconOnly(el, name, note, on) {
		if (on && name !== '') {
			el.setAttribute(
				'aria-label',
				note !== '' ? name + ' (' + note + ')' : name,
			)
			el.setAttribute('data-thematiq-name', name)
			el.setAttribute(TIP_TARGET, '')
			return
		}
		if (el.hasAttribute(TIP_TARGET)) {
			el.removeAttribute('aria-label')
			el.removeAttribute('data-thematiq-name')
			el.removeAttribute(TIP_TARGET)
		}
	}

	/**
	 * The one name tooltip of the page (apps-menu-show-titles): `role="tooltip"`,
	 * never referenced with `aria-describedby` (it repeats the accessible
	 * name, which a screen reader would then read twice). It lives on the
	 * body, fixed, so it serves the open menu's entries and the top bar's
	 * pins alike and stays inside the viewport.
	 *
	 * @return {HTMLElement} The tooltip.
	 * @spec openspec/specs/apps-menu-settings/spec.md
	 */
	function tipEl() {
		var el = document.getElementById(TIP)
		if (el === null) {
			el = document.createElement('div')
			el.id = TIP
			el.className = TIP
			el.setAttribute('role', 'tooltip')
			el.hidden = true
			document.body.appendChild(el)
		}
		return el
	}

	/**
	 * The entry or pin a node belongs to, when it shows the name tooltip. A
	 * pin with its name drawn shows it only when the name is cut off, or when
	 * a narrow bar hides the name and draws the pin as its icon.
	 *
	 * @param {EventTarget|null} node The node.
	 * @return {Element|null} The entry or pin.
	 * @spec openspec/specs/apps-menu-settings/spec.md
	 */
	function tipTarget(node) {
		var el =
			node && typeof node.closest === 'function'
				? node.closest('[' + TIP_TARGET + ']')
				: null
		if (el === null) {
			return null
		}
		var drawn = el.querySelector('.' + PINS + '__name')
		if (
			drawn !== null
			&& window.getComputedStyle(drawn).display !== 'none'
			&& drawn.scrollWidth <= drawn.clientWidth
		) {
			return null
		}
		return el
	}

	/**
	 * Show the tooltip for an entry: below it, or above it when below would
	 * leave the viewport, never over the entry and its focus ring.
	 *
	 * @param {Element} target The entry or pin.
	 * @return {void}
	 * @spec openspec/specs/apps-menu-settings/spec.md
	 */
	function showTip(target) {
		var state = window.thematiqAppMenuTip
		clearTimeout(state.timer)
		var name = target.getAttribute('data-thematiq-name') || ''
		if (name === '' || !target.isConnected) {
			return
		}
		var el = tipEl()
		el.textContent = name
		el.hidden = false
		state.target = target
		var box = target.getBoundingClientRect()
		var width = el.offsetWidth
		var height = el.offsetHeight
		var viewWidth = window.innerWidth || document.documentElement.clientWidth
		var viewHeight = window.innerHeight || document.documentElement.clientHeight
		var top = box.bottom + 4
		if (top + height > viewHeight - 4) {
			top = Math.max(4, box.top - height - 4)
		}
		var left = box.left + box.width / 2 - width / 2
		left = Math.max(4, Math.min(left, viewWidth - width - 4))
		el.style.top = Math.round(top) + 'px'
		el.style.left = Math.round(left) + 'px'
	}

	/**
	 * Hide the tooltip and forget its entry.
	 *
	 * @return {void}
	 * @spec openspec/specs/apps-menu-settings/spec.md
	 */
	function hideTip() {
		var state = window.thematiqAppMenuTip
		if (!state) {
			return
		}
		clearTimeout(state.timer)
		state.target = null
		var el = document.getElementById(TIP)
		if (el !== null) {
			el.hidden = true
		}
	}

	/**
	 * Whether a node has keyboard focus as the browser draws it.
	 *
	 * @param {Element} el The node.
	 * @return {boolean} Whether it matches `:focus-visible`.
	 * @spec openspec/specs/apps-menu-settings/spec.md
	 */
	function focusVisible(el) {
		try {
			return el.matches(':focus-visible')
		} catch (e) {
			return true
		}
	}

	/**
	 * Wire the tooltip once per page: it shows 300 ms after the pointer rests
	 * on an icon-only entry or pin and at once on keyboard focus; it stays
	 * while the pointer is on the entry or on the tooltip, or the entry has
	 * focus (WCAG 1.4.13); it hides on leave, on a drag and when its entry is
	 * gone; Escape hides it without moving focus, after a running walkthrough
	 * (whose own Escape handler runs first and stops the key) and before the
	 * menu would close.
	 *
	 * @return {void}
	 * @spec openspec/specs/apps-menu-settings/spec.md
	 */
	function wireTips() {
		var previous = window.thematiqAppMenuTip
		if (previous && previous.off) {
			previous.off()
		}
		var state = { timer: null, target: null, escape: false }
		window.thematiqAppMenuTip = state
		var later = function (fn, delay) {
			clearTimeout(state.timer)
			state.timer = setTimeout(fn, delay)
		}
		var onTip = function (node) {
			var el = document.getElementById(TIP)
			return el !== null && node instanceof Node && el.contains(node)
		}
		var keep = function (node) {
			return (
				onTip(node)
				|| (state.target !== null
					&& node instanceof Node
					&& state.target.contains(node))
			)
		}
		var handlers = {
			mouseover: function (event) {
				if (window.thematiqAppMenuDragging) {
					return
				}
				var target = tipTarget(event.target)
				if (target !== null && target !== state.target) {
					later(function () {
						showTip(target)
					}, TIP_DELAY)
				} else if (target !== null || onTip(event.target)) {
					clearTimeout(state.timer)
				}
			},
			mouseout: function (event) {
				if (
					keep(event.relatedTarget)
					|| (tipTarget(event.target) === null && !onTip(event.target))
				) {
					return
				}
				later(function () {
					if (
						state.target === null
						|| document.activeElement !== state.target
					) {
						hideTip()
					}
				}, TIP_HIDE)
			},
			focusin: function (event) {
				var target = tipTarget(event.target)
				if (target !== null && focusVisible(target)) {
					showTip(target)
				} else if (state.target !== null && target !== state.target) {
					hideTip()
				}
			},
			focusout: function (event) {
				if (
					state.target !== null
					&& event.target === state.target
					&& !keep(event.relatedTarget)
				) {
					hideTip()
				}
			},
			keydown: function (event) {
				var el = document.getElementById(TIP)
				if (event.key !== 'Escape' || el === null || el.hidden) {
					return
				}
				event.preventDefault()
				event.stopImmediatePropagation()
				state.escape = true
				hideTip()
			},
			keyup: function (event) {
				if (event.key === 'Escape' && state.escape) {
					state.escape = false
					event.preventDefault()
					event.stopImmediatePropagation()
				}
			},
			dragstart: hideTip,
		}
		Object.keys(handlers).forEach(function (type) {
			window.addEventListener(type, handlers[type], true)
		})
		state.off = function () {
			Object.keys(handlers).forEach(function (type) {
				window.removeEventListener(type, handlers[type], true)
			})
		}
	}

	/**
	 * Lay one open grid out, and wire it once.
	 *
	 * @param {Element} grid The grid.
	 * @param {object} menu The menu; `menu.order` is updated by a move.
	 * @param {Function} save Saves the order.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-draws-the-apps-menu-of-the-board
	 */
	function arrange(grid, menu, save) {
		grid.setAttribute('data-' + BLOCK, '')
		var labels = menu.labels || {}
		var settings = settingsOf(menu)
		var shown =
			settings.columns * Math.min(settings.rowsAboveFold, settings.rows)
		grid.style.setProperty(
			'--thematiq-app-menu-columns',
			String(settings.columns),
		)
		grid.style.setProperty('--thematiq-app-menu-rows', String(settings.rows))
		grid.setAttribute('data-thematiq-shape', settings.shape)
		grid.setAttribute('data-titles', settings.titles ? 'true' : 'false')
		grid.setAttribute('data-thematiq-icon-size', settings.iconSize)
		grid.setAttribute('data-thematiq-icon-colour', settings.iconColour)
		if (settings.tiles) {
			grid.setAttribute('data-thematiq-tiles', '')
		} else {
			grid.removeAttribute('data-thematiq-tiles')
		}
		var found = collect(grid, menu)
		createChipTitles(grid, !settings.titles)
		var list = sorted(found.entries, menu.order).filter(function (entry) {
			var hidden = settings.hidden.indexOf(entry.key) !== -1
			if (hidden) {
				fold(entry.el, true)
			}
			return !hidden
		})
		// externalOpen: the external apps leave the fold and always sit in
		// their own section, under its heading, after the apps.
		var open = menu.externalOpen === true
		var apart = open
			? list.filter(function (entry) {
					return entry.external
				})
			: []
		if (open) {
			list = list.filter(function (entry) {
				return !entry.external
			})
		}
		var counts = {
			apps: list.filter(function (entry) {
				return !entry.external
			}).length,
			systems: open
				? apart.length
				: list.filter(function (entry) {
						return entry.external
					}).length,
		}
		// folded: these apps always sit behind More, after the rest, so a
		// menu that fits on its rows can still keep apps out of first sight.
		var behind = list.filter(function (entry) {
			return settings.folded.indexOf(entry.key) !== -1
		})
		if (behind.length > 0) {
			list = list
				.filter(function (entry) {
					return behind.indexOf(entry) === -1
				})
				.concat(behind)
			shown = Math.min(shown, list.length - behind.length)
		}
		var expanded = grid.hasAttribute('data-thematiq-expanded')
		var many = list.length > shown
		var rest = list.slice(shown)
		var restApps = rest.filter(function (entry) {
			return !entry.external
		})
		var restExternal = rest.filter(function (entry) {
			return entry.external
		})

		list.slice(0, shown).forEach(function (entry, i) {
			entry.el.style.order = String(100 + i)
			fold(entry.el, false)
		})
		restApps.forEach(function (entry, i) {
			entry.el.style.order = String(1000 + i)
			fold(entry.el, !expanded)
		})
		restExternal.forEach(function (entry, i) {
			entry.el.style.order = String(5000 + i)
			fold(entry.el, !expanded)
		})
		apart.forEach(function (entry, i) {
			entry.el.style.order = String(5000 + i)
			fold(entry.el, false)
		})

		var toggle = grid.querySelector(':scope > [data-thematiq-row="toggle"]')
		if (many && text(labels, 'allApps') !== '') {
			toggle = row(grid, 'toggle', 500)
			toggle.className = BLOCK + '__toggle-row'
			var button = toggle.querySelector('button')
			if (button === null) {
				button = document.createElement('button')
				button.type = 'button'
				button.className = BLOCK + '__toggle'
				button.setAttribute('role', 'menuitem')
				button.setAttribute('tabindex', '-1')
				button.addEventListener('click', function () {
					if (grid.hasAttribute('data-thematiq-expanded')) {
						grid.removeAttribute('data-thematiq-expanded')
					} else {
						grid.setAttribute('data-thematiq-expanded', '')
					}
					arrange(grid, menu, save)
				})
				button.appendChild(icon(''))
				button.appendChild(document.createElement('span'))
				toggle.appendChild(button)
			}
			button.setAttribute('aria-expanded', expanded ? 'true' : 'false')
			button
				.querySelector('path')
				.setAttribute('d', expanded ? CHEVRON_UP : CHEVRON_DOWN)
			var caption = text(labels, expanded ? 'hideApps' : 'allApps')
			var captionEl = button.querySelector('span')
			if (captionEl.textContent !== caption) {
				captionEl.textContent = caption
			}
			fold(toggle, false)
		} else if (toggle !== null) {
			fold(toggle, true)
		}

		var line = row(grid, 'line', 900)
		line.className = BLOCK + '__line'
		fold(line, !(many && expanded))

		var section = menu.external || {}
		var sectionTitle = text(menu, 'externalTitle') || text(section, 'title')
		if ((restExternal.length > 0 || apart.length > 0) && sectionTitle !== '') {
			var heading = row(grid, 'external', 4999)
			heading.className = BLOCK + '__heading'
			if (heading.childElementCount === 0) {
				var h = document.createElement('h2')
				h.className = BLOCK + '__title'
				h.textContent = sectionTitle
				heading.appendChild(h)
				if (text(section, 'note') !== '') {
					var note = document.createElement('span')
					note.className = BLOCK + '__note'
					note.setAttribute('aria-hidden', 'true')
					note.textContent = text(section, 'note')
					heading.appendChild(note)
				}
			}
			fold(heading, !expanded && apart.length === 0)
		} else {
			var old = grid.querySelector(':scope > [data-thematiq-row="external"]')
			if (old !== null) {
				fold(old, true)
			}
		}

		title(grid, labels, menu)
		createRow(grid, menu)
		footer(grid, menu, found.manage, counts)
		panel(grid)
		wire(grid, menu, save)
		hooks(grid, menu)
	}

	/**
	 * The arranged menu holds headings, a status line, a button bar and a footer
	 * as well as the app links, so it is a panel, not a `menu` (a menu may hold
	 * only items: axe aria-required-children). The popover becomes a labelled
	 * dialog and the links and buttons in it are plain ones: a `menuitem` needs
	 * a `menu` parent (aria-required-parent), and the arranged panel has none.
	 *
	 * @param {Element} grid The grid.
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function panel(grid) {
		var pop = grid.closest('.app-menu__popover')
		if (pop === null || pop.getAttribute('role') !== 'menu') {
			return
		}
		pop.setAttribute('role', 'dialog')
		var heading = grid.querySelector('#thematiq-app-menu-title')
		if (heading !== null) {
			pop.setAttribute('aria-labelledby', heading.id)
		} else if (!pop.hasAttribute('aria-label')) {
			pop.setAttribute('aria-label', 'Apps')
		}
		grid.setAttribute('role', 'group')
		if (heading !== null) {
			grid.setAttribute('aria-labelledby', heading.id)
		}
		var items = pop.querySelectorAll('[role="menuitem"]')
		for (var i = 0; i < items.length; i++) {
			items[i].removeAttribute('role')
		}
	}

	/**
	 * The footer: the hints and the "manage apps" link, and the live region.
	 *
	 * @param {Element} grid The grid.
	 * @param {object} menu The menu.
	 * @param {string|null} manage The address of Nextcloud's outlined tile.
	 * @param {{apps: number, systems: number}} counts The entries shown.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-draws-the-apps-menu-of-the-board
	 * @spec openspec/changes/apps-menu-board-options/specs/workplace-layout/spec.md#requirement-a-token-set-may-shape-the-apps-menus-sections-and-footer
	 */
	function footer(grid, menu, manage, counts) {
		var labels = menu.labels || {}
		var live = row(grid, 'live', FOOTER + 1)
		if (!live.hasAttribute('aria-live')) {
			live.className = 'hidden-visually'
			live.setAttribute('role', 'status')
			live.setAttribute('aria-live', 'polite')
		}
		var count = text(menu, 'count')
		var drawn = grid.querySelector(':scope > [data-thematiq-row="footer"]')
		if (drawn !== null) {
			countOf(drawn, count, counts)
			return
		}
		var lines = footerHints(menu, labels)
		var label = text(menu, 'manageLabel')
		if (
			lines.length === 0
			&& count === ''
			&& !(label !== '' && linkable(manage))
		) {
			return
		}
		var el = row(grid, 'footer', FOOTER)
		el.className = BLOCK + '__footer'
		if (lines.length > 0) {
			var hints = document.createElement('span')
			hints.className = BLOCK + '__hint'
			lines.forEach(function (value) {
				var span = document.createElement('span')
				span.textContent = value
				hints.appendChild(span)
			})
			el.appendChild(hints)
		}
		footerManage(el, grid, menu, manage)
		countOf(el, count, counts)
	}

	/**
	 * The hint lines the footer shows: none when the hint sits beside the
	 * title, else the drag and keyboard hints, else the set's own hint.
	 *
	 * @param {object} menu The menu.
	 * @param {object} labels The texts.
	 * @return {Array<string>} The non-empty lines.
	 * @spec openspec/changes/apps-menu-board-options/specs/workplace-layout/spec.md#requirement-a-token-set-may-shape-the-apps-menus-sections-and-footer
	 */
	function footerHints(menu, labels) {
		if (hintAtTitle(menu)) {
			return []
		}
		var lines = [text(labels, 'dragHint'), text(labels, 'moveHint')].filter(
			Boolean,
		)
		if (lines.length === 0 && text(menu, 'hint') !== '') {
			lines = [text(menu, 'hint')]
		}
		return lines
	}

	/**
	 * Add the settings button, or else the manage link, to the footer.
	 *
	 * @param {Element} el The footer row.
	 * @param {Element} grid The grid.
	 * @param {object} menu The menu.
	 * @param {string} manage The manage link.
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-apps-menu-has-a-title-and-a-chevron-on-its-toggle
	 */
	function footerManage(el, grid, menu, manage) {
		var labels = menu.labels || {}
		var dialog = window.ThematiqMenuSettingsDialog
		var label = text(menu, 'manageLabel')
		if (
			dialog
			&& typeof dialog.open === 'function'
			&& text(labels, 'menuSettings') !== ''
		) {
			var gear = document.createElement('button')
			gear.type = 'button'
			gear.className = BLOCK + '__settings'
			gear.setAttribute('aria-haspopup', 'dialog')
			gear.appendChild(icon(COG))
			gear.appendChild(
				document.createTextNode(
					text(menu, 'settingsLabel') || text(labels, 'menuSettings'),
				),
			)
			gear.addEventListener('click', function () {
				dialog.open({
					menu: menu,
					entries: dialogEntries(grid, menu),
					opener: gear,
				})
			})
			el.appendChild(gear)
			grid.setAttribute('data-thematiq-app-menu-manage', '')
		} else if (label !== '' && linkable(manage)) {
			var a = document.createElement('a')
			a.className = BLOCK + '__manage'
			a.href = manage
			a.textContent = label
			el.appendChild(a)
			grid.setAttribute('data-thematiq-app-menu-manage', '')
		}
	}

	/**
	 * The footer's count (the set's `count`, `{apps}` and `{systems}` filled
	 * in with the entries shown), kept current on every arrangement.
	 *
	 * @param {Element} el The footer.
	 * @param {string} template The set's count text, or empty for none.
	 * @param {{apps: number, systems: number}} counts The entries shown.
	 * @spec openspec/changes/apps-menu-board-options/specs/workplace-layout/spec.md#requirement-a-token-set-may-shape-the-apps-menus-sections-and-footer
	 */
	function countOf(el, template, counts) {
		var span = el.querySelector(':scope > .' + BLOCK + '__count')
		if (template === '' || !counts) {
			if (span !== null) {
				span.remove()
			}
			return
		}
		if (span === null) {
			span = document.createElement('span')
			span.className = BLOCK + '__count'
			el.appendChild(span)
		}
		var value = fill(template, counts)
		if (span.textContent !== value) {
			span.textContent = value
		}
	}

	/**
	 * What the Menu settings dialog lists: every entry of the grid, hidden
	 * ones too, with its name, icon, second line and place in the default
	 * order.
	 *
	 * @param {Element} grid The grid.
	 * @param {object} menu The menu.
	 * @return {Array<object>} {key, name, icon, description, rank, external}.
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-menu-settings-dialog
	 */
	function dialogEntries(grid, menu) {
		var descriptions = {}
		;(Array.isArray(menu.groups) ? menu.groups : []).forEach(function (group) {
			;(group.apps || []).forEach(function (app) {
				if (app && typeof app.id === 'string') {
					descriptions[app.id] = text(app, 'description')
				}
			})
		})
		return sorted(collect(grid, menu).entries, menu.order).map(function (entry) {
			var img = entry.el.querySelector('img.app-item__icon')
			return {
				key: entry.key,
				name: nameOf(entry.el),
				icon: img ? img.getAttribute('src') || '' : '',
				description: descriptions[entry.key] || '',
				rank: entry.rank,
				external: entry.external,
				work: entry.work === true,
			}
		})
	}

	/**
	 * The entries and the toggle a person can reach now, in screen order.
	 *
	 * @param {Element} grid The grid.
	 * @return {Array<Element>} The elements.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-draws-the-apps-menu-of-the-board
	 */
	function reachable(grid) {
		var els = Array.prototype.slice.call(
			grid.querySelectorAll(
				':scope > a.app-item:not([data-thematiq-outlined]), :scope > [data-thematiq-row="toggle"] > button',
			),
		)
		return els
			.filter(function (el) {
				var holder = el.tagName === 'BUTTON' ? el.parentNode : el
				return !holder.hasAttribute('data-thematiq-folded')
			})
			.map(function (el, i) {
				var holder = el.tagName === 'BUTTON' ? el.parentNode : el
				return { el: el, order: Number(holder.style.order) || 0, i: i }
			})
			.sort(function (a, b) {
				return a.order - b.order || a.i - b.i
			})
			.map(function (item) {
				return item.el
			})
	}

	/**
	 * Move focus to an element and make it the grid's one tab stop.
	 *
	 * @param {Element} grid The grid.
	 * @param {Element} el The element.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-draws-the-apps-menu-of-the-board
	 */
	function focusOn(grid, el) {
		reachable(grid).forEach(function (other) {
			other.setAttribute('tabindex', other === el ? '0' : '-1')
		})
		el.focus()
	}

	/**
	 * Move an entry to a new place in the person's order, lay the grid out
	 * again and save.
	 *
	 * @param {Element} grid The grid.
	 * @param {object} menu The menu.
	 * @param {Function} save Saves the order.
	 * @param {string} key The entry's key.
	 * @param {number} to Its new place, from 0.
	 * @return {Array<string>} The new order.
	 * @spec openspec/specs/apps-menu-order/spec.md#requirement-a-person-orders-the-apps-menu
	 */
	function move(grid, menu, save, key, to) {
		var keys = sorted(collect(grid, menu).entries, menu.order).map(
			function (entry) {
				return entry.key
			},
		)
		var from = keys.indexOf(key)
		if (from === -1) {
			return keys
		}
		keys.splice(from, 1)
		keys.splice(Math.max(0, Math.min(to, keys.length)), 0, key)
		menu.order = keys
		arrange(grid, menu, save)
		save(keys)
		return keys
	}

	/**
	 * The key of an entry element.
	 *
	 * @param {Element} el The entry.
	 * @param {object} menu The menu.
	 * @param {Element} grid The grid.
	 * @return {string} The key, or the empty string.
	 * @spec openspec/specs/apps-menu-order/spec.md#requirement-a-person-orders-the-apps-menu
	 */
	function keyOf(el, menu, grid) {
		var hit = collect(grid, menu).entries.filter(function (entry) {
			return entry.el === el
		})[0]
		return hit ? hit.key : ''
	}

	/**
	 * The entry an event happened on, if any.
	 *
	 * @param {Element} grid The grid.
	 * @param {EventTarget} target The target.
	 * @return {Element|null} The entry.
	 * @spec openspec/specs/apps-menu-order/spec.md#requirement-a-person-orders-the-apps-menu
	 */
	function entryAt(grid, target) {
		var el = target && target.closest ? target.closest('a.app-item') : null
		return el !== null
			&& el.parentNode === grid
			&& !el.hasAttribute('data-thematiq-outlined')
			? el
			: null
	}

	/**
	 * The keyboard and the pointer on one grid, wired once.
	 *
	 * @param {Element} grid The grid.
	 * @param {object} menu The menu.
	 * @param {Function} save Saves the order.
	 * @spec openspec/specs/apps-menu-order/spec.md#requirement-a-person-orders-the-apps-menu
	 */
	function wire(grid, menu, save) {
		if (grid.thematiqWired) {
			return
		}
		grid.thematiqWired = true
		var labels = menu.labels || {}

		grid.addEventListener(
			'keydown',
			function (event) {
				var els = reachable(grid)
				var index = els.indexOf(document.activeElement)
				if (index === -1 || event.ctrlKey || event.metaKey) {
					return
				}
				var current = els[index]
				if (
					event.altKey
					&& !event.shiftKey
					&& (event.code === 'KeyP'
						|| String(event.key).toLowerCase() === 'p')
				) {
					event.preventDefault()
					event.stopImmediatePropagation()
					var pinKey =
						current.tagName === 'A' ? keyOf(current, menu, grid) : ''
					if (pinKey !== '' && menu.pinBar) {
						menu.pinBar.toggle(pinKey, nameOf(current))
					}
					return
				}
				var earlier = event.key === 'ArrowUp' || event.key === 'ArrowLeft'
				var later = event.key === 'ArrowDown' || event.key === 'ArrowRight'
				if (event.altKey && !event.shiftKey && (earlier || later)) {
					event.preventDefault()
					event.stopImmediatePropagation()
					var key =
						current.tagName === 'A' ? keyOf(current, menu, grid) : ''
					if (key === '') {
						return
					}
					var keys = sorted(collect(grid, menu).entries, menu.order).map(
						function (entry) {
							return entry.key
						},
					)
					var at = keys.indexOf(key) + (earlier ? -1 : 1)
					if (at < 0 || at >= keys.length) {
						return
					}
					keys = move(grid, menu, save, key, at)
					var live = grid.querySelector(
						':scope > [data-thematiq-row="live"]',
					)
					if (live !== null && text(labels, 'moved') !== '') {
						live.textContent = fill(text(labels, 'moved'), {
							app: nameOf(current),
							place: keys.indexOf(key) + 1,
							total: keys.length,
						})
					}
					focusOn(grid, current)
					return
				}
				if (event.altKey || event.shiftKey) {
					return
				}
				var next = -1
				if (later) {
					next = Math.min(index + 1, els.length - 1)
				} else if (earlier) {
					next = Math.max(index - 1, 0)
				} else if (event.key === 'Home') {
					next = 0
				} else if (event.key === 'End') {
					next = els.length - 1
				} else if (event.key === 'Enter' || event.key === ' ') {
					event.preventDefault()
					event.stopImmediatePropagation()
					current.click()
					return
				} else {
					return
				}
				event.preventDefault()
				event.stopImmediatePropagation()
				focusOn(grid, els[next])
			},
			true,
		)

		var drag = null
		var swallowUntil = 0
		grid.addEventListener('dragstart', function (event) {
			event.preventDefault()
		})
		grid.addEventListener(
			'click',
			function (event) {
				if (Date.now() < swallowUntil) {
					event.preventDefault()
					event.stopImmediatePropagation()
				}
			},
			true,
		)
		grid.addEventListener('pointerdown', function (event) {
			var el = entryAt(grid, event.target)
			if (el !== null && event.button === 0) {
				drag = { el: el, x: event.clientX, y: event.clientY, moved: false }
			}
		})
		// Whether the pointer has moved far enough to be a drag; marks the drag
		// as started the first time it has.
		var dragging = function (event) {
			if (drag.moved) {
				return true
			}
			if (
				Math.abs(event.clientX - drag.x) + Math.abs(event.clientY - drag.y)
				< DRAG_START
			) {
				return false
			}
			drag.moved = true
			drag.el.setAttribute('data-thematiq-dragging', '')
			window.thematiqAppMenuDragging = true
			hideTip()
			return true
		}
		// The pin bar's slot and ghost while the drag is over it.
		var showPinTarget = function (bar, event) {
			var dragKey = keyOf(drag.el, menu, grid)
			var overFull = drag.overBar && !bar.has(dragKey) && bar.full()
			var pinnable = drag.overBar && !bar.has(dragKey) && !overFull
			bar.slot(pinnable)
			bar.ghost(
				pinnable || overFull ? resolvePin(menu, dragKey) : null,
				event.clientX,
				event.clientY,
				overFull ? bar.fullText() : '',
			)
		}
		// The grid entry under the pointer, other than the one being dragged.
		var entryUnder = function (event) {
			var under = document.elementsFromPoint
				? document.elementsFromPoint(event.clientX, event.clientY)
				: []
			return under
				.map(function (node) {
					return entryAt(grid, node)
				})
				.filter(function (node) {
					return node !== null && node !== drag.el
				})[0]
		}
		// Put the dragged entry before or after the one under the pointer.
		var moveBeside = function (over, event) {
			var keys = sorted(collect(grid, menu).entries, menu.order).map(
				function (entry) {
					return entry.key
				},
			)
			var key = keyOf(drag.el, menu, grid)
			var target = keyOf(over, menu, grid)
			var box = over.getBoundingClientRect()
			var after = event.clientX >= box.left + box.width / 2
			keys.splice(keys.indexOf(key), 1)
			var at = keys.indexOf(target) + (after ? 1 : 0)
			keys.splice(at, 0, key)
			menu.order = keys
			arrange(grid, menu, save)
		}
		var onMove = function (event) {
			if (drag === null || !dragging(event)) {
				return
			}
			var bar = menu.pinBar
			drag.overBar = !!bar && bar.over(event.clientX, event.clientY)
			if (bar) {
				showPinTarget(bar, event)
			}
			if (drag.overBar) {
				return
			}
			var over = entryUnder(event)
			if (over) {
				moveBeside(over, event)
			}
		}
		var onEnd = function () {
			if (drag === null) {
				return
			}
			var done = drag
			drag = null
			if (!done.moved) {
				return
			}
			done.el.removeAttribute('data-thematiq-dragging')
			window.thematiqAppMenuDragging = false
			swallowUntil = Date.now() + 300
			save(menu.order)
			if (menu.pinBar) {
				menu.pinBar.slot(false)
				menu.pinBar.ghost(null)
				var dropKey = keyOf(done.el, menu, grid)
				if (
					done.overBar
					&& !menu.pinBar.has(dropKey)
					&& !menu.pinBar.full()
				) {
					menu.pinBar.toggle(dropKey, nameOf(done.el))
				}
			}
		}
		document.addEventListener('pointermove', onMove)
		document.addEventListener('pointerup', onEnd)
		document.addEventListener('pointercancel', onEnd)
	}

	/**
	 * The app id in a Nextcloud address: the segment after `/apps/`.
	 *
	 * @param {string} href The address.
	 * @return {string} The id, or the empty string.
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-a-person-pins-apps-to-the-top-bar
	 */
	function appIdOfHref(href) {
		var match = /\/apps\/([a-z0-9_]+)/.exec(href || '')
		return match ? match[1] : ''
	}

	/**
	 * The name a set or an administrator gave an app in `app_menu` groups
	 * (`title`), else in `app_titles`, shown instead of the app's own in the
	 * menu and the top bar.
	 *
	 * @param {object} menu The menu.
	 * @param {string} key The app id.
	 * @return {string} The configured name, or the empty string.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function configuredTitle(menu, key) {
		var groups = Array.isArray(menu.groups) ? menu.groups : []
		for (var g = 0; g < groups.length; g++) {
			var apps = Array.isArray(groups[g].apps) ? groups[g].apps : []
			for (var a = 0; a < apps.length; a++) {
				if (apps[a] && apps[a].id === key) {
					return text(apps[a], 'title')
				}
			}
		}
		// `appTitles` (menu-app-titles): a name without grouping the menu.
		return menu && menu.appTitles && typeof menu.appTitles === 'object'
			? text(menu.appTitles, key)
			: ''
	}

	/**
	 * The configured glyph of an app or an external app (`appIcons`,
	 * app-menu-app-icons): its path and stroke width (0 for a filled glyph), or
	 * null when the menu gives it none.
	 *
	 * @param {object} [menu] The menu.
	 * @param {string} key The app's id or the external app's key.
	 * @return {{path: string, stroke: number}|null} The glyph.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-give-an-app-its-own-icon-in-the-apps-menu
	 */
	function configuredGlyph(menu, key) {
		var icons =
			menu && menu.appIcons && typeof menu.appIcons === 'object'
				? menu.appIcons
				: {}
		var entry =
			typeof key === 'string'
			&& Object.prototype.hasOwnProperty.call(icons, key)
				? icons[key]
				: null
		if (
			!entry
			|| typeof entry.path !== 'string'
			|| !/^[MmLlHhVvCcSsQqTtAaZz0-9 .,-]+$/.test(entry.path)
		) {
			return null
		}
		return {
			path: entry.path,
			stroke:
				typeof entry.stroke === 'number'
				&& entry.stroke > 0
				&& entry.stroke <= 4
					? entry.stroke
					: 0,
		}
	}

	/**
	 * The configured glyph of an app (`appIcons`, app-menu-app-icons) as a
	 * mask image: a 24px path, outlined at its stroke width or filled without
	 * one; '' when the app has none.
	 *
	 * @param {object} menu The menu.
	 * @param {string} key The app's id.
	 * @return {string} A CSS url() value, or ''.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-give-an-app-its-own-icon-in-the-apps-menu
	 */
	function configuredIcon(menu, key) {
		var own = configuredGlyph(menu, key)
		if (!own) {
			return ''
		}
		var stroke = own.stroke
		var paint = stroke
			? "fill='none' stroke='black' stroke-width='"
				+ stroke
				+ "' stroke-linecap='round' stroke-linejoin='round'"
			: "fill='black'"
		var svg =
			"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' "
			+ paint
			+ "><path d='"
			+ own.path
			+ "'/></svg>"
		return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'
	}

	/**
	 * Whether the open app's pin loses its current mark: only on a page that
	 * names itself (`data-page-name` on the root, LaunchPad: a dashboard
	 * opened by its address) and only when the sheets ask for it with
	 * `--thematiq-pin-current-on-named-page: none`. That page is not the
	 * app's start page the pin leads to. On every page when the sheets set
	 * `--thematiq-pin-current: none` (pin-current-switch). Every other set
	 * keeps the mark.
	 *
	 * @param {HTMLElement} el The pin row.
	 * @return {boolean} True when the pin is drawn as not current.
	 * @spec openspec/changes/named-page-chrome/specs/workplace-layout/spec.md
	 */
	function namedPageHidesCurrent(el) {
		var name = document.documentElement.getAttribute('data-page-name')
		var named = typeof name === 'string' && name.trim() !== ''
		// The two properties come from the set's sheets only, which the
		// server links in the head before this script runs, so they are read
		// once per pin row and page name. The scan runs on every change under
		// body; reading the computed style each time made Chrome recalculate
		// the page's style after every change while a page loads (Files:
		// about 340 ms per load). Not keyed on document.styleSheets: Files
		// keeps adding its own chunk sheets while it loads.
		var key = named ? name : ''
		var cached = el.thematiqPinCurrent
		if (!cached || cached.key !== key) {
			var style = window.getComputedStyle(el)
			cached = {
				key: key,
				current: style.getPropertyValue('--thematiq-pin-current').trim(),
				onNamed: style
					.getPropertyValue('--thematiq-pin-current-on-named-page')
					.trim(),
			}
			el.thematiqPinCurrent = cached
		}
		// pin-current-switch: a set whose boards never mark the open app in
		// the bar turns the mark off on every page. Unset, the mark stays.
		if (cached.current === 'none') {
			return true
		}
		return named && cached.onNamed === 'none'
	}

	/**
	 * What the pin row was drawn for: the pinned keys, and whether a page
	 * that names itself took the current mark away, so the row is drawn
	 * again when either changes (a single-page app moves between its start
	 * page and a dashboard without a reload).
	 *
	 * @param {object} menu The menu state.
	 * @param {HTMLElement} el The pin row.
	 * @return {string} The signature.
	 * @spec openspec/changes/named-page-chrome/specs/workplace-layout/spec.md
	 */
	function pinsSignature(menu, el) {
		return menu.pins.join(',') + (namedPageHidesCurrent(el) ? '|named' : '')
	}

	/**
	 * Mark the top bar when it holds pinned apps (`data-thematiq-pinned`)
	 * and when they carry their names (`data-thematiq-pins-titled`), so the
	 * header sheets select `#header[data-thematiq-pinned]` instead of
	 * `#header:has(.thematiq-app-pins__pin)`. That `:has()` made every style
	 * recalculation of the page about three times as expensive (Files: about
	 * 650 ms per load on the sandbox reference stack).
	 *
	 * @param {HTMLElement} el The pin row.
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-lays-the-bar-out-as-dqkop
	 */
	function markHeader(el) {
		var header = el.closest('#header')
		if (header === null) {
			return
		}
		var pins = el.querySelectorAll(':scope > .' + PINS + '__pin')
		var titled = el.querySelector(
			':scope > .' + PINS + '__pin[data-thematiq-titled]',
		)
		header.toggleAttribute('data-thematiq-pinned', pins.length > 0)
		header.toggleAttribute('data-thematiq-pins-titled', titled !== null)
	}

	/**
	 * What the top bar needs to draw a pinned entry: Nextcloud's own app
	 * (`core/apps`, under its configured name when it has one) or an external
	 * app of the menu.
	 *
	 * @param {object} menu The menu.
	 * @param {string} key The entry's key.
	 * @return {object|null} {key, name, href, iconUrl?, mask?, path?, external, active}.
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-a-person-pins-apps-to-the-top-bar
	 */
	function resolvePin(menu, key) {
		return (
			navigationPin(menu, key)
			|| externalPin(menu, key)
			|| linkTilePin(menu, key)
		)
	}

	/**
	 * A pinned entry for one of Nextcloud's own apps, or null.
	 *
	 * @param {object} menu The menu.
	 * @param {string} key The entry's key.
	 * @return {object|null} The pin, or null when no linkable app has that key.
	 */
	function navigationPin(menu, key) {
		var app = navigationEntries().filter(function (entry) {
			return entry.id === key || appIdOfHref(entry.href) === key
		})[0]
		if (!app || !linkable(app.href) || text(app, 'name') === '') {
			return null
		}
		return {
			key: key,
			name: configuredTitle(menu, key) || text(app, 'name'),
			href: app.href,
			iconUrl: typeof app.icon === 'string' ? app.icon : '',
			mask: configuredIcon(menu, key),
			external: false,
			active: app.active === true,
		}
	}

	/**
	 * The menu's external app with a key, or null.
	 *
	 * @param {object} menu The menu.
	 * @param {string} key The entry's key.
	 * @return {object|null} The external app.
	 */
	function externalApp(menu, key) {
		if (!menu.external || !Array.isArray(menu.external.apps)) {
			return null
		}
		return (
			menu.external.apps.filter(function (entry) {
				return entry && entry.key === key
			})[0] || null
		)
	}

	/**
	 * A pinned entry for an external app of the menu, or null.
	 *
	 * @param {object} menu The menu.
	 * @param {string} key The entry's key.
	 * @return {object|null} The pin, or null when no usable external app has that key.
	 */
	function externalPin(menu, key) {
		var external = externalApp(menu, key)
		if (
			!external
			|| !/^https?:\/\//i.test(external.url || '')
			|| text(external, 'label') === ''
		) {
			return null
		}
		return {
			key: key,
			name: text(external, 'label'),
			href: external.url,
			mask: configuredIcon(menu, key),
			path: /^[MmLlHhVvCcSsQqTtAaZz0-9 .,-]+$/.test(external.icon || '')
				? external.icon
				: '',
			external: true,
			active: false,
		}
	}

	/**
	 * A pinned entry for a grouped app drawn as a link tile, or null.
	 *
	 * @param {object} menu The menu.
	 * @param {string} key The entry's key.
	 * @return {object|null} The pin.
	 */
	function linkTilePin(menu, key) {
		var link = linkTileApp(menu, key)
		if (link === null) {
			return null
		}
		return {
			key: key,
			name: text(link, 'title') || key,
			href: ((window.OC && window.OC.webroot) || '') + link.href,
			mask: configuredIcon(menu, key),
			external: false,
			active: false,
		}
	}

	/**
	 * The grouped app a link tile is drawn for (an app of the menu's groups
	 * with a local `href` and no navigation entry), so it can be pinned like
	 * any app. The same address rule as linkTiles.
	 *
	 * @param {object} menu The menu.
	 * @param {string} key The app's id.
	 * @return {object|null} The grouped app, or null.
	 * @spec openspec/changes/pin-link-tiles/specs/apps-menu-pins/spec.md
	 */
	function linkTileApp(menu, key) {
		var groups = Array.isArray(menu.groups) ? menu.groups : []
		for (var g = 0; g < groups.length; g++) {
			var apps = Array.isArray(groups[g].apps) ? groups[g].apps : []
			for (var a = 0; a < apps.length; a++) {
				var app = apps[a]
				if (
					app
					&& app.id === key
					&& typeof app.href === 'string'
					&& /^\/[A-Za-z0-9_./-]{0,200}$/.test(app.href)
					&& !/\/\/|\.\./.test(app.href)
				) {
					return app
				}
			}
		}
		return null
	}

	/**
	 * The circle of a pinned entry or of the dragged chip: the app's icon as a
	 * mask in the text colour, or an external app's path.
	 *
	 * @param {object} info The resolved entry.
	 * @return {HTMLElement} The circle.
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-a-person-pins-apps-to-the-top-bar
	 */
	function pinIcon(info) {
		var circle = document.createElement('span')
		circle.className = PINS + '__icon'
		circle.setAttribute('aria-hidden', 'true')
		if (info.mask) {
			circle.style.setProperty('--thematiq-app-icon', info.mask)
		} else if (info.iconUrl) {
			circle.style.setProperty(
				'--thematiq-app-icon',
				'url("' + info.iconUrl.replace(/["\\]/g, '') + '")',
			)
		} else if (info.path) {
			circle.appendChild(icon(info.path))
		}
		return circle
	}

	/**
	 * The pinned apps in the top bar, next to the grid button, and everything
	 * that pins or unpins: dragging an app onto the bar, dragging a pin off
	 * it, and Alt+P. The pins are saved on the server for the person.
	 *
	 * @param {object} menu The menu; `menu.pins` holds the keys.
	 * @return {object} The bar's operations.
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-a-person-pins-apps-to-the-top-bar
	 */
	function pinBar(menu) {
		var labels = menu.labels || {}
		var timer = null
		var changes = 0
		var ghost = null
		var drop = null
		var dropHint = null
		menu.pins = Array.isArray(menu.pins)
			? menu.pins
					.filter(function (key) {
						return typeof key === 'string'
					})
					.slice(0, PINS_MAX)
			: []

		var liveRegion = function () {
			var live = document.getElementById(PINS + '-live')
			if (live === null) {
				live = document.createElement('div')
				live.id = PINS + '-live'
				live.className = 'hidden-visually'
				live.setAttribute('role', 'status')
				live.setAttribute('aria-live', 'polite')
				document.body.appendChild(live)
			}
			return live
		}
		var announce = function (message) {
			if (message !== '') {
				liveRegion().textContent = message
			}
		}
		var persist = function () {
			if (
				typeof OC === 'undefined'
				|| typeof OC.generateUrl !== 'function'
				|| typeof fetch !== 'function'
			) {
				return
			}
			clearTimeout(timer)
			changes++
			timer = setTimeout(function () {
				timer = null
				var now = changes
				var failed = function () {
					announce(text(labels, 'pinSaveFailed'))
				}
				fetch(OC.generateUrl('/apps/thematiq/app-menu/pins'), {
					method: 'POST',
					headers: {
						requesttoken: OC.requestToken,
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({ pins: menu.pins }),
				})
					.then(function (res) {
						if (!res.ok) {
							failed()
						} else if (menu.pinsShared === true) {
							return res.json().then(function (answer) {
								adopt(answer, now)
							})
						}
					})
					.catch(failed)
			}, SAVE_DELAY)
		}
		// Pins that came from the person's bar in OpenProject, unless the
		// person changed the pins here meanwhile.
		var adopt = function (answer, now) {
			var pins = answer ? answer.pins : null
			if (
				!Array.isArray(pins)
				|| now !== changes
				|| pins.join() === menu.pins.join()
			) {
				return
			}
			menu.pins = pins.slice(0, PINS_MAX)
			bar.render()
		}
		var fetchShared = function () {
			if (
				menu.pinsShared !== true
				|| timer !== null
				|| document.visibilityState === 'hidden'
				|| typeof OC === 'undefined'
				|| typeof fetch !== 'function'
			) {
				return
			}
			var now = changes
			fetch(OC.generateUrl('/apps/thematiq/app-menu/pins/sync'), {
				method: 'POST',
				headers: {
					requesttoken: OC.requestToken,
					'Content-Type': 'application/json',
				},
				body: '{}',
			})
				.then(function (res) {
					return res.ok ? res.json() : null
				})
				.then(function (answer) {
					adopt(answer, now)
				})
				.catch(function () {
					// The pins stay as they are; the next page asks again.
				})
		}
		var anchor = function () {
			return document.querySelector(
				'#header .app-menu, .header-start .app-menu',
			)
		}
		var nav = function () {
			var el = document.querySelector('nav.' + PINS)
			var after = anchor()
			if (after === null || !after.parentNode) {
				return el
			}
			if (el === null) {
				el = document.createElement('nav')
				el.className = PINS
				el.setAttribute(
					'aria-label',
					text(labels, 'pinned') || 'Pinned apps',
				)
			}
			if (after.nextSibling !== el) {
				after.parentNode.insertBefore(el, after.nextSibling)
			}
			return el
		}

		var bar = {
			has: function (key) {
				return menu.pins.indexOf(key) !== -1
			},
			fetchShared: fetchShared,
			nav: nav,
			announce: announce,
			ensure: function () {
				var el = nav()
				if (
					el !== null
					&& el.getAttribute('data-thematiq-pins')
						!== pinsSignature(menu, el)
				) {
					bar.render()
				}
			},
			render: function () {
				var el = nav()
				if (el === null) {
					return
				}
				var focused = document.activeElement
				var focusKey =
					focused && focused.parentNode === el
						? focused.getAttribute('data-thematiq-pin')
						: null
				Array.prototype.slice
					.call(el.querySelectorAll(':scope > a'))
					.forEach(function (a) {
						a.remove()
					})
				menu.pins.forEach(function (key) {
					var info = resolvePin(menu, key)
					if (info === null) {
						return
					}
					var a = document.createElement('a')
					a.className = PINS + '__pin'
					a.href = info.href
					a.setAttribute('data-thematiq-pin', key)
					a.setAttribute('aria-label', info.name)
					// apps-menu-show-titles: the name next to the icon with
					// topBarTitles on (the tooltip only when it is cut off),
					// else the shared tooltip under the pin.
					a.setAttribute('data-thematiq-name', info.name)
					a.setAttribute(TIP_TARGET, '')
					if (info.external) {
						a.target = '_blank'
						a.rel = 'noopener noreferrer'
					}
					if (info.active && !namedPageHidesCurrent(el)) {
						a.setAttribute('aria-current', 'page')
					}
					a.appendChild(pinIcon(info))
					if (settingsOf(menu).topBarTitles) {
						var name = document.createElement('span')
						name.className = PINS + '__name'
						name.setAttribute('aria-hidden', 'true')
						name.textContent = info.name
						a.appendChild(name)
						a.setAttribute('data-thematiq-titled', '')
					}
					el.insertBefore(a, drop && drop.parentNode === el ? drop : null)
					if (key === focusKey) {
						a.focus()
					}
				})
				el.hidden = el.childElementCount === 0
				markHeader(el)
				el.setAttribute('data-thematiq-pins', pinsSignature(menu, el))
				if (!bar.wired) {
					bar.wired = true
					wirePins(menu, bar, el)
					if (typeof ResizeObserver === 'function') {
						bar.sizes = new ResizeObserver(function () {
							bar.fold()
						})
					}
				}
				// The row and every pin: a pin that narrows once the web font
				// has loaded leaves the row's size alone when the bar was too
				// narrow already, so only the pin's own size tells the fold
				// that the width the row asked for is stale.
				if (bar.sizes) {
					bar.sizes.disconnect()
					bar.sizes.observe(el)
					Array.prototype.forEach.call(
						el.querySelectorAll(':scope > a[data-thematiq-pin]'),
						function (a) {
							bar.sizes.observe(a)
						},
					)
				}
				bar.fold()
			},
			/**
			 * A narrow bar folds the pins that no longer fit (REVIEW-THEMATIQ
			 * 16). In css/header-workplace.css the field counts as its
			 * minimum (`contain: inline-size`) and the bar's end shrinks first
			 * (factor 1000) but not under its content; with pins the bar's
			 * start joins the bar's row (`display: contents`, over nldesign's
			 * `display: flex !important`), so the pin row is the next part to
			 * shrink, and it wraps a pin that no longer fits to a row it
			 * clips. Here the row gets its pins' width, and a wrapped pin, or
			 * one wider than the row, becomes inert, so focus and the accessibility
			 * tree skip what cannot be seen. The app stays in the apps menu.
			 * Hiding keeps its box, so the fold never changes the row's width.
			 *
			 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-lays-the-bar-out-as-dqkop
			 */
			fold: function () {
				var el = nav()
				if (el === null) {
					return
				}
				var pins = el.querySelectorAll(':scope > a[data-thematiq-pin]')
				var gap = parseFloat(getComputedStyle(el).columnGap) || 0
				var natural = 0
				// The pins' drawn widths, fractions included: offsetWidth
				// rounds, so four pins whose fractions round down summed
				// to a row a fraction too narrow and the last pin wrapped
				// and folded although it fitted.
				Array.prototype.forEach.call(pins, function (a, i) {
					var drawn = Math.max(
						a.offsetWidth,
						a.getBoundingClientRect().width,
					)
					natural += drawn + (i > 0 ? gap : 0)
				})
				// The row is told its pins' width, the width it asks for and
				// shrinks from when the bar is narrow.
				var width = Math.ceil(natural) + 'px'
				if (el.style.width !== width) {
					el.style.width = width
				}
				var row = el.getBoundingClientRect()
				Array.prototype.forEach.call(pins, function (a) {
					var box = a.getBoundingClientRect()
					var folded =
						box.top >= row.bottom
						|| box.right > row.right + 0.5
						|| box.left < row.left - 0.5
					if (folded !== a.hasAttribute('data-thematiq-folded')) {
						a.toggleAttribute('data-thematiq-folded', folded)
						a.inert = folded
					}
				})
			},
			full: function () {
				return menu.pins.length >= PINS_MAX
			},
			fullText: function () {
				return fill(text(labels, 'pinFull'), { max: PINS_MAX })
			},
			toggle: function (key, name) {
				if (bar.has(key)) {
					menu.pins = menu.pins.filter(function (other) {
						return other !== key
					})
					announce(fill(text(labels, 'unpinnedApp'), { app: name }))
				} else if (bar.full()) {
					announce(bar.fullText())
					return false
				} else if (resolvePin(menu, key) === null) {
					return false
				} else {
					menu.pins = menu.pins.concat([key])
					announce(fill(text(labels, 'pinnedApp'), { app: name }))
				}
				bar.render()
				persist()
				return true
			},
			move: function (key, by) {
				var from = menu.pins.indexOf(key)
				var to = from + by
				if (from === -1 || to < 0 || to >= menu.pins.length) {
					return
				}
				menu.pins.splice(from, 1)
				menu.pins.splice(to, 0, key)
				bar.render()
				persist()
				var info = resolvePin(menu, key)
				announce(
					fill(text(labels, 'moved'), {
						app: info ? info.name : key,
						place: to + 1,
						total: menu.pins.length,
					}),
				)
			},
			over: function (x, y) {
				var header = document.getElementById('header')
				if (header === null) {
					return false
				}
				var box = header.getBoundingClientRect()
				return (
					x >= box.left
					&& x <= box.right
					&& y >= box.top
					&& y <= box.bottom
				)
			},
			/**
			 * Put a dragged pin before the first other drawn pin whose middle lies
			 * right of the pointer, or last.
			 *
			 * @param {Element} dragged The pin being dragged.
			 * @param {number} x The pointer's horizontal position.
			 * @spec openspec/changes/app-menu-pins-shared-bar/specs/apps-menu-pins/spec.md#requirement-a-person-puts-the-pins-in-order
			 */
			place: function (dragged, x) {
				var el = nav()
				if (el === null || dragged.parentNode !== el) {
					return
				}
				var before = Array.prototype.filter.call(
					el.querySelectorAll(':scope > a[data-thematiq-pin]'),
					function (a) {
						if (a === dragged || a.inert) {
							return false
						}
						var box = a.getBoundingClientRect()
						return box.left + box.width / 2 > x
					},
				)[0]
				var target = before || (drop && drop.parentNode === el ? drop : null)
				if (dragged.nextSibling !== target) {
					el.insertBefore(dragged, target)
				}
			},
			/**
			 * Store the order the pins are drawn in. A pin that is not drawn (an
			 * app the person cannot see now) keeps its own place.
			 *
			 * @param {string} key The pin that was dragged.
			 * @return {boolean} Whether the order changed.
			 * @spec openspec/changes/app-menu-pins-shared-bar/specs/apps-menu-pins/spec.md#requirement-a-person-puts-the-pins-in-order
			 */
			reorder: function (key) {
				var el = nav()
				if (el === null) {
					return false
				}
				var drawn = Array.prototype.map.call(
					el.querySelectorAll(':scope > a[data-thematiq-pin]'),
					function (a) {
						return a.getAttribute('data-thematiq-pin')
					},
				)
				var next = menu.pins.slice()
				var at = 0
				menu.pins.forEach(function (stored, index) {
					if (drawn.indexOf(stored) !== -1) {
						next[index] = drawn[at++]
					}
				})
				var changed = next.join('\n') !== menu.pins.join('\n')
				if (changed) {
					menu.pins = next
					persist()
					var info = resolvePin(menu, key)
					announce(
						fill(text(labels, 'moved'), {
							app: info ? info.name : key,
							place: next.indexOf(key) + 1,
							total: next.length,
						}),
					)
				}
				if (changed) {
					bar.render()
				}
				return changed
			},
			slot: function (on) {
				var el = nav()
				if (el === null) {
					return
				}
				if (on && drop === null) {
					drop = document.createElement('span')
					drop.className = PINS + '__drop'
					drop.setAttribute('aria-hidden', 'true')
					el.appendChild(drop)
					el.hidden = false
					dropHint = document.createElement('span')
					dropHint.className = PINS + '__hint ' + PINS + '__drop-hint'
					dropHint.setAttribute('role', 'status')
					dropHint.textContent = text(labels, 'dropToPin')
					var box = drop.getBoundingClientRect()
					dropHint.style.left = box.left + box.width / 2 + 'px'
					dropHint.style.top = box.bottom + 6 + 'px'
					document.body.appendChild(dropHint)
				} else if (!on && drop !== null) {
					drop.remove()
					drop = null
					if (dropHint !== null) {
						dropHint.remove()
						dropHint = null
					}
					el.hidden = el.querySelector(':scope > a') === null
				}
			},
			ghost: function (info, x, y, hintText) {
				if (info === null) {
					if (ghost !== null) {
						ghost.remove()
						ghost = null
					}
					return
				}
				if (ghost === null) {
					ghost = document.createElement('div')
					ghost.className = PINS + '__ghost'
					ghost.setAttribute('aria-hidden', 'true')
					ghost.appendChild(pinIcon(info))
					var name = document.createElement('span')
					name.className = PINS + '__ghost-name'
					name.textContent = info.name
					ghost.appendChild(name)
					var hint = document.createElement('span')
					hint.className = PINS + '__hint ' + PINS + '__ghost-hint'
					ghost.appendChild(hint)
					document.body.appendChild(ghost)
				}
				ghost.style.left = x + 12 + 'px'
				ghost.style.top = y + 12 + 'px'
				var hintEl = ghost.querySelector('.' + PINS + '__ghost-hint')
				hintEl.textContent = hintText || ''
				hintEl.hidden = !hintText
			},
		}
		return bar
	}

	/**
	 * The pointer and the keyboard on the pinned apps: drag a pin off the bar
	 * to unpin it or along the bar to move it, Alt+P unpins the focused pin, Alt
	 * with an arrow key moves it.
	 *
	 * @param {object} menu The menu.
	 * @param {object} bar The pin bar.
	 * @param {Element} el The bar's element.
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-a-person-unpins-an-app
	 */
	function wirePins(menu, bar, el) {
		var labels = menu.labels || {}
		var drag = null
		var swallowUntil = 0
		var pinOf = function (target) {
			var a =
				target && target.closest
					? target.closest('a[data-thematiq-pin]')
					: null
			return a !== null && a.parentNode === el ? a : null
		}
		el.addEventListener('dragstart', function (event) {
			event.preventDefault()
		})
		el.addEventListener(
			'click',
			function (event) {
				if (Date.now() < swallowUntil) {
					event.preventDefault()
					event.stopImmediatePropagation()
				}
			},
			true,
		)
		el.addEventListener('keydown', function (event) {
			var a = pinOf(event.target)
			if (a === null || !event.altKey || event.ctrlKey || event.metaKey) {
				return
			}
			var key = a.getAttribute('data-thematiq-pin')
			if (event.code === 'KeyP' || String(event.key).toLowerCase() === 'p') {
				event.preventDefault()
				var next = a.nextElementSibling || a.previousElementSibling
				bar.toggle(key, a.getAttribute('aria-label'))
				var target =
					next && next.matches('a[data-thematiq-pin]')
						? el.querySelector(
								'a[data-thematiq-pin="'
									+ next.getAttribute('data-thematiq-pin')
									+ '"]',
							)
						: document.querySelector('.app-menu__waffle')
				if (target !== null) {
					target.focus()
				}
			} else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
				event.preventDefault()
				bar.move(key, -1)
			} else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
				event.preventDefault()
				bar.move(key, 1)
			}
		})
		el.addEventListener('pointerdown', function (event) {
			var a = pinOf(event.target)
			if (a !== null && event.button === 0) {
				drag = { el: a, x: event.clientX, y: event.clientY, moved: false }
			}
		})
		document.addEventListener('pointermove', function (event) {
			if (drag === null) {
				return
			}
			if (!drag.moved) {
				if (
					Math.abs(event.clientX - drag.x)
						+ Math.abs(event.clientY - drag.y)
					< DRAG_START
				) {
					return
				}
				drag.moved = true
				drag.info = resolvePin(
					menu,
					drag.el.getAttribute('data-thematiq-pin'),
				)
				drag.el.setAttribute('data-thematiq-dragging', '')
			}
			var off = !bar.over(event.clientX, event.clientY)
			if (!off) {
				bar.place(drag.el, event.clientX)
			}
			bar.ghost(
				drag.info,
				event.clientX,
				event.clientY,
				off ? text(labels, 'releaseToRemove') : '',
			)
		})
		var end = function (event) {
			if (drag === null) {
				return
			}
			var done = drag
			drag = null
			if (!done.moved) {
				return
			}
			done.el.removeAttribute('data-thematiq-dragging')
			bar.ghost(null)
			swallowUntil = Date.now() + 300
			var key = done.el.getAttribute('data-thematiq-pin')
			if (event.type !== 'pointerup') {
				bar.render()
			} else if (!bar.over(event.clientX, event.clientY)) {
				bar.toggle(key, done.el.getAttribute('aria-label'))
			} else {
				bar.reorder(key)
			}
		}
		document.addEventListener('pointerup', end)
		document.addEventListener('pointercancel', end)
	}

	/**
	 * A saver that posts the order a moment after the last move, and says so
	 * in the live region when it fails.
	 *
	 * @param {object} menu The menu.
	 * @return {Function} Saves an order.
	 * @spec openspec/specs/apps-menu-order/spec.md#requirement-the-order-is-stored-for-the-person-on-the-server
	 */
	function saver(menu) {
		var timer = null
		return function (keys) {
			if (
				typeof OC === 'undefined'
				|| typeof OC.generateUrl !== 'function'
				|| typeof fetch !== 'function'
			) {
				return
			}
			clearTimeout(timer)
			timer = setTimeout(function () {
				var failed = function () {
					var live = document.querySelector(
						'.app-menu__grid > [data-thematiq-row="live"]',
					)
					var message = text(menu.labels || {}, 'saveFailed')
					if (live !== null && message !== '') {
						live.textContent = message
					}
				}
				fetch(OC.generateUrl('/apps/thematiq/app-menu/order'), {
					method: 'POST',
					headers: {
						requesttoken: OC.requestToken,
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({ order: keys }),
				})
					.then(function (res) {
						if (!res.ok) {
							failed()
						}
					})
					.catch(failed)
			}, SAVE_DELAY)
		}
	}

	/**
	 * Mark the parts the walkthrough spotlights with `data-walkthrough-id`:
	 * the grid button, the first apps, the More toggle when it shows, the first
	 * entry, the pinned apps (the menu's corner of the bar when none is
	 * pinned), the Create row when it shows and the Menu settings gear, and
	 * the menu's panel, which the side cards are set beside. A part
	 * that is not drawn carries no id, so its optional step is skipped.
	 *
	 * @param {Element} grid The grid.
	 * @param {object} menu The menu.
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-apps-menu-has-a-walkthrough-with-one-step-per-feature-req-tqwt-001
	 */
	function hooks(grid, menu) {
		if (!menu.walkthrough) {
			return
		}
		var mark = function (id, el) {
			document
				.querySelectorAll('[data-walkthrough-id="' + id + '"]')
				.forEach(function (other) {
					if (other !== el) {
						other.removeAttribute('data-walkthrough-id')
					}
				})
			if (el && el.getAttribute('data-walkthrough-id') !== id) {
				el.setAttribute('data-walkthrough-id', id)
			}
		}
		var shown = function (el) {
			return el !== null && !el.hasAttribute('data-thematiq-folded')
				? el
				: null
		}
		mark('apps-menu-button', document.querySelector('.app-menu__waffle'))
		mark('apps-menu-list', firstApps(grid))
		// The side cards sit beside the whole menu, as the TqMenuTour boards draw them.
		mark(
			'apps-menu-panel',
			grid.closest('.v-popper__inner')
				|| grid.closest('.app-menu__popover')
				|| grid.parentElement,
		)
		var toggle = grid.querySelector(':scope > [data-thematiq-row="toggle"]')
		mark('apps-menu-more', shown(toggle))
		var first = null
		Array.prototype.forEach.call(grid.children, function (el) {
			if (el.style && el.style.order === '100') {
				first = el
			}
		})
		mark('apps-menu-first-entry', first)
		mark('apps-menu-pins', pinsOrCorner())
		var create = grid.querySelector(':scope > [data-thematiq-row="create"]')
		mark('apps-menu-create', shown(create))
		mark('apps-menu-settings', grid.querySelector('.' + BLOCK + '__settings'))
	}

	/**
	 * An empty frame laid over the first apps, the entries above More (all
	 * entries when there is no More), so the Apps step rings those rows as
	 * TqMenuTourApps draws it, not the whole menu. It is placed again when the
	 * grid changes size; with no entry shown it has no size, and the tour
	 * waits for it.
	 *
	 * @param {Element} grid The grid.
	 * @return {Element} The frame.
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-apps-menu-has-a-walkthrough-with-one-step-per-feature-req-tqwt-001
	 */
	function firstApps(grid) {
		var frame = grid.querySelector(':scope > [data-thematiq-row="first-apps"]')
		if (frame === null) {
			frame = document.createElement('div')
			frame.className = BLOCK + '__first-apps'
			frame.setAttribute('data-thematiq-row', 'first-apps')
			frame.setAttribute('aria-hidden', 'true')
			frame.style.position = 'absolute'
			frame.style.pointerEvents = 'none'
			grid.appendChild(frame)
			if (typeof ResizeObserver === 'function') {
				new ResizeObserver(function () {
					placeFirstApps(grid, frame)
				}).observe(grid)
			}
		}
		placeFirstApps(grid, frame)
		return frame
	}

	/**
	 * Size the first-apps frame to the entries it covers.
	 *
	 * @param {Element} grid The grid.
	 * @param {Element} frame The frame.
	 */
	function placeFirstApps(grid, frame) {
		var toggle = grid.querySelector(':scope > [data-thematiq-row="toggle"]')
		var limit =
			toggle !== null && !toggle.hasAttribute('data-thematiq-folded')
				? Number(toggle.style.order) || 500
				: 4999
		var box = null
		Array.prototype.forEach.call(grid.children, function (el) {
			var order = Number(el.style && el.style.order)
			if (!el.matches('a.app-item') || !(order >= 100 && order < limit)) {
				return
			}
			var r = el.getBoundingClientRect()
			if (r.width === 0 || r.height === 0) {
				return
			}
			box =
				box === null
					? { left: r.left, top: r.top, right: r.right, bottom: r.bottom }
					: {
							left: Math.min(box.left, r.left),
							top: Math.min(box.top, r.top),
							right: Math.max(box.right, r.right),
							bottom: Math.max(box.bottom, r.bottom),
						}
		})
		var base = frame.offsetParent
			? frame.offsetParent.getBoundingClientRect()
			: { left: 0, top: 0 }
		frame.style.left = (box === null ? 0 : box.left - base.left) + 'px'
		frame.style.top = (box === null ? 0 : box.top - base.top) + 'px'
		frame.style.width = (box === null ? 0 : box.right - box.left) + 'px'
		frame.style.height = (box === null ? 0 : box.bottom - box.top) + 'px'
	}

	/**
	 * The pinned apps in the top bar, or the menu's corner of the bar when
	 * none is pinned, where a pin lands.
	 *
	 * @return {Element|null}
	 */
	function pinsOrCorner() {
		var pins = document.querySelector('nav.' + PINS)
		return pins !== null && !pins.hidden
			? pins
			: document.querySelector('#header .app-menu, .header-start .app-menu')
	}

	/**
	 * The version core of a version: `major.minor.patch`, '' for none.
	 *
	 * @param {string} version The version.
	 * @return {string}
	 */
	function versionCore(version) {
		var match = /^\s*v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(String(version || ''))
		return match ? [match[1], match[2] || '0', match[3] || '0'].join('.') : ''
	}

	/**
	 * Whether version a is newer than version b.
	 *
	 * @param {string} a A version core.
	 * @param {string} b A version core.
	 * @return {boolean}
	 */
	function newer(a, b) {
		var pa = a.split('.').map(Number)
		var pb = b.split('.').map(Number)
		for (var i = 0; i < 3; i++) {
			if ((pa[i] || 0) !== (pb[i] || 0)) {
				return (pa[i] || 0) > (pb[i] || 0)
			}
		}
		return false
	}

	/**
	 * The stored tour progress of this tour, or null.
	 *
	 * @param {object} state The menu's `walkthrough` state.
	 * @return {object|null} `{tourId, stepId, index, immediate?}`.
	 */
	function tourProgress(state) {
		var progress = null
		try {
			progress = JSON.parse(String(state.progress || 'null'))
		} catch (e) {
			return null
		}
		return progress && progress.tourId === TOUR_ID ? progress : null
	}

	/**
	 * Whether a tour is due for this person, from the menu's initial state
	 * alone: never seen, a step newer than the seen version and not newer
	 * than the installed version, or progress left part-way.
	 *
	 * @param {object} state The menu's `walkthrough` state.
	 * @return {boolean}
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-starts-on-the-first-open-of-the-apps-menu-req-tqwt-002
	 */
	function tourDue(state) {
		if (tourProgress(state) !== null) {
			return true
		}
		var seen = versionCore(state.seen)
		var installed = versionCore(state.appVersion) || TOUR_LATEST
		var latest = newer(TOUR_LATEST, installed) ? installed : TOUR_LATEST
		return seen === '' || newer(latest, seen)
	}

	/**
	 * The running walkthrough, or null.
	 *
	 * @return {object|null} window.thematiqMenuWalkthrough.
	 */
	function walkthrough() {
		var w = window.thematiqMenuWalkthrough
		return w && typeof w.start === 'function' ? w : null
	}

	/**
	 * Whether the walkthrough runs on this page.
	 *
	 * @return {boolean}
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-menu-keeps-working-while-the-tour-runs-req-tqwt-003
	 */
	function touring() {
		var w = walkthrough()
		return !!(w && typeof w.isRunning === 'function' && w.isRunning())
	}

	/**
	 * Add the walkthrough's bundle to the page, once.
	 *
	 * @param {Function} done Called when it is there.
	 */
	function loadWalkthrough(done) {
		if (walkthrough() !== null) {
			done()
			return
		}
		window.addEventListener('thematiq:menu-walkthrough-ready', function ready() {
			window.removeEventListener('thematiq:menu-walkthrough-ready', ready)
			done()
		})
		if (
			document.querySelector('script[data-thematiq-menu-walkthrough]') !== null
		) {
			return
		}
		var script = document.createElement('script')
		script.src = walkthroughSrc()
		script.setAttribute('data-thematiq-menu-walkthrough', '')
		var trusted = document.querySelector('script[nonce]')
		script.nonce = trusted !== null ? trusted.nonce || '' : ''
		document.head.appendChild(script)
	}

	/**
	 * The address of the walkthrough's bundle.
	 *
	 * @return {string}
	 */
	function walkthroughSrc() {
		return typeof OC !== 'undefined' && typeof OC.filePath === 'function'
			? OC.filePath('thematiq', 'js', TOUR_SCRIPT)
			: '/apps/thematiq/js/' + TOUR_SCRIPT
	}

	/**
	 * Start the walkthrough over the open menu, inside the menu's popover, so
	 * a press on the tour's card is a press inside the menu and never closes it.
	 *
	 * @param {object} menu The menu.
	 * @param {string} mode `auto` or `replay`.
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-starts-on-the-first-open-of-the-apps-menu-req-tqwt-002
	 */
	function startWalkthrough(menu, mode) {
		var state = menu.walkthrough
		state.requested = true
		loadWalkthrough(function () {
			var w = walkthrough()
			var grid = document.querySelector('.app-menu__grid')
			if (w === null || grid === null) {
				state.requested = false
				return
			}
			if (typeof window.thematiqAppMenuHold === 'function') {
				window.thematiqAppMenuHold()
			}
			var container =
				grid.closest('.v-popper__popper')
				|| grid.closest('.app-menu__popover')
				|| document.body
			var started = w.start({
				mode: mode,
				state: state,
				container: container,
				// The Create row draws once Nextcloud's templates have answered,
				// often after the tour starts: it counts when the menu has it on.
				parts: {
					'apps-menu-create': settingsOf(menu).showCreateRow === true,
				},
				onEnd: function () {
					state.seen = versionCore(state.appVersion) || TOUR_LATEST
					state.progress = ''
				},
			})
			if (!started) {
				state.requested = false
			}
		})
	}

	/**
	 * On the first open of the menu with a tour due, start it: never on page
	 * load, never twice on one page, never while the first-time setup wizard
	 * is open.
	 *
	 * @param {object} menu The menu.
	 * @param {boolean} open Whether the menu is open.
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-starts-on-the-first-open-of-the-apps-menu-req-tqwt-002
	 */
	function maybeWalkthrough(menu, open) {
		if (open && mayStart(menu.walkthrough)) {
			startWalkthrough(menu, 'auto')
		}
	}

	/**
	 * Whether a tour may start on its own now.
	 *
	 * @param {object} state The menu's `walkthrough` state.
	 * @return {boolean}
	 */
	function mayStart(state) {
		return !state.requested && !touring() && tourDue(state) && !wizardOpen()
	}

	/**
	 * Whether the first-time setup wizard is open on the page.
	 *
	 * @return {boolean}
	 */
	function wizardOpen() {
		return document.querySelector(SETUP_WIZARD) !== null
	}

	/**
	 * Replay the whole tour: open the menu, then start at the first step.
	 * Called from Menu settings and from the account menu.
	 *
	 * @param {object} menu The menu.
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-can-be-replayed-req-tqwt-006
	 */
	function replayWalkthrough(menu) {
		if (touring()) {
			return
		}
		var tries = 0
		var begin = function () {
			var button = document.querySelector('.app-menu__waffle')
			if (button === null || tries++ > 10) {
				return
			}
			if (menuDrawn(button)) {
				startWalkthrough(menu, 'replay')
				return
			}
			if (button.getAttribute('aria-expanded') !== 'true') {
				button.click()
			}
			// The menu draws a frame after the click.
			setTimeout(begin, 100)
		}
		begin()
	}

	/**
	 * Give the page the replay entry point, and note whether the first-time
	 * setup asked for the tour at once ("Start the apps menu walkthrough"):
	 * then the menu opens by itself once the page is drawn.
	 *
	 * @param {object} menu The menu.
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-starts-on-the-first-open-of-the-apps-menu-req-tqwt-002
	 */
	function prepareWalkthrough(menu) {
		if (!menu.walkthrough || typeof menu.walkthrough !== 'object') {
			return
		}
		window.thematiqAppMenuReplay = function () {
			replayWalkthrough(menu)
		}
		var progress = tourProgress(menu.walkthrough)
		menu.walkthrough.immediate = !!(progress && progress.immediate === true)
	}

	/**
	 * Whether the menu is open and drawn.
	 *
	 * @param {Element} button The grid button.
	 * @return {boolean}
	 */
	function menuDrawn(button) {
		return (
			button.getAttribute('aria-expanded') === 'true'
			&& document.querySelector('.app-menu__grid') !== null
		)
	}

	/**
	 * After each scan of the page: open the menu for an immediate tour, and
	 * start a due tour on an open menu.
	 *
	 * @param {object} menu The menu.
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-starts-on-the-first-open-of-the-apps-menu-req-tqwt-002
	 */
	function walkthroughOnScan(menu) {
		var waffle = document.querySelector('.app-menu__waffle')
		if (!menu.walkthrough || waffle === null) {
			return
		}
		var open = waffle.getAttribute('aria-expanded') === 'true'
		if (menu.walkthrough.immediate && !open && !wizardOpen()) {
			// Outside this scan, so the watcher sees the menu draw.
			setTimeout(function () {
				waffle.click()
			}, 0)
		}
		menu.walkthrough.immediate = false
		maybeWalkthrough(menu, menuDrawn(waffle))
	}

	/**
	 * Hover to open, click to pin. Nextcloud 33 and 34 open the menu on a
	 * click only; the fork's Nextcloud 35 opens it on hover itself
	 * (`.app-menu__trigger` exists there) but closes a click-opened menu when
	 * the pointer leaves. A pinned or click-opened menu ignores the pointer
	 * leaving; Escape, a click outside and a click on the button close it.
	 *
	 * @spec openspec/specs/apps-menu-opening/spec.md#requirement-the-apps-menu-opens-on-hover-and-pins-on-click
	 */
	function opening() {
		if (window.thematiqAppMenuOpening) {
			return
		}
		window.thematiqAppMenuOpening = true
		var peek = false
		var pinned = false
		var synthetic = false
		var openTimer = null
		var closeTimer = null
		var reopenUntil = 0
		var watched = null
		var watchButton = function () {
			var button = waffle()
			if (
				button === null
				|| button === watched
				|| typeof MutationObserver !== 'function'
			) {
				return
			}
			watched = button
			new MutationObserver(function () {
				if (pinned && !isOpen() && Date.now() < reopenUntil) {
					reopenUntil = 0
					toggle()
				}
			}).observe(button, {
				attributes: true,
				attributeFilter: ['aria-expanded'],
			})
		}
		var zone =
			TRIGGERS
			+ ', .app-menu, .app-menu__popover, .app-menu__trigger, .'
			+ PINS
			+ ', .'
			+ TOUR_HOST
		// The walkthrough holds the menu open: as if the person clicked it.
		window.thematiqAppMenuHold = function () {
			clearTimeout(closeTimer)
			peek = false
			pinned = true
			document.documentElement.removeAttribute(PEEK)
		}

		var waffle = function () {
			return document.querySelector('.app-menu__waffle')
		}
		var isOpen = function () {
			var button = waffle()
			return button !== null && button.getAttribute('aria-expanded') === 'true'
		}
		var coreHovers = function () {
			return document.querySelector('.app-menu__trigger') !== null
		}
		var canHover = function () {
			var fine = window.matchMedia
				? window.matchMedia('(hover: hover) and (pointer: fine)').matches
				: false
			return fine && document.hasFocus()
		}
		var toggle = function () {
			var button = waffle()
			if (button !== null) {
				synthetic = true
				try {
					button.click()
				} finally {
					synthetic = false
				}
			}
		}
		var settle = function () {
			if (!isOpen()) {
				peek = false
				pinned = false
			}
		}
		var inZone = function (node) {
			return !!(node && node.closest && node.closest(zone))
		}

		document.addEventListener('pointerover', function (event) {
			if (!inZone(event.target)) {
				return
			}
			clearTimeout(closeTimer)
			settle()
			var onButton = event.target.closest(TRIGGERS) !== null
			if (!onButton || isOpen() || coreHovers() || !canHover()) {
				return
			}
			clearTimeout(openTimer)
			openTimer = setTimeout(function () {
				if (!isOpen()) {
					peek = true
					document.documentElement.setAttribute(PEEK, '')
					toggle()
				}
			}, HOVER_OPEN)
		})
		// A menu the pointer opened moves focus into itself, and the browser
		// draws that focus as if it came from the keyboard. The marker lets
		// the stylesheet leave the ring out until a key is pressed.
		document.addEventListener(
			'keydown',
			function () {
				document.documentElement.removeAttribute(PEEK)
			},
			true,
		)
		document.addEventListener('pointerout', function (event) {
			if (!inZone(event.target) || inZone(event.relatedTarget)) {
				return
			}
			clearTimeout(openTimer)
			if (!peek || pinned || coreHovers()) {
				return
			}
			clearTimeout(closeTimer)
			closeTimer = setTimeout(function () {
				if (
					peek
					&& !pinned
					&& isOpen()
					&& !window.thematiqAppMenuDragging
					&& !touring()
				) {
					toggle()
				}
				peek = false
			}, HOVER_CLOSE)
		})
		// While the walkthrough runs, Escape closes the tour first and leaves
		// the menu open; the popover would otherwise close on the same key.
		var escapeTaken = false
		window.addEventListener(
			'keyup',
			function (event) {
				if (event.key === 'Escape' && escapeTaken) {
					escapeTaken = false
					event.preventDefault()
					event.stopImmediatePropagation()
				}
			},
			true,
		)
		window.addEventListener(
			'keydown',
			function (event) {
				if (event.key !== 'Escape' || !touring()) {
					return
				}
				event.preventDefault()
				event.stopImmediatePropagation()
				escapeTaken = true
				walkthrough().close()
				var grid = document.querySelector('.app-menu__grid')
				var focusable =
					grid !== null
						? grid.querySelector(
								'[data-walkthrough-id="apps-menu-first-entry"]',
							)
						: null
				if (focusable !== null && typeof focusable.focus === 'function') {
					focusable.focus()
				}
			},
			true,
		)
		window.addEventListener(
			'click',
			function (event) {
				if (
					synthetic
					|| !event.target.closest
					|| event.target.closest(TRIGGERS) === null
				) {
					return
				}
				// The grid button does not close the menu under the tour.
				if (touring() && isOpen()) {
					event.preventDefault()
					event.stopImmediatePropagation()
					return
				}
				clearTimeout(openTimer)
				clearTimeout(closeTimer)
				settle()
				watchButton()
				if (isOpen() && !pinned) {
					event.preventDefault()
					event.stopImmediatePropagation()
					peek = false
					pinned = true
					// The popover library hears this click before any other
					// script and hides the menu a frame later: open it again.
					reopenUntil = Date.now() + REOPEN_WINDOW
					return
				}
				pinned = !isOpen()
				peek = false
			},
			true,
		)
		// A press on a button while a look is open would reach the popover's
		// outside-press handler, or move focus out of the popover, and either
		// closes it before the click can pin it.
		;['pointerdown', 'mousedown'].forEach(function (type) {
			window.addEventListener(
				type,
				function (event) {
					if (
						!synthetic
						&& !pinned
						&& isOpen()
						&& event.target.closest
						&& event.target.closest(TRIGGERS) !== null
					) {
						event.preventDefault()
						event.stopImmediatePropagation()
					}
				},
				true,
			)
		})
		;['mouseleave', 'pointerleave', 'mouseout', 'pointerout'].forEach(
			function (type) {
				window.addEventListener(
					type,
					function (event) {
						if (pinned && isOpen() && inZone(event.target)) {
							event.stopImmediatePropagation()
						}
					},
					true,
				)
			},
		)
	}

	/**
	 * The classic menu: Nextcloud's apps menu stays as it ships. An
	 * administrator gets one row with the gear at its end, the way back to
	 * the Menu settings.
	 *
	 * @param {object} menu The menu.
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-classic-style-leaves-nextclouds-apps-menu-alone
	 */
	function classic(menu) {
		var labels = menu.labels || {}
		if (menu.admin !== true || text(labels, 'menuSettings') === '') {
			return
		}
		var add = function () {
			var dialog = window.ThematiqMenuSettingsDialog
			if (!dialog || typeof dialog.open !== 'function') {
				return
			}
			document.querySelectorAll('.app-menu__grid').forEach(function (grid) {
				if (
					grid.querySelector(':scope > .' + BLOCK + '__classic') !== null
				) {
					return
				}
				var gear = document.createElement('button')
				gear.type = 'button'
				gear.className = BLOCK + '__settings'
				gear.setAttribute('aria-haspopup', 'dialog')
				gear.appendChild(icon(COG))
				gear.appendChild(
					document.createTextNode(text(labels, 'menuSettings')),
				)
				gear.addEventListener('click', function () {
					dialog.open({
						menu: menu,
						entries: dialogEntries(grid, menu),
						opener: gear,
					})
				})
				var holder = document.createElement('div')
				holder.className = BLOCK + '__classic'
				holder.appendChild(gear)
				grid.appendChild(holder)
			})
		}
		add()
		if (typeof MutationObserver === 'function') {
			new MutationObserver(add).observe(document.body, {
				childList: true,
				subtree: true,
			})
		}
	}

	/**
	 * Watch for the menu to open and arrange it.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-shape-applies-to-every-icon-of-the-apps-menu-and-the-top-bar-req-tqms-001
	 */
	function thematiqAppMenuMain() {
		if (
			typeof OCP === 'undefined'
			|| !OCP.InitialState
			|| typeof OCP.InitialState.loadState !== 'function'
		) {
			return
		}
		var menu = null
		try {
			menu = OCP.InitialState.loadState('thematiq', 'app-menu', null)
		} catch (e) {
			return
		}
		if (!menu || typeof menu !== 'object') {
			return
		}
		var settings = settingsOf(menu)
		if (settings.style === 'classic') {
			classic(menu)
			return
		}
		// On the root, so the top bar's icon buttons follow the shape too.
		document.documentElement.setAttribute('data-thematiq-shape', settings.shape)
		var save = saver(menu)
		opening()
		// After opening(): the walkthrough's Escape runs before the tooltip's.
		wireTips()
		menu.pinBar = pinBar(menu)
		// Now, and when the person comes back to this page.
		menu.pinBar.fetchShared()
		document.addEventListener('visibilitychange', menu.pinBar.fetchShared)
		window.addEventListener('pageshow', function (event) {
			if (event.persisted) {
				menu.pinBar.fetchShared()
			}
		})
		shareCreateActions(menu)
		prepareWalkthrough(menu)

		var busy = false
		var scan = function () {
			if (busy) {
				return
			}
			busy = true
			try {
				menu.pinBar.ensure()
				document
					.querySelectorAll('.app-menu__grid')
					.forEach(function (grid) {
						arrange(grid, menu, save)
					})
				walkthroughOnScan(menu)
				var tip = window.thematiqAppMenuTip
				if (
					tip
					&& tip.target !== null
					&& (!tip.target.isConnected
						|| tip.target.closest('[data-thematiq-folded]') !== null)
				) {
					hideTip()
				}
			} finally {
				// The script's own changes are mutations too: drop them, or the
				// watcher would call scan again for ever.
				if (window.thematiqAppMenuObserver) {
					window.thematiqAppMenuObserver.takeRecords()
				}
				busy = false
			}
		}
		scan()
		if (typeof MutationObserver === 'function') {
			// One watcher per page, even when the script is evaluated again.
			if (window.thematiqAppMenuObserver) {
				window.thematiqAppMenuObserver.disconnect()
			}
			window.thematiqAppMenuObserver = new MutationObserver(scan)
			window.thematiqAppMenuObserver.observe(document.body, {
				childList: true,
				subtree: true,
			})
			// A page that names itself (or stops doing so) can change
			// whether the open app's pin is current.
			window.thematiqAppMenuObserver.observe(document.documentElement, {
				attributes: true,
				attributeFilter: ['data-page-name'],
			})
		}
	}
})()
