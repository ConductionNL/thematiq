/**
 * Header style "workplace": the brand block at the start of the top bar (the
 * DqHeader board) for the apps that draw none of their own: Files, Mail,
 * Calendar, Deck and every other app.
 *
 * The block is the one @conduction/nextcloud-vue's CnBrandBar draws for a
 * Conduction app: a 237px link to the app with the set's emblem, the
 * organisation (Nextcloud's theming name) over the app's name, then a thin
 * divider. The emblem comes from the capabilities thematiq publishes
 * (`nldesign.logos.emblem`), the page's name and link from Nextcloud's own
 * navigation entry for the open app, or, on a page without an open app,
 * from the active entry of Nextcloud's settings navigation
 * (`core/settingsNavEntries`, which the account menu reads too), such as
 * "Personal settings", translated as Nextcloud translates it. With neither,
 * the block shows the emblem and the organisation alone, never an empty name.
 *
 * The block is the one top bar brand on every page. Only an older
 * nextcloud-vue that still mounts CnBrandBar's host (`.cn-brand-bar-host`) in
 * the bar keeps the block out, so the bar never shows two brands; a brand in
 * the app's navigation (`.cn-app-nav__brand`) no longer takes the top bar's
 * brand away, so an app with brand placement 'nav' starts its bar as every
 * other page does. With nothing to show at all (no emblem,
 * no organisation, no name), nothing is drawn and the bar keeps the fallback
 * css/header-workplace.css gives it.
 *
 * While the block is in the bar, the bar is marked `data-thematiq-brand`.
 * The block is drawn only when css/header-workplace.css styles it, so a
 * browser that cached an older sheet keeps the bar it had.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 * @spec openspec/specs/workplace-header-brand/spec.md#requirement-every-app-gets-the-brand-block-in-the-workplace-bar-req-tqwh-001
 * @spec openspec/specs/workplace-header-brand/spec.md#requirement-one-top-bar-brand-on-every-page-req-tqwh-002
 */
;(function thematiqHeaderBrandInit() {
	var HOST_CLASS = 'thematiq-brand-host'
	var BRAND_ATTR = 'data-thematiq-brand'
	var OWN_BRAND = '#header > .cn-brand-bar-host'
	var PAGE_NAME_ATTR = 'data-page-name'

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqHeaderBrandMain)
	} else {
		thematiqHeaderBrandMain()
	}

	/**
	 * Read one value of Nextcloud's initial state, or the fallback.
	 *
	 * @param {string} app The app the state belongs to.
	 * @param {string} key The key.
	 * @param {*} fallback The value without a state.
	 * @return {*} The state.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function readState(app, key, fallback) {
		try {
			return OCP.InitialState.loadState(app, key, fallback)
		} catch (e) {
			return fallback
		}
	}

	/**
	 * The active entry of one of Nextcloud's navigation states (an object
	 * keyed by id, or a list), or null.
	 *
	 * @param {*} entries The state.
	 * @return {object|null} The active entry with a name.
	 * @spec openspec/specs/workplace-header-brand/spec.md#requirement-every-app-gets-the-brand-block-in-the-workplace-bar-req-tqwh-001
	 */
	function activeEntry(entries) {
		if (entries === null || typeof entries !== 'object') {
			return null
		}
		var found = null
		Object.keys(entries).forEach(function (key) {
			var entry = entries[key]
			if (
				found === null
				&& entry
				&& entry.active === true
				&& typeof entry.name === 'string'
				&& entry.name.trim() !== ''
			) {
				found = entry
				if (typeof entry.id !== 'string' || entry.id === '') {
					found = Object.assign({}, entry, { id: String(key) })
				}
			}
		})
		return found
	}

	/**
	 * The path of a navigation href without its query, its front controller and a trailing slash.
	 *
	 * @param {string} href The href or the page path.
	 * @return {string} The path, such as `/settings/user/personal-info`.
	 * @spec openspec/specs/workplace-header-brand/spec.md#requirement-every-app-gets-the-brand-block-in-the-workplace-bar-req-tqwh-001
	 */
	function routeOf(href) {
		return String(href)
			.split('?')[0]
			.split('#')[0]
			.replace(/^.*?\/index\.php(?=\/)/, '')
			.replace(/\/+$/, '')
	}

	/**
	 * Whether a settings entry has a name and an address.
	 *
	 * @param {*} entry The entry.
	 * @return {boolean} True when it has both.
	 */
	function hasNameAndHref(entry) {
		return (
			!!entry
			&& typeof entry.name === 'string'
			&& entry.name.trim() !== ''
			&& typeof entry.href === 'string'
			&& entry.href !== ''
		)
	}

	/**
	 * Whether a route shares a three-part section with the page.
	 *
	 * @param {string} section The page's first three path parts.
	 * @param {string} route An entry's route.
	 * @return {boolean} True when it has the same first three parts.
	 */
	function sharesSection(section, route) {
		return (
			section.split('/').length === 3
			&& route.split('/').slice(0, 3).join('/') === section
		)
	}

	/**
	 * Whether a route is the page or one of its parents.
	 *
	 * @param {string} page The page's route.
	 * @param {string} route An entry's route.
	 * @return {boolean} True when the route covers the page.
	 */
	function coversPage(page, route) {
		return page === route || page.indexOf(route + '/') === 0
	}

	/**
	 * The settings entry the page belongs to when Nextcloud marks none active. Nextcloud 34 marks
	 * the Apps entry active but not Personal or Administration settings, so their pages would name no
	 * section. The entry whose href is the longest prefix of the page path wins; else the entry that
	 * shares the page's first two path parts (`/settings/admin/overview` for `/settings/admin/theming`).
	 *
	 * @param {*} entries The `core/settingsNavEntries` state (an object keyed by id, or a list).
	 * @param {string} pathname The page path.
	 * @return {object|null} The entry with a name, or null.
	 * @spec openspec/specs/workplace-header-brand/spec.md#requirement-every-app-gets-the-brand-block-in-the-workplace-bar-req-tqwh-001
	 */
	function routeEntry(entries, pathname) {
		if (entries === null || typeof entries !== 'object') {
			return null
		}
		if (typeof pathname !== 'string') {
			return null
		}
		var page = routeOf(pathname)
		var section = page.split('/').slice(0, 3).join('/')
		var best = null
		var bestLength = -1
		var sibling = null
		Object.keys(entries).forEach(function (key) {
			var entry = entries[key]
			var route = hasNameAndHref(entry) ? routeOf(entry.href) : ''
			if (route === '') {
				return
			}
			if (coversPage(page, route) && route.length > bestLength) {
				best = entry
				bestLength = route.length
			}
			if (sibling === null && sharesSection(section, route)) {
				sibling = entry
			}
		})
		return best || sibling
	}

	/**
	 * The brand record: the capabilities' emblem, organisation name and slogan, and the open entry.
	 *
	 * @param {object|null} open The open entry, or null.
	 * @param {object|null} openApp The open app's entry, or null.
	 * @return {object} The brand.
	 */
	function brandOf(open, openApp) {
		var capabilities = readState('core', 'capabilities', {}) || {}
		var logos = (capabilities.nldesign && capabilities.nldesign.logos) || {}
		var theming = capabilities.theming || {}
		return {
			emblem: typeof logos.emblem === 'string' ? logos.emblem : '',
			caption: typeof theming.name === 'string' ? theming.name.trim() : '',
			slogan: typeof theming.slogan === 'string' ? theming.slogan.trim() : '',
			name: open !== null ? open.name.trim() : '',
			href: open !== null && typeof open.href === 'string' ? open.href : '',
			appId: openApp !== null ? openApp.id : '',
		}
	}

	/**
	 * What the block shows: the emblem, the organisation and the page's name:
	 * the open app's, else the active settings section's, else none.
	 *
	 * @return {{emblem: string, caption: string, slogan: string, name: string, href: string}|null} The brand, or null with nothing to show.
	 * @spec openspec/specs/workplace-layout/spec.md
	 * @spec openspec/specs/workplace-header-brand/spec.md#requirement-every-app-gets-the-brand-block-in-the-workplace-bar-req-tqwh-001
	 */
	function resolveBrand() {
		var settings = readState('core', 'settingsNavEntries', null)
		var openApp = activeEntry(readState('core', 'apps', null))
		var open =
			openApp
			|| activeEntry(settings)
			|| routeEntry(settings, window.location ? window.location.pathname : '')

		var brand = brandOf(open, openApp)
		if (brand.emblem === '' && brand.caption === '' && brand.name === '') {
			return null
		}
		brand.href = brand.href || webrootHref()
		return brand
	}

	/**
	 * Take the block out of the bar, when it is in it, and drop the marker.
	 *
	 * @param {HTMLElement} header The bar.
	 * @param {HTMLElement} host The block.
	 */
	function detachBrand(header, host) {
		if (host.parentNode !== null) {
			host.parentNode.removeChild(host)
		}
		header.removeAttribute(BRAND_ATTR)
	}

	/**
	 * The address of the site's root, for a brand whose entry has none.
	 *
	 * @return {string} The web root and a slash.
	 */
	function webrootHref() {
		return (window.OC && typeof OC.webroot === 'string' ? OC.webroot : '') + '/'
	}

	/**
	 * The name the page gives itself: `data-page-name` on the root element,
	 * which an app sets for the page it shows (LaunchPad: a dashboard opened
	 * by its address) and removes when it leaves that page. Shown only by a
	 * set that asks for it (`--thematiq-brand-name: menu`). Empty without one.
	 *
	 * @return {string} The page's name, trimmed, or ''.
	 * @spec openspec/changes/header-brand-name-sources/specs/workplace-header-brand/spec.md
	 */
	function pageName() {
		var value = document.documentElement.getAttribute(PAGE_NAME_ATTR)
		return typeof value === 'string' ? value.trim() : ''
	}

	/**
	 * The title the apps menu gives the open app (thematiq's `app-menu` state:
	 * `groups[].apps[]`, `{id, title}`), or '' when it gives none.
	 *
	 * @param {string} appId The open app's id.
	 * @return {string} The menu's title, trimmed, or ''.
	 * @spec openspec/changes/header-brand-name-sources/specs/workplace-header-brand/spec.md
	 */
	function menuTitle(appId) {
		if (typeof appId !== 'string' || appId === '') {
			return ''
		}
		var apps = menuApps(readState('thematiq', 'app-menu', null))
		var found = apps.filter(function (app) {
			return hasMenuTitle(app, appId)
		})
		return found.length > 0 ? found[0].title.trim() : ''
	}

	/**
	 * Whether a menu entry is the app and gives it a title.
	 *
	 * @param {*} app The menu entry.
	 * @param {string} appId The open app's id.
	 * @return {boolean} True when it is the app and has a non-empty title.
	 */
	function hasMenuTitle(app, appId) {
		return (
			!!app
			&& app.id === appId
			&& typeof app.title === 'string'
			&& app.title.trim() !== ''
		)
	}

	/**
	 * The apps of every group of the apps menu, in order.
	 *
	 * @param {*} menu The `app-menu` state.
	 * @return {Array<object>} The apps.
	 */
	function menuApps(menu) {
		var groups = menu && Array.isArray(menu.groups) ? menu.groups : []
		return groups.reduce(function (all, group) {
			return all.concat(group && Array.isArray(group.apps) ? group.apps : [])
		}, [])
	}

	/**
	 * The name the set or an administrator gives the open app in `app_titles`
	 * (the `appTitles` of thematiq's `app-menu` state), or '' when it gives none.
	 *
	 * @param {string} appId The open app's id.
	 * @return {string} The name, trimmed, or ''.
	 * @spec openspec/changes/conduction-set-naming/specs/workplace-header-brand/spec.md
	 */
	function setTitle(appId) {
		if (typeof appId !== 'string' || appId === '') {
			return ''
		}
		var menu = readState('thematiq', 'app-menu', null)
		var titles = menu && menu.appTitles
		return hasTitle(titles, appId) ? titles[appId].trim() : ''
	}

	/**
	 * Whether the `appTitles` map gives an app a name.
	 *
	 * @param {*} titles The map.
	 * @param {string} appId The app's id.
	 * @return {boolean} True when it holds a string for the app.
	 */
	function hasTitle(titles, appId) {
		return (
			titles !== null
			&& typeof titles === 'object'
			&& Object.prototype.hasOwnProperty.call(titles, appId)
			&& typeof titles[appId] === 'string'
		)
	}

	/**
	 * Which name the block shows for the open app: `menu` when the active
	 * sheets set `--thematiq-brand-name: menu` on the host (a set whose apps
	 * menu renames apps, so the bar says what the menu says), else the
	 * navigation entry's name, as always.
	 *
	 * @param {CSSStyleDeclaration} style The host's computed style.
	 * @return {string} `menu` or `navigation`.
	 * @spec openspec/changes/header-brand-name-sources/specs/workplace-header-brand/spec.md
	 */
	function nameSource(style) {
		return style.getPropertyValue('--thematiq-brand-name').trim() === 'menu'
			? 'menu'
			: 'navigation'
	}

	/**
	 * Write the name the block shows. When the sheets ask for it: the page's
	 * own name, else the menu's title; then, for every set, the name the set
	 * gives the app, else the navigation entry's name.
	 * Without any, the name element goes, never an empty name.
	 *
	 * @param {HTMLElement} host The host.
	 * @param {{name: string, appId: string}} brand The brand.
	 * @param {boolean} fromMenu Whether the sheets ask for the menu's title.
	 * @spec openspec/changes/header-brand-name-sources/specs/workplace-header-brand/spec.md
	 */
	function applyName(host, brand, fromMenu) {
		var text = host.querySelector('.thematiq-brand__text')
		if (text === null) {
			return
		}
		var wanted = wantedName(brand, fromMenu)
		var name = text.querySelector('.thematiq-brand__name')
		if (wanted === '') {
			if (name !== null) {
				text.removeChild(name)
			}
			return
		}
		name = name || appendNameElement(text)
		if (name.textContent !== wanted) {
			name.textContent = wanted
		}
	}

	/**
	 * The name to show: the page's own or the menu's when the sheets ask for it, else the set's, else the entry's.
	 *
	 * @param {{name: string, appId: string}} brand The brand.
	 * @param {boolean} fromMenu Whether the sheets ask for the menu's title.
	 * @return {string} The name, or ''.
	 */
	function wantedName(brand, fromMenu) {
		return (
			(fromMenu ? pageName() || menuTitle(brand.appId) : '')
			|| setTitle(brand.appId)
			|| brand.name
		)
	}

	/**
	 * Add the name element to the brand text.
	 *
	 * @param {HTMLElement} text The brand text element.
	 * @return {HTMLElement} The new name element.
	 */
	function appendNameElement(text) {
		var name = document.createElement('strong')
		name.className = 'thematiq-brand__name'
		text.appendChild(name)
		return name
	}

	/**
	 * Build the block: the brand link and the divider, as CnBrandBar draws them.
	 *
	 * @param {{emblem: string, caption: string, name: string, href: string}} brand The brand.
	 * @return {HTMLElement} The host element.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function buildBrand(brand) {
		var host = makeElement('div', HOST_CLASS)
		var link = makeElement('a', 'thematiq-brand')
		link.href = brand.href
		if (brand.emblem !== '') {
			link.appendChild(emblemImage(brand.emblem))
		}
		link.appendChild(brandText(brand))
		host.appendChild(link)

		var divider = makeElement('span', 'thematiq-brand__divider')
		divider.setAttribute('aria-hidden', 'true')
		host.appendChild(divider)

		return host
	}

	/**
	 * The nodes a mutation record added and removed.
	 *
	 * @param {MutationRecord} record The record.
	 * @return {Array<Node>} The added nodes, then the removed ones.
	 */
	function changedNodes(record) {
		return Array.prototype.slice
			.call(record.addedNodes)
			.concat(Array.prototype.slice.call(record.removedNodes))
	}

	/**
	 * An element with a class.
	 *
	 * @param {string} tag The tag name.
	 * @param {string} className The class.
	 * @return {HTMLElement} The element.
	 */
	function makeElement(tag, className) {
		var element = document.createElement(tag)
		element.className = className
		return element
	}

	/**
	 * The emblem beside the name. Decorative: the name already says whose app it is.
	 *
	 * @param {string} src The emblem's address.
	 * @return {HTMLElement} The image.
	 */
	function emblemImage(src) {
		var emblem = makeElement('img', 'thematiq-brand__emblem')
		emblem.src = src
		emblem.alt = ''
		return emblem
	}

	/**
	 * The text of the block: the organisation and the name, when there are any.
	 *
	 * @param {{caption: string, name: string}} brand The brand.
	 * @return {HTMLElement} The text element.
	 */
	function brandText(brand) {
		var text = makeElement('span', 'thematiq-brand__text')
		if (brand.caption !== '') {
			var caption = makeElement('span', 'thematiq-brand__caption')
			caption.textContent = brand.caption
			text.appendChild(caption)
		}
		if (brand.name !== '') {
			var name = makeElement('strong', 'thematiq-brand__name')
			name.textContent = brand.name
			text.appendChild(name)
		}
		return text
	}

	/**
	 * Whether css/header-workplace.css styles the block: its rule for the
	 * host sets `--thematiq-brand-block: 1`.
	 *
	 * @param {CSSStyleDeclaration} style The host's computed style.
	 * @return {boolean} True when the sheet's rules reach it.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function styled(style) {
		return style.getPropertyValue('--thematiq-brand-block').trim() === '1'
	}

	/**
	 * Which theming text the caption shows: `slogan` when the active sheets set
	 * `--thematiq-brand-caption: slogan` on the host (a set whose organisation
	 * differs from its brand name), else the theming name, as always.
	 *
	 * @param {CSSStyleDeclaration} style The host's computed style.
	 * @return {string} `slogan` or `name`.
	 * @spec openspec/specs/workplace-header-brand/spec.md
	 */
	function captionSource(style) {
		return style.getPropertyValue('--thematiq-brand-caption').trim() === 'slogan'
			? 'slogan'
			: 'name'
	}

	/**
	 * Show the slogan in the caption when the sheets ask for it and theming has one.
	 *
	 * @param {HTMLElement} host The host, in the bar.
	 * @param {CSSStyleDeclaration} style The host's computed style.
	 * @param {{caption: string, slogan: string}} brand The brand.
	 * @spec openspec/specs/workplace-header-brand/spec.md
	 */
	function applyCaptionSource(host, style, brand) {
		if (brand.slogan === '' || captionSource(style) !== 'slogan') {
			return
		}
		var caption = host.querySelector('.thematiq-brand__caption')
		if (caption === null) {
			caption = document.createElement('span')
			caption.className = 'thematiq-brand__caption'
			var text = host.querySelector('.thematiq-brand__text')
			text.insertBefore(caption, text.firstChild)
		}
		caption.textContent = brand.slogan
	}

	/**
	 * Draw the block on every page, unless an older CnBrandBar host already
	 * sits in the bar, and keep it first in the bar.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md
	 * @spec openspec/specs/workplace-header-brand/spec.md#requirement-one-top-bar-brand-on-every-page-req-tqwh-002
	 */
	function thematiqHeaderBrandMain() {
		if (typeof OCP === 'undefined' || !OCP.InitialState) {
			return
		}
		var header = document.getElementById('header')
		if (header === null) {
			return
		}
		var brand = resolveBrand()
		if (brand === null) {
			return
		}

		var host = buildBrand(brand)
		// Whether the sheet styles the block cannot change while the page lives, so it is read once.
		var sheetStylesBlock = null
		var fromMenu = false
		var sync = function () {
			if (document.querySelector(OWN_BRAND) !== null) {
				detachBrand(header, host)
				return
			}
			if (header.firstChild !== host) {
				header.insertBefore(host, header.firstChild)
			}
			// A browser that still holds an older css/header-workplace.css has
			// no rules for the block and would draw the emblem at full size.
			if (sheetStylesBlock === null) {
				var style = window.getComputedStyle(host)
				sheetStylesBlock = styled(style)
				if (sheetStylesBlock) {
					applyCaptionSource(host, style, brand)
					fromMenu = nameSource(style) === 'menu'
				}
			}
			if (!sheetStylesBlock) {
				detachBrand(header, host)
				return
			}
			applyName(host, brand, fromMenu)
			if (!header.hasAttribute(BRAND_ATTR)) {
				header.setAttribute(BRAND_ATTR, '')
			}
		}

		// Only a change to the bar's own children, or an app's brand coming or
		// going, can change the block. A clock or a counter elsewhere on the
		// page changes the body every second and must not re-run the sync.
		var concernsBrand = function (node) {
			return (
				node.nodeType === 1
				&& (node === host
					|| node.matches(OWN_BRAND)
					|| node.querySelector(OWN_BRAND) !== null)
			)
		}
		var relevant = function (records) {
			return records.some(function (record) {
				return (
					record.target === header
					|| changedNodes(record).some(concernsBrand)
				)
			})
		}

		sync()
		// A Conduction app mounts its own brand after this script, and a
		// re-render of the bar can drop a node it did not create.
		if (typeof MutationObserver === 'function') {
			var queued = false
			new MutationObserver(function (records) {
				if (queued || !relevant(records)) {
					return
				}
				queued = true
				window.requestAnimationFrame(function () {
					queued = false
					sync()
				})
			}).observe(document.body, { childList: true, subtree: true })
			// An app that moves between its pages without a reload renames the brand on the root.
			new MutationObserver(function () {
				if (host.parentNode !== null) {
					applyName(host, brand, fromMenu)
				}
			}).observe(document.documentElement, {
				attributes: true,
				attributeFilter: [PAGE_NAME_ATTR],
			})
		}
	}
})()
