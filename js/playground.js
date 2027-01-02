/**
 * Thematiq — component playground: the selector / stage / tokens instrument.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * This is not a page. It is built INTO the admin panel's existing token editor
 * (`/settings/admin/theming`), in the place and the shape `js/admin-mock.js`
 * demonstrated: the editor's four tabs move above the preview and become the
 * selector, a row of component chips goes under them, the preview gains a third
 * stage next to its app and login views, and choosing a component filters the
 * editor down to the tokens that component actually reads.
 *
 * Three things follow from building on the editor rather than beside it:
 *
 *  - The token rows are the editor's OWN rows, cloned. An edit is written back
 *    into the original input and re-dispatched, so `admin.js`'s dirty tracking,
 *    its reset buttons and its Save keep working untouched. There is no second
 *    store, no second save path and no merge to get wrong.
 *  - The live recolour is scoped to the preview container, not the document.
 *    The stage sits inside it and inherits from it, so dragging a colour picker
 *    repaints the component being judged and leaves the settings page around it
 *    alone.
 *  - What each component reads is DATA (`js/playground/components.json`),
 *    published by `lib/Settings/Admin.php` over the initial-state channel.
 *    This file renders it and decides nothing about it.
 *
 * Dual-mode like `js/lib/layerSwap.js`: `module.exports` under Node, so the
 * pure selection logic can be unit-tested without a DOM, and
 * `window.ThematiqPlayground` in the browser, where it also boots itself. No
 * `import`/`export`, because this app has no bundler.
 *
 * @spec openspec/specs/component-playground/spec.md
 */
;(function (root, factory) {
	var api = factory()
	if (typeof module !== 'undefined' && module.exports) {
		module.exports = api
		return
	}

	root.ThematiqPlayground = api
	if (root.document) {
		if (root.document.readyState === 'loading') {
			root.document.addEventListener('DOMContentLoaded', api.boot)
		} else {
			api.boot()
		}
	}
})(typeof window !== 'undefined' ? window : this, function () {
	'use strict'

	/**
	 * Nextcloud's `t()`, looked up at call time and safe where there is none.
	 *
	 * The stage builders are unit-tested under Node, where no `OC` global has
	 * ever been loaded. Reaching straight for the global would make a specimen
	 * that says anything throw while it is being drawn, and every inventory
	 * test would then fail for a reason that has nothing to do with the
	 * inventory. Falling back to the English source with its placeholders
	 * filled in is exactly what `l10n/en.json` carries anyway.
	 *
	 * Looked up per call rather than captured once, because this file is
	 * evaluated at load and the catalogue is registered by the page.
	 *
	 * @param {string} app The app the catalogue belongs to.
	 * @param {string} text The English source string.
	 * @param {Object} [vars] Placeholder values.
	 * @return {string} The translation, or the source with placeholders filled.
	 */
	function t(app, text, vars) {
		if (typeof window !== 'undefined' && typeof window.t === 'function') {
			return window.t(app, text, vars)
		}

		return String(text).replace(/\{(\w+)\}/g, function (whole, name) {
			if (vars === undefined || vars === null || vars[name] === undefined) {
				return whole
			}

			return String(vars[name])
		})
	}

	/**
	 * The plural twin of t(): the page's n(), or the English form with %n
	 * filled in when the catalogue is not there.
	 *
	 * @param {string} app The app the catalogue belongs to.
	 * @param {string} singular The English singular.
	 * @param {string} plural The English plural.
	 * @param {number} count The count.
	 * @return {string} The translation.
	 */
	function n(app, singular, plural, count) {
		if (typeof window !== 'undefined' && typeof window.n === 'function') {
			return window.n(app, singular, plural, count)
		}

		return (count === 1 ? singular : plural).replace('%n', String(count))
	}

	/** The chip that means "no component: show the whole tab". */
	var FULL_VIEW = 'full-view'

	/** How long boot() waits for the editor before it stops watching, in ms. */
	var BOOT_GIVE_UP = 60000

	/**
	 * The states an admin produces by pointing, which the stage therefore does
	 * NOT draw a copy of.
	 *
	 * A frozen hover is a lie told in the most confusing possible place: it
	 * sits beside the live specimen looking like a second component, an admin
	 * cannot tell which of the two is the real one, and hovering the frozen one
	 * does nothing while hovering the other one does. The real pseudo-class is
	 * already wired on every specimen, so the honest move is to draw the
	 * component once and let it be hovered.
	 *
	 * `active` is deliberately absent: on a button it means :active, but on a
	 * sidebar it means the active tab, which is a persistent state an admin
	 * picks rather than one they hold the mouse down for.
	 */
	var POINTABLE = ['hover', 'focus']

	/**
	 * The pseudo-state `rowsByState()` files callout-0 tokens under: the ones
	 * every state of a component shares.
	 *
	 * @type {{n: number, id: string, label: string}}
	 */
	var SHARED_STATE = { n: 0, id: 'all', label: 'every variant' }

	/**
	 * The Nextcloud majors the header specimen can be drawn as.
	 *
	 * The window `appinfo/info.xml` declares this app supports. 32 and 33 draw
	 * the same header — the app-menu rewrite landed in 34 — and both are listed
	 * anyway, because "my 33 will look like this" is the question an admin
	 * actually asks, and answering it with a version they did not name leaves
	 * them wondering whether it was understood.
	 *
	 * 34 and 35 do NOT draw the same header, which is why 35 is its own entry
	 * rather than a second label on the 34 one: 35 gave the bar a real centre
	 * column, turned the search trigger into a field, and grouped the waffle
	 * and the current app under one highlight.
	 */
	var HEADER_VERSIONS = [32, 33, 34, 35]

	/**
	 * Whether a state is one the admin makes rather than one the stage draws.
	 *
	 * @param {Object} stateDef The state definition.
	 * @return {boolean} True when the admin produces it by pointing.
	 */
	function isPointable(stateDef) {
		return POINTABLE.indexOf(stateDef.id) !== -1
	}

	/**
	 * The states the stage draws a specimen for.
	 *
	 * @param {Object} component The inventory entry.
	 * @return {Array<Object>} The states that get drawn.
	 */
	function drawnStates(component) {
		return (component.states || []).filter(function (stateDef) {
			return isPointable(stateDef) === false
		})
	}

	/**
	 * The sets a specimen can be picked from: a row, the container that holds
	 * its siblings, and the class the picked one wears.
	 *
	 * Order matters only where one selector could match inside another; these
	 * do not overlap. The container is named rather than assumed to be the
	 * parent, because a table row's siblings live in `tbody` and a navigation
	 * entry's in the column, not in whatever element happens to wrap them.
	 *
	 * The rest says how the pick reaches a keyboard and a screen reader, which
	 * the class alone never did (WCAG 2.1.1 and 4.1.2):
	 *
	 *  - `state` is the attribute that carries the pick, with `value` on the
	 *    picked row. `aria-selected` is only valid on a row whose `role`
	 *    supports it (a tab, an option, a table row); everything else says it
	 *    with `aria-current`, which any element may carry.
	 *  - `role` and `groupRole` give a set the widget semantics it acts out.
	 *  - `arrows` marks a composite widget: one tab stop for the whole set
	 *    (roving tabindex) and the arrow keys moving between its rows, which is
	 *    the contract a tablist or a listbox promises. `follows` moves the pick
	 *    with the focus, the way tabs do; an option waits for Enter or Space.
	 *    A set without `arrows` puts every row in the tab order instead.
	 */
	var PICKABLE = [
		{
			row: '.nldesign-pg-tab',
			group: '.nldesign-pg-tabs',
			on: 'is-active',
			role: 'tab',
			groupRole: 'tablist',
			state: 'aria-selected',
			value: 'true',
			arrows: 'horizontal',
			follows: true,
		},
		{
			row: '.nldesign-pg-nav-entry',
			group: '.nldesign-pg-nav',
			on: 'is-selected active',
			role: 'link',
			state: 'aria-current',
			value: 'page',
		},
		{
			row: '.nldesign-pg-listitem',
			group: '.nldesign-pg-list',
			on: 'is-selected active',
			state: 'aria-current',
			value: 'true',
		},
		{
			row: '.nldesign-pg-rec',
			group: '.app-content-list',
			on: 'is-selected',
			state: 'aria-current',
			value: 'true',
		},
		{
			row: '.nldesign-pg-table tbody tr',
			group: '.nldesign-pg-table tbody',
			on: 'is-selected',
			state: 'aria-selected',
			value: 'true',
		},
		{
			row: '.nldesign-pg-crumb',
			group: '.nldesign-pg-crumbs',
			on: 'is-current',
			role: 'link',
			state: 'aria-current',
			value: 'page',
		},
	]

	/**
	 * The options of the select specimen, which are chosen rather than picked:
	 * choosing one writes it into the field (see interact()). They are a
	 * listbox all the same, and wear their choice the way a picked row does.
	 */
	var OPTIONS = {
		row: '.nldesign-pg-option',
		group: '.nldesign-pg-options',
		on: 'is-selected',
		role: 'option',
		groupRole: 'listbox',
		state: 'aria-selected',
		value: 'true',
		arrows: 'vertical',
		follows: false,
	}

	/** Every set the keyboard and the accessibility tree have to reach. */
	var SETS = PICKABLE.concat([OPTIONS])

	/**
	 * What the stage reports when each specimen button is pressed.
	 *
	 * Reported on the line below the stage rather than written into the
	 * button's own label — see say(). These are the instrument SPEAKING to the
	 * admin about what the specimen just did, not text drawn inside the
	 * drawing, so they are translated like the rest of the panel's own chrome.
	 * The labels ON the specimens stay as they are: those are the content of a
	 * picture of a Nextcloud screen.
	 *
	 * A function rather than a table, because `t()` must be called when the
	 * stage is drawn — a table built at load time would freeze whatever locale
	 * happened to be registered first.
	 *
	 * @param {string} kind The button kind: primary, secondary, tertiary…
	 * @return {string} What the stage says when it is pressed.
	 */
	function buttonDone(kind) {
		if (kind === 'primary') {
			return t('thematiq', 'Saved')
		}
		if (kind === 'secondary') {
			return t('thematiq', 'Cancelled')
		}
		if (kind === 'tertiary') {
			return t('thematiq', 'Options open')
		}
		if (kind === 'error') {
			return t('thematiq', 'Deleted')
		}
		if (kind === 'success') {
			return t('thematiq', 'Approved')
		}

		return ''
	}

	/* ---------------------------------------------------------------- */
	/* Pure selection logic                                              */
	/* ---------------------------------------------------------------- */

	/**
	 * A label reduced to the form the URL hash carries.
	 *
	 * @param {string} label Any label.
	 * @return {string} Its slug.
	 */
	function slug(label) {
		return String(label)
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '')
	}

	/**
	 * The components of one editor tab, in inventory order — which is the order
	 * their chips appear in.
	 *
	 * @param {{components: Array<Object>}} inventory The component inventory.
	 * @param {string} tab An editor tab id.
	 * @return {Array<Object>} The components of that tab.
	 */
	function componentsFor(inventory, tab) {
		return ((inventory && inventory.components) || []).filter(
			function (component) {
				return component.tab === tab
			},
		)
	}

	/**
	 * One component by id.
	 *
	 * @param {{components: Array<Object>}} inventory The component inventory.
	 * @param {string} id A component id.
	 * @return {?Object} The component, or null.
	 */
	function componentById(inventory, id) {
		var found = null
		;((inventory && inventory.components) || []).forEach(function (component) {
			if (component.id === id && found === null) {
				found = component
			}
		})
		return found
	}

	/**
	 * The tokens a component reads, grouped under the state each one paints, in
	 * callout order. This is the order the filtered panel lists them in, so the
	 * rows for a state read together and the hover ones come after the resting
	 * ones rather than being scattered through the list.
	 *
	 * @param {Object} component An inventory component.
	 * @return {Array<{state: Object, tokens: Array<Object>, fixed: Array<Object>}>} Rows per state.
	 */
	function rowsByState(component) {
		var groups = (component.states || []).map(function (state) {
			return {
				state: state,
				tokens: (component.tokens || []).filter(function (token) {
					return token.callout === state.n
				}),
				fixed: (component.fixed || []).filter(function (entry) {
					return entry.callout === state.n
				}),
			}
		})

		// Callout 0 is a token every state shares — the note cards' and the
		// toasts' corner. Filed under the first state it read as belonging to
		// that one variant, so it leads the list on its own instead.
		var shared = (component.tokens || []).filter(function (token) {
			return token.callout === 0
		})
		if (shared.length > 0) {
			groups.unshift({ state: SHARED_STATE, tokens: shared, fixed: [] })
		}

		return groups
	}

	/**
	 * The selection encoded in a URL hash, when it names one this inventory has.
	 *
	 * @param {string} hash The location hash.
	 * @param {{components: Array<Object>, tabs: Array<Object>}} inventory The component inventory.
	 * @return {?{tab: string, component: string}} The selection, or null.
	 */
	function parseHash(hash, inventory) {
		var match = /^#preview=([a-z]+)\/([a-z0-9-]+)$/.exec(String(hash || ''))
		if (match === null) {
			return null
		}

		var tab = match[1]
		var known = ((inventory && inventory.tabs) || []).some(function (entry) {
			return entry.id === tab
		})
		if (known === false) {
			return null
		}

		if (match[2] === FULL_VIEW) {
			return { tab: tab, component: FULL_VIEW }
		}

		var component = componentById(inventory, match[2])
		if (component === null || component.tab !== tab) {
			return null
		}

		return { tab: tab, component: component.id }
	}

	/**
	 * The hash for a selection.
	 *
	 * @param {string} tab An editor tab id.
	 * @param {string} component A component id, or the full-view sentinel.
	 * @return {string} The hash, including its `#`.
	 */
	function hashFor(tab, component) {
		return '#preview=' + tab + '/' + component
	}

	/**
	 * The hash for a selection while a panel of the page may be open. The components panel
	 * holds the preview: a chosen tab and component go in the hash (`#preview=<tab>/<component>`,
	 * which reopens the panel), while the resting views keep the panel's own (`#components` on
	 * the first tab's full view, `#components/own` on Your components with nothing chosen).
	 * The motion panel keeps `#motion`. Any other open panel (#groups, #sets) does not hold the
	 * preview and keeps its own hash.
	 *
	 * @param {?string} panel The open panel of the page, or null.
	 * @param {string} tab An editor tab id.
	 * @param {string} component A component id, or the full-view sentinel.
	 * @return {?string} The hash, including its `#`, or null when the open panel keeps its own.
	 */
	function hashIn(panel, tab, component) {
		if (panel === 'components') {
			if (tab === OWN_TAB && (component === FULL_VIEW || component === OWN)) {
				return '#components/own'
			}
			if (tab === 'content' && component === FULL_VIEW) {
				return '#components'
			}
			return hashFor(tab, component)
		}
		if (panel === 'motion') {
			return '#motion'
		}
		if (panel !== null) {
			return null
		}
		return hashFor(tab, component)
	}

	/**
	 * The `--nldesign-*` values of the active set with the admin's current
	 * overrides folded in, as one flat `:root` block sorted by name — the shape
	 * `css/tokens/*.css` and the custom-set upload both accept.
	 *
	 * An override reaches the file through the `--nldesign-*` token that
	 * Thematiq's own `overrides.css` says the Nextcloud variable reads, so the
	 * mapping is the stylesheet's, not a second copy of it. An override with no
	 * such token cannot be expressed as a token set at all and is reported
	 * rather than dropped.
	 *
	 * That map is MANY-TO-ONE, and this direction is the one where that costs
	 * something. Four Nextcloud variables read `--nldesign-color-primary`, and
	 * `TokenRegistry` makes at least two of them editable — so an admin can
	 * override both, and the file has exactly one line to carry them. Writing
	 * each in turn left whichever came last in the file and the other nowhere
	 * at all, silently, which is the one thing this function exists not to do.
	 * One is chosen by the same rule `StockTokensService::canonical()` applies
	 * to the same map in the other direction, and the rest are reported.
	 *
	 * With a design system named, the file says so in a comment of its own, and
	 * the custom-set upload recognises it: the file is then stored as it is, on
	 * that design system, instead of being converted — which filled every token
	 * the set left out with nldesign fallbacks, so an exported theme came back
	 * as a different one.
	 *
	 * @param {Object<string, string>} tokens The resolved --nldesign-* values of the active set.
	 * @param {Object<string, string>} overrides The admin's --color-* overrides.
	 * @param {Object<string, string>} sources Map of --color-* to the --nldesign-* token it reads.
	 * @param {string} [designSystem] The design system the set is worn on.
	 * @return {{css: string, unexpressed: Array<string>, overruled: Array<Object>}}
	 *         The file, the overrides no token could carry, and the ones a
	 *         competing override took the token from.
	 */
	function exportCss(tokens, overrides, sources, designSystem) {
		var merged = {}
		Object.keys(tokens || {}).forEach(function (token) {
			merged[token] = tokens[token]
		})

		// Collected per token first, because whether an override survives is
		// not knowable until every override that reads the same token is in.
		var unexpressed = []
		var claims = {}
		var direct = {}
		Object.keys(overrides || {}).forEach(function (name) {
			// ALREADY A TOKEN, so there is nothing to map.
			//
			// `sources` runs Nextcloud variable => token, and every override
			// used to be a Nextcloud variable: the editor exposed `--color-*`
			// and nothing else. The component layer changed that — a row for
			// `--nldesign-component-header-background-color` sets the token
			// itself — and those names have no entry in a map keyed by
			// `--color-*`, so every one of them was reported as inexpressible
			// and left out of the file. An admin who set a header colour and
			// saved it as a theme got a theme with no header colour in it.
			if (name.indexOf('--nldesign-') === 0) {
				direct[name] = (overrides || {})[name]
				return
			}

			var token = (sources || {})[name]
			if (!token) {
				unexpressed.push(name)
				return
			}
			if (claims[token] === undefined) {
				claims[token] = []
			}
			claims[token].push(name)
		})

		var overruled = []
		Object.keys(claims).forEach(function (token) {
			var winner = canonicalSource(token, claims[token])
			merged[token] = (overrides || {})[winner]

			claims[token].forEach(function (name) {
				if (name !== winner) {
					overruled.push({ name: name, token: token, winner: winner })
				}
			})
		})

		// Applied after the mapped ones, so a token an admin set BY NAME beats
		// the same token reached through a Nextcloud variable. Nothing in the
		// registry makes both reachable today — the brand rows are `--color-*`
		// and the component rows are `--nldesign-component-*` — but the rule
		// wants stating rather than depending on those two lists never meeting.
		Object.keys(direct).forEach(function (token) {
			merged[token] = direct[token]
		})

		var lines = Object.keys(merged)
			.sort()
			.map(function (token) {
				return '  ' + token + ': ' + String(merged[token]).trim() + ';'
			})

		return {
			css:
				'/* NL Design — custom token set, exported from the component'
				+ ' playground. Do not edit manually. */\n'
				+ (designSystem
					? '/* thematiq-token-set: design-system='
						+ designSystem
						+ ' */\n'
					: '')
				+ ':root {\n'
				+ lines.join('\n')
				+ '\n}\n',
			unexpressed: unexpressed,
			overruled: overruled,
		}
	}

	/**
	 * Which of the Nextcloud variables reading a token gets to define it.
	 *
	 * The same rule as `StockTokensService::canonical()`, deliberately: the two
	 * halves read one map in opposite directions, and a token that took its
	 * stock value from `--color-primary` but its exported value from
	 * `--color-primary-element` would make a round-trip disagree with itself.
	 *
	 * A token's own name says what it is, so `--nldesign-color-primary` is
	 * defined by `--color-primary` and the variables that merely consume it
	 * lose. Where no variable carries the token's name the candidates are
	 * genuinely interchangeable, and sorted order decides so the file does not
	 * depend on the order the overrides happen to arrive in.
	 *
	 * @param {string} token The --nldesign-* token being written.
	 * @param {Array<string>} candidates The overridden --color-* names reading it.
	 * @return {string} The one whose value the token takes.
	 */
	function canonicalSource(token, candidates) {
		var sameName = '--' + String(token).replace(/^--nldesign-/, '')
		if (candidates.indexOf(sameName) !== -1) {
			return sameName
		}

		return candidates.slice().sort()[0]
	}

	/* ---------------------------------------------------------------- */
	/* Boot                                                              */
	/* ---------------------------------------------------------------- */

	/**
	 * Wait for admin.js to render the token editor, then build the instrument
	 * into it.
	 *
	 * The editor is fetched and rendered asynchronously, so there is nothing to
	 * attach to at DOMContentLoaded. The Save button is the marker for "the
	 * editor is fully rendered", exactly as the presentation mock used it.
	 *
	 * @return {void}
	 */
	function boot() {
		var host = document.getElementById('nldesign-token-editor')
		if (host === null) {
			return
		}

		// The editor is rendered MORE THAN ONCE. admin.js calls
		// initTokenEditor() again after a token set is applied and after
		// overrides are imported, and each call replaces the host's contents
		// wholesale. build() moves three of the editor's own elements out of it
		// — the tab strip, the actions block and the heading — so a re-render
		// hands the editor fresh copies while the moved originals stay in the
		// selector above the preview: two tab strips, and the one an admin sees
		// wired to an editor that no longer exists.
		//
		// The invariant that detects it: once build() has run, the editor does
		// NOT contain .nldesign-tabs. If it does, it has been re-rendered and
		// the instrument has to be rebuilt around it.
		var rebuilding = false
		var rebuild = function () {
			if (rebuilding === true) {
				return
			}
			rebuilding = true
			try {
				build()
			} finally {
				rebuilding = false
			}
		}

		if (document.getElementById('nldesign-save-btn') !== null) {
			rebuild()
		}

		var observer = new MutationObserver(function () {
			if (document.getElementById('nldesign-save-btn') === null) {
				return
			}
			// build() itself mutates the host, so this must only fire for a
			// strip the EDITOR owns. After a successful build there is none,
			// which is what stops this feeding itself.
			if (host.querySelector('.nldesign-tabs') === null) {
				return
			}
			rebuild()
		})
		observer.observe(host, { childList: true, subtree: true })

		// The editor is FETCHED, so it may never arrive: a failed request, a
		// 403, an admin who navigates within the page. Without this the
		// observer watches a subtree for the life of the tab, waking on every
		// mutation anything else on the settings page makes, for a button that
		// is not coming. The editor renders in well under a second when it
		// renders at all, so a minute is "this is not happening" with room to
		// spare rather than a race.
		window.setTimeout(function () {
			if (document.getElementById('nldesign-save-btn') !== null) {
				return
			}
			observer.disconnect()
		}, BOOT_GIVE_UP)
	}

	/**
	 * Read a server-provided value out of Nextcloud's initial state (ADR-004).
	 *
	 * @param {string} key The initial-state key.
	 * @param {*} fallback The value to use when the key is absent.
	 * @return {*} The decoded value, or the fallback.
	 */
	function loadState(key, fallback) {
		if (
			typeof OCP === 'undefined'
			|| !OCP.InitialState
			|| typeof OCP.InitialState.loadState !== 'function'
		) {
			return fallback
		}
		try {
			var value = OCP.InitialState.loadState('thematiq', key, fallback)
			return value === undefined || value === null ? fallback : value
		} catch (error) {
			console.error(
				'[thematiq] initial state "' + key + '" could not be read:',
				error,
			)
			return fallback
		}
	}

	/**
	 * Show a transient message without ever breaking the flow that raised it.
	 *
	 * @param {string} message The message.
	 * @return {void}
	 */
	function notify(message) {
		try {
			if (window.OCP && OCP.Toast && typeof OCP.Toast.message === 'function') {
				OCP.Toast.message(message)
				return
			}
		} catch (error) {
			// Fall through to the console.
		}
		console.info('[thematiq] ' + message)
	}

	/**
	 * Replace an element's content with specimen markup, through the inert
	 * renderer in js/lib/markupRender.js.
	 *
	 * @param {Element} target The element whose children are replaced.
	 * @param {string} html The markup.
	 *
	 * @spec exclude rendering helper; the panels it fills carry their own specs
	 */
	function renderMarkup(target, html) {
		window.NldesignMarkupRender.render(target, html)
	}

	/**
	 * Build an element.
	 *
	 * @param {string} tag The tag name.
	 * @param {string} [className] Its class.
	 * @param {string} [text] Its text content.
	 * @return {Element} The element.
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
	 * The computed value of a variable on an element.
	 *
	 * @param {Element} element The element to read from.
	 * @param {string} name The variable.
	 * @param {string} fallback The value to use when it resolves to nothing.
	 * @return {string} The computed value.
	 */
	function readVar(element, name, fallback) {
		var value = getComputedStyle(element).getPropertyValue(name).trim()
		return value !== '' ? value : fallback
	}

	/* ---------------------------------------------------------------- */
	/* The instrument                                                    */
	/* ---------------------------------------------------------------- */

	// What a previous run left OUTSIDE the editor, which a re-render cannot clear.
	function removeStaleInstrument(preview) {
		var stale = preview.parentNode.querySelector('.nldesign-pg-selector')
		if (stale !== null) {
			stale.parentNode.removeChild(stale)
		}
		var staleStage = preview.querySelector('.nldesign-pg-stage')
		if (staleStage !== null) {
			staleStage.parentNode.removeChild(staleStage)
		}
	}

	function initialState(inventory, editor, preview, tabs) {
		return {
			inventory: inventory,
			reasons: loadState('playgroundReasons', {}),
			tokens: loadState('playgroundTokens', {}),
			// What the set DECLARES, which is what an export writes. `tokens`
			// is what the instrument draws with: the set on top of
			// css/systems/nldesign/defaults.css, so exporting from it wrote
			// every nldesign default into a theme that never held them. See
			// PlaygroundStateService::getExportTokens().
			exportTokens: loadState('playgroundExportTokens', {}),
			sources: loadState('playgroundTokenSources', {}),
			// The set the page is WEARING, which a session preview changes —
			// so an export is named after the set it actually contains.
			tokenSet: loadState('playgroundSet', ''),
			// The version this instance runs, and per component the one it is
			// currently drawn as. Each starts on the running version — the one
			// you are on is the one you are asking about first — and choosing
			// another for one component leaves every other component alone.
			serverVersion: loadState('playgroundVersion', 0),
			versions: {},
			editor: editor,
			preview: preview,
			tabs: tabs,
			tab: activeTab(tabs),
			component: FULL_VIEW,
			// "Your component" (openspec/specs/own-component-preview): the set's
			// dark values for the frame's dark switch, and the saved components.
			darkTokens: loadState('playgroundDarkTokens', {}),
			ownComponents: [],
			ownCleanup: null,
			// The administrator's own --nldesign-org-* tokens by name, once loaded.
			orgTokens: null,
		}
	}

	// "Your components": a tab of their own after the shipped ones.
	function addOwnTab(tabs) {
		if (tabs.querySelector('[data-tab="' + OWN_TAB + '"]') === null) {
			var ownTab = el(
				'button',
				'nldesign-tab-btn',
				t('thematiq', 'Your components'),
			)
			ownTab.type = 'button'
			ownTab.setAttribute('data-tab', OWN_TAB)
			tabs.appendChild(ownTab)
		}
	}

	// Bound once, because build() runs again on every re-render.
	function bindPreviewLinks(preview) {
		// The app mock's typography link is a real `<a href>` as well, for its
		// hover and focus; following it would rewrite the hash the selection
		// lives in.
		if (preview.hasAttribute('data-pg-links') === false) {
			preview.setAttribute('data-pg-links', '')
			preview.addEventListener('click', function (event) {
				if (
					typeof event.target.closest === 'function'
					&& event.target.closest('.nl-mini a[href]') !== null
				) {
					event.preventDefault()
				}
			})
		}
	}

	// The breadcrumb that names the open component, next to the preview's title.
	function addCrumb(state, preview) {
		var head = preview.querySelector('.nldesign-preview-head')
		var title = head !== null ? head.querySelector('h3') : null
		state.crumb = el('span', 'nldesign-pg-crumb')
		if (title !== null) {
			title.appendChild(state.crumb)
		}
	}

	// Download, Upload and the export belong with Save.
	function moveActions(state, editor) {
		var actions = editor.querySelector('.nldesign-token-editor-actions')
		var saveBar = editor.querySelector('.nldesign-save-bar')
		var saveBtn = document.getElementById('nldesign-save-btn')
		if (actions !== null && saveBar !== null && saveBtn !== null) {
			actions.appendChild(exportButton(state))
			saveBar.insertBefore(actions, saveBtn)
		}
		state.saveBar = saveBar
	}

	// Open the tab and component the hash names.
	function wantedView(inventory) {
		return (
			parseHash(window.location.hash, inventory) || {
				tab: 'content',
				component: FULL_VIEW,
			}
		)
	}

	function openWantedView(state, tabs, inventory) {
		var wanted = wantedView(inventory)
		var wantedBtn = tabs.querySelector(
			'.nldesign-tab-btn[data-tab="' + wanted.tab + '"]',
		)
		if (wantedBtn !== null) {
			wantedBtn.click()
		} else {
			setTab(state, state.tab)
		}
		if (wanted.component !== FULL_VIEW) {
			select(state, wanted.component)
		}
	}

	/**
	 * Build the selector, the stage and the filtered token panel into the
	 * editor that admin.js has just rendered.
	 *
	 * @return {void}
	 */
	function build() {
		var editor = document.querySelector('.nldesign-token-editor')
		var preview = document.getElementById('nldesign-preview')
		var tabs = editor !== null ? editor.querySelector('.nldesign-tabs') : null
		if (editor === null || preview === null || tabs === null) {
			return
		}

		// Everything a previous run put OUTSIDE the editor, which a re-render
		// cannot clear on its own: the selector holding the moved strip and
		// heading, and the stage appended to the preview. The actions block
		// needs no cleanup — it is moved into the save bar, which lives inside
		// the editor and goes with it.
		removeStaleInstrument(preview)

		var inventory = loadState('playgroundInventory', {
			tabs: [],
			components: [],
		})
		if ((inventory.components || []).length === 0) {
			return
		}

		var state = initialState(inventory, editor, preview, tabs)

		// The selector: the editor's own tab strip, moved above the preview, with
		// the component chips under it. Moving rather than copying is what keeps
		// one set of tabs on the page — two strips that could disagree about
		// which tab is open would be worse than none.
		var selector = el('div', 'nldesign-pg-selector')
		selector.appendChild(tabs)
		// "Your components": a tab of their own after the shipped ones, so what
		// a builder makes never sits among the components Nextcloud ships.
		addOwnTab(tabs)
		makeTablist(tabs)
		state.chips = el('div', 'nldesign-pg-chips')
		// A plain group of toggle buttons, NOT a radiogroup. The semantics of a
		// radiogroup are right — one of N, exactly one on — but announcing one
		// promises the WAI-ARIA radio keyboard contract with it: a single tab
		// stop for the whole row, arrows moving between the options. These
		// chips are native buttons, so every one of them is a tab stop, and
		// there is no arrow handling; a screen-reader user told this is a
		// radiogroup would press arrows at a row that does not answer.
		// `aria-pressed` on a button describes what the row actually does and
		// needs neither roving tabindex nor arrow keys.
		state.chips.setAttribute('role', 'group')
		state.chips.setAttribute('aria-label', t('thematiq', 'Component'))
		selector.appendChild(state.chips)
		preview.parentNode.insertBefore(selector, preview)

		// The App / Login switch is absorbed by the tabs: the login tab shows the
		// login view, every other tab the app view.
		// The App / Login switch is absorbed by the tabs. Hiding it is left to
		// css/playground.css: `.nldesign-preview-switch` carries
		// `display: inline-flex`, which beats the `hidden` attribute outright.

		addCrumb(state, preview)

		bindPreviewLinks(preview)

		// The third stage, next to the app and login views.
		state.stage = el('div', 'nldesign-preview-stage nldesign-pg-stage')
		state.stage.setAttribute('data-view', 'component')
		state.stage.hidden = true
		preview.appendChild(state.stage)
		bindStage(state.stage)

		// Download and Upload act on the overrides file, so they belong with
		// Save rather than in a header of their own; the token-set export joins
		// them, because it is the third thing an admin leaves this panel with.
		moveActions(state, editor)

		// The editor's OWN heading goes to the top of the selector, so the
		// section has one. Lifting the tab strip out and leaving the heading
		// behind put "Custom token overrides" BETWEEN the specimens and the
		// rows: it read as a heading for the rows alone, and the specimens —
		// the thing the overrides are judged against, and the reason a row is
		// in the list at all — sat under no heading whatsoever.
		//
		// After the actions above, deliberately: they are looked up inside the
		// editor, and moving their container out of it first would leave
		// Download and Upload stranded in the header instead of beside Save.
		var editorHead = editor.querySelector('.nldesign-token-editor-header')
		if (editorHead !== null) {
			selector.insertBefore(editorHead, selector.firstChild)
		}

		// admin.js deactivates tab buttons by querying its OWN container, and the
		// strip no longer lives there, so it can no longer do it: the panels still
		// switch (they did not move) but the buttons would all stay active. The
		// instrument keeps them in sync, and follows with the chips and the stage.
		tabs.querySelectorAll('.nldesign-tab-btn').forEach(function (button) {
			button.addEventListener('click', function () {
				setTab(state, button.getAttribute('data-tab'))
			})
		})

		// Read before the selection below rewrites it: an own component's hash is
		// resolved once the saved components have loaded.
		var bootHash = window.location.hash
		openWantedView(state, tabs, inventory)

		loadOwnComponents(state, bootHash)
		loadOrgTokens(state)
	}

	/**
	 * Give the moved tab strip the semantics of a tablist: one tab stop, the
	 * arrow keys, Home and End moving between the tabs and opening them.
	 *
	 * @param {Element} tabs The tab strip.
	 * @return {void}
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	function makeTablist(tabs) {
		tabs.setAttribute('role', 'tablist')
		tabs.setAttribute('aria-label', t('thematiq', 'Groups of components'))
		tabs.querySelectorAll('.nldesign-tab-btn').forEach(function (button) {
			var on = button.classList.contains('active')
			button.type = 'button'
			button.setAttribute('role', 'tab')
			button.setAttribute('aria-selected', on ? 'true' : 'false')
			button.tabIndex = on ? 0 : -1
		})
		if (tabs.hasAttribute('data-pg-keys')) {
			return
		}
		tabs.setAttribute('data-pg-keys', '')
		tabs.addEventListener('keydown', function (event) {
			var buttons = Array.prototype.slice.call(
				tabs.querySelectorAll('.nldesign-tab-btn'),
			)
			var at = buttons.indexOf(document.activeElement)
			if (at === -1) {
				return
			}
			var next = nextTabIndex(event.key, at, buttons.length)
			if (next === -1) {
				return
			}
			event.preventDefault()
			buttons[next].focus()
			buttons[next].click()
		})
	}

	/**
	 * Where a key moves the focus in a horizontal tablist.
	 *
	 * @param {string} key The key pressed.
	 * @param {number} at The index of the focused tab.
	 * @param {number} count The number of tabs.
	 * @return {number} The index to move to, or -1 for a key that moves nothing.
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	function nextTabIndex(key, at, count) {
		if (key === 'ArrowRight') {
			return (at + 1) % count
		}
		if (key === 'ArrowLeft') {
			return (at - 1 + count) % count
		}
		if (key === 'Home') {
			return 0
		}
		if (key === 'End') {
			return count - 1
		}
		return -1
	}

	/**
	 * The tab the editor currently has open.
	 *
	 * @param {Element} tabs The tab strip.
	 * @return {string} The active tab id.
	 */
	function activeTab(tabs) {
		var active = tabs.querySelector('.nldesign-tab-btn.active')
		return active !== null ? active.getAttribute('data-tab') : 'login'
	}

	/**
	 * The label of a tab, taken from the button admin.js rendered, so the
	 * breadcrumb reads in the admin's own language without a second catalogue.
	 *
	 * @param {Object} state The instrument state.
	 * @param {string} tab A tab id.
	 * @return {string} Its label.
	 */
	function tabLabel(state, tab) {
		var button = state.tabs.querySelector(
			'.nldesign-tab-btn[data-tab="' + tab + '"]',
		)
		return button !== null ? button.textContent.trim() : tab
	}

	/**
	 * Switch tabs: sync the buttons, leave any open component, and redraw the
	 * chips for the new tab.
	 *
	 * @param {Object} state The instrument state.
	 * @param {string} tab The tab to open.
	 * @return {void}
	 */
	function setTab(state, tab) {
		state.tab = tab
		state.component = FULL_VIEW

		state.tabs.querySelectorAll('.nldesign-tab-btn').forEach(function (button) {
			var on = button.getAttribute('data-tab') === tab
			button.classList.toggle('active', on)
			button.setAttribute('aria-selected', on ? 'true' : 'false')
			button.tabIndex = on ? 0 : -1
		})

		// The instrument owns which panel is open, rather than leaving it to
		// admin.js's own click handler. That handler deactivates buttons by
		// querying the editor container, and the strip no longer lives there —
		// so it can no longer keep the strip and the panels agreeing. One owner
		// is the only arrangement in which they cannot disagree.
		state.editor
			.querySelectorAll('.nldesign-tab-panel')
			.forEach(function (panel) {
				panel.classList.toggle(
					'active',
					panel.getAttribute('data-panel') === tab,
				)
			})

		exitComponent(state)
		// The app-shell and login previews draw a different part of themselves
		// for each tab (css/admin.css keys on this), so a tab's full view shows
		// that tab's components rather than one picture shared by all of them.
		state.preview.setAttribute('data-pg-tab', tab)
		// The own tab opens on an empty component to build.
		if (tab === OWN_TAB) {
			select(state, OWN)
			return
		}
		showView(state, tab === 'login' ? 'login' : 'app')
		renderChips(state)
		updateCrumb(state)
		updateHash(state)
	}

	/**
	 * Show one of the preview's three stages.
	 *
	 * @param {Object} state The instrument state.
	 * @param {string} view The `data-view` to show.
	 * @return {void}
	 */
	function showView(state, view) {
		state.preview
			.querySelectorAll('.nldesign-preview-stage')
			.forEach(function (node) {
				node.hidden = node.getAttribute('data-view') !== view
			})
	}

	/**
	 * Say where in the instrument the admin is.
	 *
	 * @param {Object} state The instrument state.
	 * @return {void}
	 */
	function updateCrumb(state) {
		state.crumb.textContent =
			' · ' + tabLabel(state, state.tab) + ' · ' + crumbTitle(state)
	}

	/**
	 * The last part of the crumb: the own component's title, the shipped
	 * component's title, or the full view.
	 *
	 * @param {Object} state The instrument state.
	 * @return {string} The title.
	 */
	function crumbTitle(state) {
		var own =
			isOwnId(state.component) === true
				? ownTitle(state, state.component)
				: null
		if (own !== null) {
			return own
		}
		var component = componentById(state.inventory, state.component)
		return component !== null ? component.title : t('thematiq', 'Full view')
	}

	/**
	 * Keep the selection in the URL, so a component can be linked to and
	 * survives a reload.
	 *
	 * @param {Object} state The instrument state.
	 * @return {void}
	 */
	function updateHash(state) {
		var panels = window.ThematiqPanels
		var panel = panels !== undefined ? panels.current() : null
		var hash = hashIn(panel, state.tab, state.component)
		if (hash === null) {
			return
		}
		if (window.location.hash !== hash && isRestingView(state, panel) === false) {
			window.history.replaceState(null, '', hash)
		}
	}

	/**
	 * Whether the instrument is where the preview starts: the first tab's full
	 * view, which leaves the page's tab in the URL.
	 *
	 * @param {Object} state The instrument state.
	 * @param {?Object} panel The open panel, or null.
	 * @return {boolean} True at the starting view.
	 */
	function isRestingView(state, panel) {
		return (
			panel === null
			&& state.tab === 'content'
			&& state.component === FULL_VIEW
			&& window.location.hash.indexOf('#preview=') !== 0
		)
	}

	/**
	 * Draw the chip row for the open tab.
	 *
	 * @param {Object} state The instrument state.
	 * @return {void}
	 */
	function renderChips(state) {
		state.chips.replaceChildren()

		var entries =
			state.tab === OWN_TAB
				? ownEntries(state)
				: [{ id: FULL_VIEW, title: t('thematiq', 'Full view') }].concat(
						componentsFor(state.inventory, state.tab),
					)

		entries.forEach(function (entry) {
			var chip = el('button', 'nldesign-pg-chip', entry.title)
			chip.type = 'button'
			// Read by the hidden bold twin in css/playground.css, which holds
			// every chip at its selected width so the row cannot re-wrap under
			// the pointer when one is clicked.
			chip.setAttribute('data-label', entry.title)
			var on = entry.id === state.component
			chip.classList.toggle('on', on)
			chip.setAttribute('aria-pressed', on ? 'true' : 'false')
			chip.addEventListener('click', function () {
				select(state, entry.id)
			})
			state.chips.appendChild(chip)
		})
	}

	/**
	 * Select a chip: either back to the whole tab, or into one component.
	 *
	 * @param {Object} state The instrument state.
	 * @param {string} id A component id, or the full-view sentinel.
	 * @return {void}
	 */
	function select(state, id) {
		// The own tab has no full view and no shipped components.
		if (state.tab === OWN_TAB && isOwnId(id) === false) {
			id = OWN
		}
		if (isOwnId(id) === true) {
			state.component = id
			enterOwn(state, id)
			renderChips(state)
			updateCrumb(state)
			updateHash(state)
			return
		}

		var component = componentById(state.inventory, id)

		if (component === null || component.tab !== state.tab) {
			exitComponent(state)
			state.component = FULL_VIEW
			showView(state, state.tab === 'login' ? 'login' : 'app')
		} else {
			state.component = component.id
			enterComponent(state, component)
		}

		renderChips(state)
		updateCrumb(state)
		updateHash(state)
	}

	/* ---------------------------------------------------------------- */
	/* Your component (authoring-own-markup-preview)                     */
	/* ---------------------------------------------------------------- */

	/** The chip id of an empty "New component" stage; a saved one is `own-{slug}`. */
	var OWN = 'own'

	/** The tab that holds the builder's own components, apart from the shipped ones. */
	var OWN_TAB = 'own'

	/**
	 * Whether a selection id is the own component stage.
	 *
	 * @param {string} id A selection id.
	 * @return {boolean}
	 */
	function isOwnId(id) {
		return id === OWN || /^own-[a-z0-9-]+$/.test(String(id || ''))
	}

	/**
	 * The saved component a selection id names, or null.
	 *
	 * @param {Object} state The instrument state.
	 * @param {string} id A selection id.
	 * @return {?Object} The component.
	 */
	function ownById(state, id) {
		var found = null
		state.ownComponents.forEach(function (component) {
			if ('own-' + component.slug === id) {
				found = component
			}
		})
		return found
	}

	/**
	 * The crumb text of an own selection.
	 *
	 * @param {Object} state The instrument state.
	 * @param {string} id A selection id.
	 * @return {string}
	 */
	function ownTitle(state, id) {
		var saved = ownById(state, id)
		return saved !== null ? saved.name : t('thematiq', 'New component')
	}

	/**
	 * The chips of the "Your components" tab: "New component", then each saved one.
	 *
	 * @param {Object} state The instrument state.
	 * @return {Array<{id: string, title: string}>}
	 */
	function ownEntries(state) {
		return [{ id: OWN, title: t('thematiq', 'New component') }].concat(
			(state.ownComponents || []).map(function (component) {
				return { id: 'own-' + component.slug, title: component.name }
			}),
		)
	}

	/**
	 * Load the saved components, then open one the hash names. A slug that no longer
	 * exists is ignored, as a stale shipped component is.
	 *
	 * @param {Object} state The instrument state.
	 * @param {string} hash The location hash at boot.
	 * @return {Promise<void>}
	 */
	function loadOwnComponents(state, hash) {
		if (typeof fetch !== 'function' || typeof OC === 'undefined') {
			return Promise.resolve()
		}
		return fetch(
			OC.generateUrl('/apps/thematiq/settings/playground/components'),
			{
				headers: { requesttoken: OC.requestToken },
			},
		)
			.then(function (response) {
				return response.ok ? response.json() : { components: [] }
			})
			.then(function (data) {
				state.ownComponents = (data && data.components) || []
				renderChips(state)
				var match = /^#preview=([a-z]+)\/(own(?:-[a-z0-9-]+)?)$/.exec(
					String(hash || ''),
				)
				if (match === null) {
					return
				}
				if (match[2] !== OWN && ownById(state, match[2]) === null) {
					return
				}
				// Always in their own tab, also from a link written as
				// `#preview={tab}/own-{slug}` before they had one.
				var tabButton = state.tabs.querySelector(
					'.nldesign-tab-btn[data-tab="' + OWN_TAB + '"]',
				)
				if (tabButton === null) {
					return
				}
				if (state.tab !== OWN_TAB) {
					tabButton.click()
				}
				select(state, match[2])
			})
			.catch(function (error) {
				console.error(
					'[thematiq] own components could not be loaded:',
					error,
				)
			})
	}

	/**
	 * Open the own component stage. A stage that cannot build says so and leaves the
	 * rest of the playground working.
	 *
	 * @param {Object} state The instrument state.
	 * @param {string} id `own` or `own-{slug}`.
	 * @return {void}
	 */
	function enterOwn(state, id) {
		exitComponent(state)
		state.stage.replaceChildren()
		state.stage.removeAttribute('data-thematiq-component')
		try {
			buildOwnStage(state, ownById(state, id))
		} catch (error) {
			console.error(
				'[thematiq] the own component stage could not be built:',
				error,
			)
			state.stage.replaceChildren()
			state.stage.appendChild(
				el(
					'p',
					'nldesign-own-error',
					t('thematiq', 'Your component could not be shown.'),
				),
			)
		}
		showView(state, 'component')
	}

	/**
	 * Rewrite every url() in a rule to an absolute address.
	 *
	 * A stylesheet's url() is relative to that stylesheet. Copied into the
	 * frame's srcdoc it would resolve against the settings page instead, and
	 * `fonts/x.woff2` became `/settings/admin/fonts/x.woff2`, a 404 (#940).
	 * data: addresses are left as they are.
	 *
	 * @param {string} cssText The rule.
	 * @param {string} base The address the rule's url()s are relative to.
	 * @return {string} The rule with absolute addresses.
	 */
	function absoluteUrls(cssText, base) {
		return String(cssText).replace(
			/url\(\s*(['"]?)([^'")]+)\1\s*\)/g,
			function (whole, quote, address) {
				if (/^data:/i.test(address.trim())) {
					return whole
				}
				try {
					return 'url("' + new URL(address.trim(), base).href + '")'
				} catch (error) {
					return whole
				}
			},
		)
	}

	/**
	 * The house style's @font-face rules, from the page's readable stylesheets,
	 * with their font addresses made absolute so the frame can load them.
	 *
	 * @return {string}
	 */
	function fontFaces() {
		var rules = []
		Array.prototype.forEach.call(document.styleSheets || [], function (sheet) {
			try {
				var base = sheet.href || document.baseURI
				Array.prototype.forEach.call(sheet.cssRules || [], function (rule) {
					if (rule.type === 5) {
						rules.push(absoluteUrls(rule.cssText, base))
					}
				})
			} catch (error) {
				// A sheet from another origin cannot be read; its fonts stay out.
			}
		})
		return rules.join('\n')
	}

	/**
	 * Label a field.
	 *
	 * @param {string} id The field id.
	 * @param {string} text The label.
	 * @return {Element}
	 */
	function ownLabel(id, text) {
		var label = el('label', 'nldesign-own-label', text)
		label.setAttribute('for', id)
		// Also by id, for a code editor standing in for the field.
		label.id = id + '-label'
		return label
	}

	/**
	 * Put code editors over the HTML and CSS fields, when js/vendor/codeEditor.js
	 * is loaded (src/codeEditor.js). The fields stay in the page and keep their
	 * value, so everything that reads them works the same; without the editor, or
	 * when it fails, they stay plain text areas.
	 *
	 * @param {Element} html The HTML field.
	 * @param {Element} css The CSS field.
	 * @return {Array<{unmount: Function}>} The mounted editors.
	 */
	function mountCodeEditors(html, css) {
		var editors = window.NldesignCodeEditor
		if (!editors || typeof editors.mount !== 'function') {
			return []
		}
		var mounted = []
		try {
			mounted.push(
				editors.mount(html, {
					language: 'html',
					labelledBy: html.id + '-label',
					// As tall as the code, as TqEigenComponent draws it; the stylesheet caps it.
					height: 'auto',
				}),
			)
			mounted.push(
				editors.mount(css, {
					language: 'css',
					labelledBy: css.id + '-label',
					// As tall as the code, as TqEigenComponent draws it; the stylesheet caps it.
					height: 'auto',
				}),
			)
		} catch (error) {
			console.error('[thematiq] the code editor could not be mounted:', error)
		}
		return mounted
	}

	// The heading of the own-component stage: the component's name, or "New".
	function ownHead(saved) {
		var head = el('div', 'nldesign-own-head')
		var title = el(
			'div',
			'nldesign-pg-stage-title',
			(saved !== null ? saved.name : t('thematiq', 'New component')) + ' ',
		)
		title.appendChild(
			el('span', 'nldesign-pg-dim', '· ' + t('thematiq', 'Your component')),
		)
		head.appendChild(title)
		return head
	}

	// The HTML and CSS text areas, each under its label.
	function ownFields(saved) {
		var fields = el('div', 'nldesign-own-fields')
		fields.id = 'nldesign-own-fields'
		var html = el('textarea', 'nldesign-own-html')
		html.id = 'nldesign-own-html'
		html.rows = 6
		html.spellcheck = false
		html.value = saved !== null ? saved.html : ''
		var css = el('textarea', 'nldesign-own-css')
		css.id = 'nldesign-own-css'
		css.rows = 6
		css.spellcheck = false
		css.value = saved !== null ? saved.css : ''
		fields.appendChild(ownLabel('nldesign-own-html', t('thematiq', 'HTML')))
		fields.appendChild(html)
		fields.appendChild(ownLabel('nldesign-own-css', t('thematiq', 'CSS')))
		fields.appendChild(css)
		return { fields: fields, html: html, css: css }
	}

	// The name box with Save, and Remove for a component that is already saved.
	function ownSaveBar(state, saved) {
		var save = el('div', 'nldesign-own-save')
		save.id = 'nldesign-own-save'
		var name = el('input', 'nldesign-own-name')
		name.id = 'nldesign-own-name'
		name.type = 'text'
		name.value = saved !== null ? saved.name : ''
		// Saving is the stage's primary action, removing its destructive one.
		var saveButton = el(
			'button',
			'nldesign-btn nldesign-btn--small nldesign-own-save-btn',
			t('thematiq', 'Save component'),
		)
		saveButton.type = 'button'
		saveButton.dataset.thematiqIcon = 'save'
		save.appendChild(ownLabel('nldesign-own-name', t('thematiq', 'Name')))
		save.appendChild(name)
		save.appendChild(saveButton)
		if (saved !== null) {
			var remove = el(
				'button',
				'nldesign-btn nldesign-btn--small nldesign-own-remove',
				t('thematiq', 'Remove component'),
			)
			remove.type = 'button'
			remove.addEventListener('click', function () {
				removeOwn(state, saved)
			})
			save.appendChild(remove)
		}
		return { save: save, name: name, saveButton: saveButton }
	}

	// The dark theme switch and the note that goes with it.
	function ownDarkToggle() {
		var dark = el(
			'button',
			'nldesign-btn nldesign-btn--small nldesign-own-dark',
			t('thematiq', 'Dark theme'),
		)
		dark.type = 'button'
		dark.setAttribute('aria-pressed', 'false')
		return { dark: dark, note: ownDarkNote() }
	}

	// The note under the dark theme switch, hidden until the switch is on.
	function ownDarkNote() {
		var note = el(
			'p',
			'nldesign-own-dark-note',
			t('thematiq', "Nextcloud's own variables show your current theme."),
		)
		note.hidden = true
		return note
	}

	// The sandbox note, the removal report and the contrast list, added to the stage.
	function ownReadouts(stage) {
		var sandbox = el(
			'p',
			'nldesign-own-note',
			t(
				'thematiq',
				'Scripts do not run here, and nothing loads from outside this server.',
			),
		)
		stage.appendChild(sandbox)
		var report = el('p', 'nldesign-own-report')
		report.setAttribute('role', 'status')
		stage.appendChild(report)
		var contrast = el('ul', 'nldesign-own-contrast')
		contrast.setAttribute(
			'aria-label',
			t('thematiq', 'Contrast of your component'),
		)
		stage.appendChild(contrast)
		return { report: report, contrast: contrast }
	}

	/**
	 * Draw the stage: two fields, the dark switch, the frame, the removal report, saving.
	 *
	 * @param {Object} state The instrument state.
	 * @param {?Object} saved The saved component, or null for an empty stage.
	 * @return {void}
	 */
	function buildOwnStage(state, saved) {
		var sanitizer = window.NldesignMarkupSanitizer
		var frames = window.NldesignOwnComponentFrame
		if (!sanitizer || !frames) {
			throw new Error('the sanitiser or the frame module is not loaded')
		}

		var stage = state.stage
		// A saved component opens the way a shipped one does: its name, its
		// drawing and, under the stage, its rows. "Edit" brings the code back;
		// a new component has nothing to show yet, so it starts there.
		stage.appendChild(ownHead(saved))

		var built = ownFields(saved)
		var html = built.html
		var css = built.css
		stage.appendChild(built.fields)
		var codeEditors = mountCodeEditors(html, css)

		var toggle = ownDarkToggle()
		var dark = toggle.dark
		var darkNote = toggle.note
		stage.appendChild(dark)
		stage.appendChild(darkNote)

		var frame = frames.createFrame(
			document,
			t('thematiq', 'Your component: {name}', {
				name: saved !== null ? saved.name : t('thematiq', 'not saved'),
			}),
		)
		stage.appendChild(frame)

		var readouts = ownReadouts(stage)
		var report = readouts.report
		var contrast = readouts.contrast

		var bar = ownSaveBar(state, saved)
		var name = bar.name
		var saveButton = bar.saveButton
		stage.appendChild(bar.save)

		var names = []
		var fonts = fontFaces()

		var read = function (token) {
			if (
				dark.getAttribute('aria-pressed') === 'true'
				&& state.darkTokens[token] !== undefined
			) {
				return state.darkTokens[token]
			}
			return readVar(state.preview, token, '')
		}

		var paint = function () {
			ownContrast(contrast, names, read)
			frames.applyVars(frame, names, read)
			if (frame.contentDocument && frame.contentDocument.documentElement) {
				frame.contentDocument.documentElement.toggleAttribute(
					'data-theme-dark',
					dark.getAttribute('aria-pressed') === 'true',
				)
			}
		}

		var render = function () {
			var cleanHtml = sanitizer.sanitizeHtml(html.value)
			var cleanCss = sanitizer.sanitizeCss(css.value)
			names = frames.scanVars(cleanHtml.html, cleanCss.css)
			frame.srcdoc = frames.srcdoc(
				cleanHtml.html,
				cleanCss.css,
				fonts,
				window.location.origin,
			)
			report.textContent = removalText(
				sanitizer.merge(cleanHtml.removed, cleanCss.removed),
			)
			ownPanel(state, names, cleanCss.css + '\n' + cleanHtml.html)
			paint()
		}

		// The frame is as tall as the drawing it shows, as the board draws it
		// (the stylesheet keeps a floor under an empty one).
		var fit = function () {
			var doc = frame.contentDocument
			if (doc && doc.documentElement) {
				frame.style.height =
					Math.ceil(doc.documentElement.scrollHeight) + 2 + 'px'
			}
		}

		frame.addEventListener('load', function () {
			paint()
			fit()
		})
		html.addEventListener('input', render)
		css.addEventListener('input', render)
		dark.addEventListener('click', function () {
			var on = dark.getAttribute('aria-pressed') !== 'true'
			dark.setAttribute('aria-pressed', on ? 'true' : 'false')
			darkNote.hidden = !on
			paint()
		})
		saveButton.addEventListener('click', function () {
			saveOwn(state, name.value, html.value, css.value)
		})

		// A token edit anywhere in the editor repaints the frame without rebuilding it.
		var onEdit = function () {
			window.setTimeout(paint, 0)
		}
		state.editor.addEventListener('input', onEdit)
		state.ownCleanup = function () {
			state.editor.removeEventListener('input', onEdit)
			codeEditors.forEach(function (editor) {
				editor.unmount()
			})
		}

		render()
	}

	/**
	 * The contrast of each text and background pair the code reads, paired by name
	 * (`X-text` on `X`), measured by the server's ContrastService.
	 *
	 * @param {Element} list The list to fill.
	 * @param {Array<string>} names The scanned names.
	 * @param {Function} read name => value.
	 * @return {void}
	 */
	function ownContrast(list, names, read) {
		var pairs = names.filter(function (name) {
			return (
				/-text$/.test(name)
				&& names.indexOf(name.replace(/-text$/, '')) !== -1
			)
		})
		list.textContent = ''
		pairs.forEach(function (text) {
			var base = text.replace(/-text$/, '')
			fetch(OC.generateUrl('/apps/thematiq/api/contrast/evaluate'), {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					requesttoken: OC.requestToken,
				},
				body: JSON.stringify({
					background: read(base),
					candidates: [{ name: text, value: read(text), role: 'text' }],
				}),
			})
				.then(function (response) {
					return response.json()
				})
				.then(function (data) {
					var result = ((data && data.results) || [])[0]
					if (!result) {
						return
					}
					var verdict = result.unevaluated
						? t('thematiq', 'not evaluated')
						: result.pass
							? t('thematiq', 'passes')
							: t('thematiq', 'fails')
					list.appendChild(
						el(
							'li',
							'nldesign-own-contrast-'
								+ (result.pass ? 'pass' : 'fail'),
							t(
								'thematiq',
								'{text} on {base}: {ratio}:1, {verdict} WCAG AA',
								{
									text: text,
									base: base,
									ratio: result.ratio,
									verdict: verdict,
								},
							),
						),
					)
				})
				.catch(function () {
					// No verdict is shown rather than a guessed one.
				})
		})
	}

	/**
	 * What the sanitiser removed, in words.
	 *
	 * @param {Object<string, number>} removed Kind => count.
	 * @return {string}
	 */
	function removalText(removed) {
		var labels = removalLabels()
		var parts = Object.keys(removed).map(function (kind) {
			return removed[kind] + ' ' + (labels[kind] || kind)
		})
		return parts.length === 0
			? ''
			: t('thematiq', 'Removed: {list}', { list: parts.join(', ') })
	}

	/**
	 * What the sanitiser calls each kind of thing it removed, in the user's language.
	 *
	 * @return {Object<string, string>} The label of each removal kind.
	 */
	function removalLabels() {
		return {
			script: t('thematiq', 'script'),
			'event handler': t('thematiq', 'event handler'),
			'external address': t('thematiq', 'external address'),
			'script link': t('thematiq', 'script link'),
			link: t('thematiq', 'link'),
			element: t('thematiq', 'element'),
			attribute: t('thematiq', 'attribute'),
			import: t('thematiq', 'import'),
			'style tag': t('thematiq', 'style tag'),
		}
	}

	/** The prefix of an administrator's own tokens (openspec/specs/own-tokens). */
	var ORG_PREFIX = '--nldesign-org-'

	/**
	 * The fallback the code gives a variable: the text after the comma in its
	 * first `var(--name, …)`, or '' when it has none.
	 *
	 * @param {string} source The cleaned CSS and HTML.
	 * @param {string} name The variable.
	 * @return {string} The fallback, as written.
	 */
	function fallbackOf(source, name) {
		var escaped = name.replace(/[-]/g, '\\-')
		var match = new RegExp('var\\(\\s*' + escaped + '\\s*,').exec(source)
		if (match === null) {
			return ''
		}
		var depth = 1
		var start = match.index + match[0].length
		for (var i = start; i < source.length; i++) {
			if (source[i] === '(') {
				depth++
			} else if (source[i] === ')') {
				depth--
				if (depth === 0) {
					return source.slice(start, i).trim()
				}
			}
		}
		return ''
	}

	/**
	 * What a CSS value comes to on the preview: `var()` references in it are
	 * resolved, so `var(--nldesign-color-primary)` becomes the set's colour.
	 *
	 * @param {Object} state The instrument state.
	 * @param {string} text The value as written.
	 * @return {string} The resolved value, or the text when it cannot be resolved.
	 */
	function resolveValue(state, text) {
		if (text === '') {
			return ''
		}
		var probe = el('span')
		probe.hidden = true
		state.preview.appendChild(probe)
		probe.style.setProperty('--thematiq-probe', text)
		var value = readVar(probe, '--thematiq-probe', '')
		probe.remove()
		return value !== '' ? value : text
	}

	/**
	 * Whether a value is a colour the picker can show.
	 *
	 * @param {string} value The value.
	 * @return {boolean}
	 */
	function isColour(value) {
		var transforms = window.NldesignTokenTransforms || {}
		return (
			typeof transforms.normaliseColorForPicker === 'function'
			&& transforms.normaliseColorForPicker(value) !== null
		)
	}

	/**
	 * A request to the own-token endpoints.
	 *
	 * @param {string} method The HTTP method.
	 * @param {string} path The path under /settings/tokens/own.
	 * @param {Object} [body] The JSON body.
	 * @return {Promise<{ok: boolean, data: Object}>}
	 */
	function orgRequest(method, path, body) {
		var options = { method: method, headers: { requesttoken: OC.requestToken } }
		if (body !== undefined) {
			options.headers['Content-Type'] = 'application/json'
			options.body = JSON.stringify(body)
		}
		return fetch(
			OC.generateUrl('/apps/thematiq/settings/tokens/own' + path),
			options,
		).then(function (response) {
			return response.json().then(function (data) {
				return { ok: response.ok, data: data || {} }
			})
		})
	}

	/**
	 * Load the administrator's own tokens, then redraw an open own panel with them.
	 *
	 * @param {Object} state The instrument state.
	 * @return {Promise<void>}
	 */
	function loadOrgTokens(state) {
		if (typeof fetch !== 'function' || typeof OC === 'undefined') {
			return Promise.resolve()
		}
		return orgRequest('GET', '')
			.then(function (answer) {
				state.orgTokens = {}
				;((answer.ok && answer.data.tokens) || []).forEach(function (token) {
					state.orgTokens[token.name] = token
				})
				if (
					isOwnId(state.component) === true
					&& state.ownNames !== undefined
				) {
					ownPanel(state, state.ownNames, state.ownSource)
				}
			})
			.catch(function (error) {
				console.error('[thematiq] own tokens could not be loaded:', error)
			})
	}

	/**
	 * After an own token changed here: the "Your own tokens" list redraws too.
	 *
	 * @return {void}
	 */
	function refreshOwnTokenList() {
		var list = window.NldesignOwnTokens
		if (list && typeof list.reload === 'function') {
			list.reload()
		}
	}

	/**
	 * Make a token the code reads one of the administrator's own, starting at
	 * the value its fallback comes to.
	 *
	 * @param {Object} state The instrument state.
	 * @param {string} name The variable, `--nldesign-org-…`.
	 * @param {string} value The starting value.
	 * @return {Promise<boolean>} Whether it was added.
	 */
	function createOrgToken(state, name, value) {
		var slug = name.slice(ORG_PREFIX.length)
		return orgRequest('POST', '', {
			slug: slug,
			label: slug.replace(/-/g, ' '),
			type: isColour(value) ? 'color' : 'text',
			value: value,
		})
			.then(function (answer) {
				if (!answer.ok) {
					notify(
						answer.data.error
							|| t('thematiq', 'The token was not saved.'),
					)
					return false
				}
				state.orgTokens[name] = answer.data.token || {
					name: name,
					value: value,
				}
				notify(t('thematiq', 'Token saved.'))
				refreshOwnTokenList()
				ownPanel(state, state.ownNames, state.ownSource)
				return true
			})
			.catch(function () {
				notify(t('thematiq', 'The token was not saved.'))
				return false
			})
	}

	/**
	 * Store a new value for an own token, keeping everything else it has.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Object} token The stored token.
	 * @param {string} value The new value.
	 * @return {Promise<void>}
	 */
	function saveOrgToken(state, token, value) {
		if (value === token.value) {
			return Promise.resolve()
		}
		return orgRequest('PUT', '/' + encodeURIComponent(token.name), {
			slug: token.name.slice(ORG_PREFIX.length),
			label: token.label,
			type: token.type,
			value: value,
			darkValue: token.darkValue || '',
			description: token.description || '',
		})
			.then(function (answer) {
				if (!answer.ok) {
					notify(
						answer.data.error
							|| t('thematiq', 'The token was not saved.'),
					)
					return
				}
				state.orgTokens[token.name] = answer.data.token || token
				notify(t('thematiq', 'Token saved.'))
				refreshOwnTokenList()
			})
			.catch(function () {
				notify(t('thematiq', 'The token was not saved.'))
			})
	}

	/**
	 * The row of a `--nldesign-org-*` token the code reads. One of the
	 * administrator's own tokens can be edited here, live, and is stored when
	 * an edit is done; any other gets a button that makes it one, starting at
	 * the value of the fallback the code gives it.
	 *
	 * @param {Object} state The instrument state.
	 * @param {string} name The variable.
	 * @param {string} fallback Its fallback, as written.
	 * @return {Element} The row.
	 */
	function orgRow(state, name, fallback) {
		var token = (state.orgTokens || {})[name] || null
		var row = el('div', 'nldesign-token-row nldesign-pg-row nldesign-own-org')
		row.appendChild(orgRowLabel(token, name))
		row.appendChild(
			el('span', 'nldesign-pg-paints', t('thematiq', 'Your own token')),
		)

		if (token === null) {
			return orgNewTokenRow(state, row, name, resolveValue(state, fallback))
		}

		orgControls(state, row, token, resolveValue(state, fallback))
		return row
	}

	/**
	 * The rest of an own-token row for a variable that is not an own token
	 * yet: what it starts as, and the button that adds it.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Element} row The row, with its label already in.
	 * @param {string} name The variable.
	 * @param {string} start The resolved starting value, as written.
	 * @return {Element} The row.
	 */
	function orgNewTokenRow(state, row, name, start) {
		var value = start !== '' ? start : '#000000'
		var startText = el(
			'span',
			'',
			start !== '' ? t('thematiq', 'Starts as {value}', { value: start }) : '',
		)
		startText.setAttribute('role', 'status')
		row.appendChild(orgStartWrap(value, startText))
		row.appendChild(orgAddButton(state, name, start, startText))
		return row
	}

	/**
	 * The label and variable name of an own-token row.
	 *
	 * @param {Object|null} token The own token, when it exists.
	 * @param {string} name The variable.
	 * @return {Element} The label wrapper.
	 */
	function orgRowLabel(token, name) {
		var own = token !== null
		var wrap = el('div', 'nldesign-token-label-wrap')
		wrap.appendChild(
			el('span', 'nldesign-token-label', own ? token.label : name),
		)
		wrap.appendChild(
			el(
				'span',
				'nldesign-token-name',
				own ? name : t('thematiq', 'Not one of your own tokens yet'),
			),
		)
		return wrap
	}

	/**
	 * The colour an own token will start as, before it is added, on the same
	 * checkerboard as every other colour row, with its status text.
	 *
	 * @param {string} value The starting value.
	 * @param {Element} startText The status text.
	 * @return {Element} The wrapper.
	 */
	function orgStartWrap(value, startText) {
		var startWrap = el('span', 'nldesign-own-org-start')
		if (isColour(value) === true) {
			var preview = el('span', 'nldesign-color-swatch')
			preview.setAttribute('aria-hidden', 'true')
			var previewFill = el('span', 'nldesign-color-swatch-fill')
			previewFill.style.background = value
			preview.appendChild(previewFill)
			startWrap.appendChild(preview)
		}
		startWrap.appendChild(startText)
		return startWrap
	}

	/**
	 * The button that adds a variable to the user's own tokens.
	 *
	 * @param {Object} state The instrument state.
	 * @param {string} name The variable.
	 * @param {string} start The resolved starting value, as written; black when empty.
	 * @param {Element} startText The status text to keep in step.
	 * @return {Element} The button.
	 */
	function orgAddButton(state, name, start, startText) {
		var value = start !== '' ? start : '#000000'
		var add = el(
			'button',
			'nldesign-btn nldesign-btn--small nldesign-reset-btn',
			t('thematiq', 'Add as own token'),
		)
		add.type = 'button'
		add.disabled = state.orgTokens === undefined || state.orgTokens === null
		add.addEventListener('click', function () {
			// Say what is happening while the server stores it: a click
			// that only greys a button out reads as nothing at all.
			add.disabled = true
			add.setAttribute('aria-busy', 'true')
			add.textContent = t('thematiq', 'Adding…')
			startText.textContent = t(
				'thematiq',
				'Adding {name} to your own tokens, starting as {value}…',
				{ name: name, value: value },
			)
			createOrgToken(state, name, value).then(function (added) {
				if (added === true) {
					return
				}
				add.disabled = false
				add.removeAttribute('aria-busy')
				add.textContent = t('thematiq', 'Add as own token')
				startText.textContent =
					start !== ''
						? t('thematiq', 'Starts as {value}', { value: start })
						: ''
			})
		})
		return add
	}

	/**
	 * The opacity controls of an own colour row, as the editor draws them: a
	 * visible label, a range and a number field in percent.
	 *
	 * @param {string} label The token's label.
	 * @param {number} alpha The opacity in percent.
	 * @return {{wrap: Element, range: Element, number: Element}}
	 */
	function orgOpacity(label, alpha) {
		var wrap = el('span', 'nldesign-color-opacity')
		var caption = el(
			'span',
			'nldesign-color-opacity-label',
			t('thematiq', 'Opacity'),
		)
		caption.setAttribute('aria-hidden', 'true')
		var range = el('input', 'nldesign-color-alpha')
		range.type = 'range'
		var number = el('input', 'nldesign-color-alpha-number')
		number.type = 'number'
		;[range, number].forEach(function (field) {
			field.min = '0'
			field.max = '100'
			field.step = '1'
			field.value = String(alpha)
		})
		range.setAttribute(
			'aria-label',
			t('thematiq', 'Opacity of {label}', { label: label }),
		)
		number.setAttribute(
			'aria-label',
			t('thematiq', 'Opacity of {label} in percent', { label: label }),
		)
		var unit = el('span', 'nldesign-color-opacity-unit', '%')
		unit.setAttribute('aria-hidden', 'true')
		wrap.appendChild(caption)
		wrap.appendChild(range)
		wrap.appendChild(number)
		wrap.appendChild(unit)
		return { wrap: wrap, range: range, number: number }
	}

	// A colour value split into its hex and alpha, or null for anything else.
	function orgSplit(colour, value) {
		var transforms = window.NldesignTokenTransforms || {}
		if (colour && typeof transforms.splitAlpha === 'function') {
			return transforms.splitAlpha(value)
		}
		return null
	}

	// The colour swatch of an organisation token: the fill and the picker in it.
	function orgSwatch(token, parts) {
		var swatch = el('span', 'nldesign-color-swatch')
		var fill = el('span', 'nldesign-color-swatch-fill')
		fill.style.background = token.value
		var picker = el('input', 'nldesign-color-picker')
		picker.type = 'color'
		picker.setAttribute(
			'aria-label',
			t('thematiq', 'Color picker for {label}', { label: token.label }),
		)
		picker.value = parts !== null ? parts.hex : '#000000'
		swatch.appendChild(fill)
		swatch.appendChild(picker)
		return { swatch: swatch, fill: fill, picker: picker }
	}

	// The reset button of an organisation token row.
	function orgResetButton(token, fallbackValue) {
		var reset = el(
			'button',
			'nldesign-btn nldesign-btn--small nldesign-reset-btn',
		)
		var resetIcon = el('span', 'nldesign-reset-icon')
		resetIcon.setAttribute('aria-hidden', 'true')
		reset.appendChild(resetIcon)
		var resetGlyph = el('span', 'nldesign-reset-glyph', '↺')
		resetGlyph.setAttribute('aria-hidden', 'true')
		reset.appendChild(resetGlyph)
		reset.type = 'button'
		// Without a fallback in the code there is no value to go back to.
		reset.disabled = fallbackValue === ''
		reset.title = t('thematiq', 'Reset to default')
		reset.setAttribute(
			'aria-label',
			t('thematiq', 'Reset {label} to default', { label: token.label }),
		)
		return reset
	}

	/**
	 * The controls of an own token's row, the same as an editor row's: for a
	 * colour the swatch that is its picker, the text field and the opacity; for
	 * any other type the text field; and the reset button, which puts back the
	 * value the code's fallback comes to. Every edit shows live on the preview
	 * the frame reads, and is stored once it is done.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Element} row The row to fill.
	 * @param {Object} token The stored token.
	 * @param {string} fallbackValue What the code's fallback comes to.
	 * @return {void}
	 */
	function orgControls(state, row, token, fallbackValue) {
		var transforms = window.NldesignTokenTransforms || {}
		var name = token.name
		var colour = token.type === 'color'
		var controls = el('div', 'nldesign-color-input-wrap')
		var text = el(
			'input',
			colour ? 'nldesign-color-text' : 'nldesign-text-input',
		)
		text.type = 'text'
		text.value = token.value
		text.setAttribute('aria-label', token.label)
		var fill = null
		var picker = null
		var opacity = null
		var parts = orgSplit(colour, token.value)

		if (colour) {
			var drawn = orgSwatch(token, parts)
			fill = drawn.fill
			picker = drawn.picker
			controls.appendChild(drawn.swatch)
		}
		controls.appendChild(text)
		if (colour && typeof transforms.joinAlpha === 'function') {
			opacity = orgOpacity(token.label, parts !== null ? parts.alpha : 100)
			controls.appendChild(opacity.wrap)
		}
		row.appendChild(controls)

		var reset = orgResetButton(token, fallbackValue)
		row.appendChild(reset)

		var show = function (value) {
			state.preview.style.setProperty(name, value)
			if (fill !== null) {
				fill.style.background = value
			}
		}
		var store = function () {
			saveOrgToken(state, state.orgTokens[name], text.value.trim())
		}
		// The picker and the opacity follow a typed value they can show.
		var follow = function (value) {
			var split = orgSplit(colour, value)
			if (split === null) {
				return
			}
			picker.value = split.hex
			if (opacity !== null) {
				opacity.range.value = String(split.alpha)
				opacity.number.value = String(split.alpha)
			}
		}
		var joined = function (alpha) {
			return opacity !== null
				? transforms.joinAlpha(picker.value, alpha)
				: picker.value
		}

		text.addEventListener('input', function () {
			show(text.value.trim())
			follow(text.value.trim())
		})
		text.addEventListener('change', store)
		if (picker !== null) {
			picker.addEventListener('input', function () {
				text.value = joined(opacity !== null ? opacity.range.value : 100)
				show(text.value)
			})
			picker.addEventListener('change', store)
		}
		if (opacity !== null) {
			;[opacity.range, opacity.number].forEach(function (field) {
				field.addEventListener('input', function () {
					opacity.range.value = field.value
					opacity.number.value = field.value
					text.value = joined(field.value)
					show(text.value)
				})
				field.addEventListener('change', store)
			})
		}
		reset.addEventListener('click', function () {
			text.value = fallbackValue
			show(fallbackValue)
			follow(fallbackValue)
			store()
		})
	}

	/**
	 * The token list beside the own stage: the names the code reads. An editor token
	 * gets its editor row, an own `--nldesign-org-*` token a row of its own, and any
	 * other name its value and a read-only note.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Array<string>} names The scanned names.
	 * @param {string} source The cleaned CSS and HTML, for the fallbacks they give.
	 * @return {void}
	 */
	function ownPanel(state, names, source) {
		state.ownNames = names
		state.ownSource = source
		var open = state.editor.querySelector('.nldesign-pg-panel')
		if (open !== null) {
			open.remove()
		}
		var panel = state.editor.querySelector(
			'.nldesign-tab-panel[data-panel="' + state.tab + '"]',
		)
		if (panel !== null) {
			panel.classList.add('nldesign-pg-hidden')
		}

		var filtered = el('div', 'nldesign-pg-panel nldesign-own-panel')
		filtered.appendChild(
			el(
				'div',
				'nldesign-pg-panel-head',
				names.length === 0
					? t(
							'thematiq',
							'Your code reads no tokens yet. Use var(--nldesign-…) in it.',
						)
					: n(
							'thematiq',
							'Your code reads %n token. A value from the token set is changed at the component or the token itself.',
							'Your code reads %n tokens. A value from the token set is changed at the component or the token itself.',
							names.length,
						),
			),
		)
		names.forEach(function (name) {
			var editable = state.editor.querySelector(
				'.nldesign-token-row[data-token-row="' + name + '"]',
			)
			if (editable !== null) {
				filtered.appendChild(
					cloneRow(state, {
						name: name,
						paints: t('thematiq', 'Read by your component'),
					}),
				)
				return
			}
			if (name.indexOf(ORG_PREFIX) === 0) {
				filtered.appendChild(
					orgRow(state, name, fallbackOf(source || '', name)),
				)
				return
			}
			var row = el(
				'div',
				'nldesign-token-row nldesign-pg-row nldesign-own-readonly',
			)
			var wrap = el('div', 'nldesign-token-label-wrap')
			wrap.appendChild(el('span', 'nldesign-token-label', name))
			wrap.appendChild(
				el(
					'span',
					'nldesign-token-name',
					(readVar(state.preview, name, '') || t('thematiq', 'not set'))
						+ ' · '
						+ t(
							'thematiq',
							'Read-only here: this comes from the token set',
						),
				),
			)
			row.appendChild(wrap)
			filtered.appendChild(row)
		})

		placePanel(state, filtered, panel)
	}

	/**
	 * Save the stage under a name.
	 *
	 * @param {Object} state The instrument state.
	 * @param {string} name The name.
	 * @param {string} html The HTML, raw.
	 * @param {string} css The CSS, raw.
	 * @return {Promise<void>}
	 */
	function saveOwn(state, name, html, css) {
		return fetch(
			OC.generateUrl('/apps/thematiq/settings/playground/components'),
			{
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					requesttoken: OC.requestToken,
				},
				body: JSON.stringify({ name: name, html: html, css: css }),
			},
		)
			.then(function (response) {
				return response.json().then(function (data) {
					return { ok: response.ok, data: data || {} }
				})
			})
			.then(function (answer) {
				if (!answer.ok) {
					notify(
						answer.data.error
							|| t('thematiq', 'The component was not saved.'),
					)
					return
				}
				var stored = answer.data.component
				state.ownComponents = state.ownComponents
					.filter(function (c) {
						return c.slug !== stored.slug
					})
					.concat([stored])
				notify(t('thematiq', 'Component saved.'))
				select(state, 'own-' + stored.slug)
			})
			.catch(function () {
				notify(t('thematiq', 'The component was not saved.'))
			})
	}

	/**
	 * Remove a saved component.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Object} saved The component.
	 * @return {Promise<void>}
	 */
	function removeOwn(state, saved) {
		return fetch(
			OC.generateUrl(
				'/apps/thematiq/settings/playground/components/'
					+ encodeURIComponent(saved.slug),
			),
			{ method: 'DELETE', headers: { requesttoken: OC.requestToken } },
		).then(function () {
			state.ownComponents = state.ownComponents.filter(function (c) {
				return c.slug !== saved.slug
			})
			select(state, OWN)
		})
	}

	/**
	 * Enter a component: draw its stage, hide the tab's full token list, and put
	 * the rows it actually reads in its place.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Object} component The component to enter.
	 * @return {void}
	 */
	function enterComponent(state, component) {
		exitComponent(state)
		renderStage(state, component)
		showView(state, 'component')

		// By the tab this instrument has open, not by `.active`: the class is
		// written by two hands (admin.js's handler and setTab above), and the
		// panel that must be replaced is the one whose tokens the chip belongs
		// to, whatever the class says.
		var panel = state.editor.querySelector(
			'.nldesign-tab-panel[data-panel="' + state.tab + '"]',
		)
		if (panel !== null) {
			panel.classList.add('nldesign-pg-hidden')
		}

		var filtered = el('div', 'nldesign-pg-panel')
		filtered.appendChild(panelHead(state, component))

		var groupsDrawn = 0
		rowsByState(component).forEach(function (group) {
			if (group.tokens.length === 0 && group.fixed.length === 0) {
				return
			}
			// A component made of variants — one card or toast per type — puts
			// a rule between them, so it is clear which rows belong together.
			if (component.separateStates === true && groupsDrawn > 0) {
				filtered.appendChild(el('hr', 'nldesign-pg-rowsep'))
			}
			groupsDrawn++
			group.tokens.forEach(function (spec) {
				// A token only one version reads — the note cards' `-rgb` fills
				// exist on Nextcloud 32 alone — is offered while that version is
				// the one drawn, and nowhere else: a row that moves nothing on
				// the instance being themed is a control that does nothing.
				if (
					spec.until !== undefined
					&& versionOf(state, component) > spec.until
				) {
					return
				}
				filtered.appendChild(cloneRow(state, spec))
			})
			group.fixed.forEach(function (spec) {
				filtered.appendChild(fixedRow(state, spec))
			})
		})

		var related = relatedInternal(state)
		if (related.length > 0) {
			filtered.appendChild(advancedGroup(state, related))
		}

		placePanel(state, filtered, panel)
	}

	/**
	 * Whether a selector an internal token is declared on matches an element in
	 * the stage. Vue scope attributes and pseudo-classes are dropped first, since
	 * a specimen carries neither. `body`, `html` and `:root` reach every
	 * component, so they say nothing about this one.
	 *
	 * @param {Element} root The stage.
	 * @param {string} selector The selector.
	 * @return {boolean}
	 */
	function reaches(root, selector) {
		var plain = String(selector)
			.replace(/\[data-v-[a-z0-9]+\]/gi, '')
			.replace(/::?[a-z-]+(\([^)]*\))?/gi, '')
			.trim()
		if (plain === '' || /^(body|html)$/i.test(plain)) {
			return false
		}
		try {
			return root.querySelector(plain) !== null
		} catch (error) {
			return false
		}
	}

	/**
	 * The component variables that reach the open component: the internal tokens
	 * declared on an element its stage draws.
	 *
	 * @param {Object} state The instrument state.
	 * @return {Array<string>} The token names, sorted.
	 */
	function relatedInternal(state) {
		var groups = window.NldesignTokenGroups
		if (!groups || typeof groups.internal !== 'function') {
			return []
		}
		var internal = groups.internal() || {}
		return Object.keys(internal)
			.filter(function (name) {
				return (internal[name].selectors || []).some(function (selector) {
					return reaches(state.stage, selector)
				})
			})
			.sort()
	}

	/**
	 * A collapsed "Advanced" group under a component's rows, holding the
	 * component variables that reach it. Its rows are built the first time it
	 * opens, as the editor's own groups are.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Array<string>} names The token names.
	 * @return {Element} The group.
	 */
	function advancedGroup(state, names) {
		var group = el('div', 'nldesign-pg-advanced')
		var heading = el('h4', 'nldesign-token-group-heading')
		var toggle = el(
			'button',
			'nldesign-token-group-toggle',
			t('thematiq', 'Advanced') + ' ',
		)
		toggle.type = 'button'
		toggle.setAttribute('aria-expanded', 'false')
		toggle.setAttribute('aria-controls', 'nldesign-pg-advanced-panel')
		toggle.appendChild(
			el('span', 'nldesign-token-group-count', '(' + names.length + ')'),
		)
		var panel = el('div', 'nldesign-pg-advanced-panel')
		panel.id = 'nldesign-pg-advanced-panel'
		panel.hidden = true

		toggle.addEventListener('click', function () {
			var open = toggle.getAttribute('aria-expanded') !== 'true'
			if (open === true && panel.childNodes.length === 0) {
				names.forEach(function (name) {
					window.NldesignTokenGroups.ensureRow(name)
					panel.appendChild(cloneRow(state, { name: name, paints: '' }))
				})
			}
			toggle.setAttribute('aria-expanded', open === true ? 'true' : 'false')
			panel.hidden = open !== true
		})

		heading.appendChild(toggle)
		group.appendChild(heading)
		group.appendChild(panel)
		return group
	}

	/**
	 * Put a component's rows where the tab's own list was, so they come
	 * before the editor's component-variable groups rather than after them.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Element} filtered The component's rows.
	 * @param {?Element} panel The tab panel they stand in for.
	 * @return {void}
	 */
	function placePanel(state, filtered, panel) {
		// The editor's component-variable groups belong to no one component, so
		// they leave while one is open; css/playground.css hides them.
		state.editor.classList.add('nldesign-pg-in-component')
		if (panel !== null) {
			panel.after(filtered)
		} else if (state.saveBar !== null) {
			state.editor.insertBefore(filtered, state.saveBar)
		} else {
			state.editor.appendChild(filtered)
		}
	}

	/**
	 * The head of the filtered panel: how many tokens this component reads, and
	 * the way back to all of the tab's tokens.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Object} component The open component.
	 * @return {Element} The head row.
	 */
	function panelHead(state, component) {
		var head = el('div', 'nldesign-pg-panel-head')

		// `t` with a placeholder rather than `n`: nothing else in this app calls
		// `n`, and a plural helper that is never exercised elsewhere is not
		// worth discovering is unavailable at the moment a panel has to render.
		var count = el('span')
		count.appendChild(
			el(
				'strong',
				'',
				t('thematiq', '{count} tokens', {
					count: (component.tokens || []).length,
				}),
			),
		)
		count.appendChild(document.createTextNode(' · ' + component.title))
		head.appendChild(count)

		// No "show all N tokens of <tab>" link here. The chip row above the
		// stage already carries "Volledig overzicht" as its first chip, which
		// is the same destination and the place an admin is already looking to
		// change what the stage shows.
		return head
	}

	/**
	 * Leave whatever component is open.
	 *
	 * @param {Object} state The instrument state.
	 * @return {void}
	 */
	function exitComponent(state) {
		if (typeof state.ownCleanup === 'function') {
			state.ownCleanup()
			state.ownCleanup = null
		}
		var open = state.editor.querySelector('.nldesign-pg-panel')
		if (open !== null) {
			open.remove()
		}
		state.editor.classList.remove('nldesign-pg-in-component')
		state.editor
			.querySelectorAll('.nldesign-tab-panel.nldesign-pg-hidden')
			.forEach(function (panel) {
				panel.classList.remove('nldesign-pg-hidden')
			})
	}

	/**
	 * A copy of the REAL token row, numbered and annotated with what it paints.
	 *
	 * Edits flow back into the original inputs and are re-dispatched there, so
	 * admin.js's dirty tracking, its custom-value badge and its Save see exactly
	 * what they would have seen if the admin had typed in the full list. The
	 * value is also set on the preview container, whose subtree the stage reads,
	 * so the component repaints as the value changes.
	 *
	 * @param {Object} state The instrument state.
	 * @param {{name: string, paints: string}} spec The token to clone.
	 * @return {Element} The cloned row.
	 */
	function cloneRow(state, spec) {
		var original = state.editor.querySelector(
			'.nldesign-token-row[data-token-row="' + spec.name + '"]',
		)

		if (original === null) {
			// The inventory is held to the registry by a unit test, so this is
			// not an expected state; it is rendered rather than skipped because a
			// silently missing row is how a panel starts lying about a component.
			var missing = el('div', 'nldesign-token-row nldesign-pg-row')
			var wrap = el('div', 'nldesign-token-label-wrap')
			wrap.appendChild(el('span', 'nldesign-token-label', spec.name))
			wrap.appendChild(
				el(
					'span',
					'nldesign-token-name',
					t('thematiq', 'not in the token registry'),
				),
			)
			missing.appendChild(wrap)
			return missing
		}

		var row = original.cloneNode(true)
		row.classList.add('nldesign-pg-row')
		row.removeAttribute('data-token-row')
		// The token stays named on the clone, under another attribute: the
		// original keeps `data-token-row` to itself (markDirty finds rows by
		// it), but admin.js's lock refresh needs the name to lock this row too.
		row.setAttribute('data-pg-token', spec.name)

		var labelWrap = row.querySelector('.nldesign-token-label-wrap')
		if (labelWrap !== null) {
			labelWrap.parentNode.insertBefore(
				el('span', 'nldesign-pg-paints', spec.paints),
				labelWrap.nextSibling,
			)
		}

		row.querySelectorAll('input[data-token]').forEach(function (input) {
			input.addEventListener('input', function () {
				copyToTwin(original, input)
				// Both directions, the way admin.js does it on the originals.
				// Mirroring only picker → text left the swatch beside a
				// hand-typed hex showing the previous colour, which is the one
				// thing in the row that is not a number an admin can check.
				var value = tokenValueOf(input)
				syncColourPair(row, input, value)

				state.preview.style.setProperty(spec.name, value)

				// markDirty() puts the custom-value badge on the row it finds
				// by `data-token-row`, which is always the ORIGINAL — and the
				// original is hidden while a component is open. Without this
				// the badge appears only after leaving and re-entering the
				// component, so the one row the admin is looking at is the one
				// that never says the token is overridden.
				mirrorBadge(original, row)
			})
		})

		wireReset(state, row, original, spec)

		return row
	}

	// The editor's own input that matches a clone's input takes its value, so
	// the save still reads the original.
	function copyToTwin(original, input) {
		var twin = original.querySelector(
			'input.' + input.className.split(' ')[0] + '[data-token]',
		)
		if (twin !== null && twin.value !== input.value) {
			twin.value = input.value
			twin.dispatchEvent(new Event('input', { bubbles: true }))
		}
	}

	// On an `rgb` row the picker reports #RRGGBB but the token holds the bare
	// `r, g, b` triplet, so the value is converted once and everything that
	// writes afterwards writes the converted one.
	function tokenValueOf(input) {
		var transforms = window.NldesignTokenTransforms || {}
		if (
			input.type === 'color'
			&& input.dataset.format === 'rgb'
			&& typeof transforms.hexToRgbTriplet === 'function'
		) {
			return transforms.hexToRgbTriplet(input.value) || input.value
		}
		return input.value
	}

	// The picker and the text box of one colour row follow each other.
	function syncColourPair(row, input, value) {
		var transforms = window.NldesignTokenTransforms || {}
		var text = row.querySelector('.nldesign-color-text')
		if (input.type === 'color' && text !== null) {
			text.value = value
		}
		var swatch = row.querySelector('.nldesign-color-picker')
		if (input.type !== 'text' || swatch === null) {
			return
		}
		var typed = input.value.trim()
		if (/^#[0-9a-fA-F]{6}$/.test(typed) === true) {
			swatch.value = typed
		} else if (
			swatch.dataset.format === 'rgb'
			&& typeof transforms.normaliseColorForPicker === 'function'
			&& transforms.normaliseColorForPicker(typed) !== null
		) {
			swatch.value = transforms.normaliseColorForPicker(typed)
		}
	}

	/**
	 * Carry the "this token is overridden" badge from the real row onto the
	 * clone, in both directions — admin.js adds it on an edit and removes it on
	 * a reset, and the clone is the row that is actually on screen.
	 *
	 * @param {Element} original The editor's own row.
	 * @param {Element} row The cloned row.
	 * @return {void}
	 */
	function mirrorBadge(original, row) {
		var label = row.querySelector('.nldesign-token-label')
		if (label === null) {
			return
		}

		var wanted = original.querySelector('.nldesign-token-custom-badge')
		var here = label.querySelector('.nldesign-token-custom-badge')

		if (wanted !== null && here === null) {
			label.appendChild(wanted.cloneNode(true))
			return
		}
		if (wanted === null && here !== null) {
			here.remove()
		}
	}

	/**
	 * The cloned row's reset button drives the real one, then copies the values
	 * it restored back into the clone.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Element} row The cloned row.
	 * @param {Element} original The editor's own row.
	 * @param {{name: string}} spec The token.
	 * @return {void}
	 */
	function wireReset(state, row, original, spec) {
		var reset = row.querySelector('.nldesign-reset-btn')
		var originalReset = original.querySelector('.nldesign-reset-btn')
		if (reset === null || originalReset === null) {
			return
		}

		reset.addEventListener('click', function (event) {
			event.preventDefault()
			// The real reset also puts the preview back — on the saved value when
			// there is one — and `state.preview` is the element it writes on.
			// Clearing the property here as well threw that saved value away.
			originalReset.click()

			// After the real reset has run: whatever it put back is the truth.
			window.setTimeout(function () {
				original
					.querySelectorAll('input[data-token]')
					.forEach(function (source) {
						var target = row.querySelector(
							'input.' + source.className.split(' ')[0],
						)
						if (target !== null) {
							target.value = source.value
						}
					})
				mirrorBadge(original, row)
			}, 0)
		})
	}

	/**
	 * A row for something this component's look depends on that has no token at
	 * all: it carries the reason code the converter uses for the same fact, so
	 * the panel and an import report explain it in the same words.
	 *
	 * @param {Object} state The instrument state.
	 * @param {{what: string, why: string, code: string}} spec The fixed fact.
	 * @return {Element} The row.
	 */
	function fixedRow(state, spec) {
		var row = el(
			'div',
			'nldesign-token-row nldesign-pg-row nldesign-pg-row-fixed',
		)

		var wrap = el('div', 'nldesign-token-label-wrap')
		wrap.appendChild(el('span', 'nldesign-token-label', spec.what))
		wrap.appendChild(
			el('span', 'nldesign-token-name', t('thematiq', 'no token')),
		)
		row.appendChild(wrap)

		var why = el(
			'span',
			'nldesign-pg-why',
			(state.reasons[spec.code] || spec.why) + ' ',
		)
		why.appendChild(el('code', '', spec.code))
		row.appendChild(why)

		return row
	}

	/* ---------------------------------------------------------------- */
	/* Vue scope attributes                                              */
	/* ---------------------------------------------------------------- */

	/**
	 * Why the specimens are no longer drawn.
	 *
	 * The settings page this instrument lives on already loads the shipped CSS
	 * for the components the specimens stand for: `dist/theming-settings-admin.css`
	 * pulls in the NcButton, NcInputField and NcCheckboxRadioSwitch chunks. Every
	 * rule in them is Vue-scoped — `.button-vue[data-v-00a99684]`,
	 * `.input-field__label[data-v-8e16cbb5]` — so the only thing keeping them off
	 * a specimen that already carries the right class names is an attribute.
	 *
	 * The hash is per BUNDLE, not per release: the same NcButton is
	 * `data-v-00a99684` in the settings bundle and `data-v-29ac0caf` in the one
	 * the login page loads. That is exactly why it is read at runtime out of the
	 * sheets THIS page has, instead of being written down here.
	 *
	 * @type {?Object<string, Array<string>>}
	 */
	var scopes = null

	/**
	 * Every scope attribute each class name is styled under, read out of the
	 * stylesheets this page has loaded.
	 *
	 * A class can appear under more than one hash — `material-design-icon` is
	 * scoped separately in every component that draws an icon — and an element
	 * may legitimately carry several, which is what Vue itself does at the root
	 * of a child component. So this collects all of them.
	 *
	 * @param {Document} [doc] The document to read; the page's own by default.
	 * @return {Object<string, Array<string>>} Class name → scope attributes.
	 */
	function componentScopes(doc) {
		var found = {}
		var sheets = (doc || document).styleSheets
		for (var i = 0; i < sheets.length; i++) {
			var rules = null
			try {
				rules = sheets[i].cssRules
			} catch (error) {
				// A stylesheet from another origin. Nextcloud serves all of its
				// own from this one, so this is never a sheet we wanted.
				continue
			}
			collectScopes(rules, found)
		}
		return found
	}

	/**
	 * Walk a rule list and record the scope attribute of every scoped class
	 * selector in it.
	 *
	 * @param {CSSRuleList} rules The rules to walk.
	 * @param {Object<string, Array<string>>} found The map to fill.
	 * @return {void}
	 */
	function collectScopes(rules, found) {
		if (!rules) {
			return
		}
		for (var i = 0; i < rules.length; i++) {
			var rule = rules[i]

			// An @import is a rule whose content is a whole other stylesheet,
			// reached through `styleSheet` and NOT through `cssRules`. That is
			// not an edge case here: Nextcloud's settings bundle is one <link>
			// whose entire body is a list of @imports, one per component chunk,
			// so a walker that follows only `cssRules` finds nothing at all in
			// it — and every specimen then renders unstamped, which reads as a
			// theme that has stopped working rather than as a bug in here.
			if (rule.styleSheet) {
				collectImported(rule, found)
				continue
			}

			// The SELECTOR is read first, and the descent is not an else.
			//
			// Since CSS Nesting shipped, CSSStyleRule inherits cssRules from
			// CSSGroupingRule, so every plain style rule carries one — an empty
			// list, which is still truthy. A walker that tested cssRules first
			// therefore sent EVERY style rule down the grouping branch and
			// never reached a selector at all, which meant no specimen was ever
			// stamped in a real browser. It read as correct here because the
			// only rules that reach this in a test are hand-built objects that
			// have no cssRules of their own.
			//
			// A nested style rule is both things at once — it has a selector
			// AND children — so both branches run, and neither continues past
			// the other.
			if (rule.cssRules && rule.cssRules.length > 0) {
				// Media and supports blocks, where the dark halves of these
				// components live, and since Nesting, nested style rules.
				collectScopes(rule.cssRules, found)
			}

			if (!rule.selectorText) {
				continue
			}
			recordScopes(rule.selectorText, found)
		}
	}

	// An @import's stylesheet can belong to another origin, and reading its
	// rules then throws: nothing we wanted.
	function collectImported(rule, found) {
		try {
			collectScopes(rule.styleSheet.cssRules, found)
		} catch (error) {
			// Another origin.
		}
	}

	// Every `.class[data-v-hash]` in a selector, noted once per class.
	function recordScopes(selectorText, found) {
		var pattern = /\.([A-Za-z0-9_-]+)\[(data-v-[0-9a-f]+)\]/g
		var match = pattern.exec(selectorText)
		while (match !== null) {
			if (found[match[1]] === undefined) {
				found[match[1]] = []
			}
			if (found[match[1]].indexOf(match[2]) === -1) {
				found[match[1]].push(match[2])
			}
			match = pattern.exec(selectorText)
		}
	}

	/**
	 * Put the scope attributes on a freshly drawn specimen.
	 *
	 * @param {Element} root The subtree to stamp.
	 * @param {Object<string, Array<string>>} map Class name → scope attributes.
	 * @return {void}
	 */
	function applyScopes(root, map) {
		var nodes = root.querySelectorAll('*')
		for (var i = 0; i < nodes.length; i++) {
			var node = nodes[i]
			for (var j = 0; j < node.classList.length; j++) {
				var attributes = map[node.classList[j]]
				if (attributes === undefined) {
					continue
				}
				for (var k = 0; k < attributes.length; k++) {
					node.setAttribute(attributes[k], '')
				}
			}
		}
	}

	/**
	 * The scope map for the stage currently being built.
	 *
	 * The memo lives for one `renderStage()` call, which invalidates it before
	 * it draws, and NOT for the life of the page. Caching until the map came
	 * back empty was not enough: `build()` runs off a MutationObserver on the
	 * editor render, which is not synchronised with stylesheet loading, so the
	 * common shape of a sheet still in flight is some sheets parsed and one
	 * not — a map that is non-empty and missing exactly the classes of the
	 * late chunk. That map passed the emptiness test and was then kept, and
	 * every specimen from the late chunk drew unstamped with no warning.
	 *
	 * Re-reading costs one regex walk of the sheets per stage, and a stage is
	 * rebuilt only on an explicit selection, so the memo was buying very
	 * little to begin with. Within one build it still holds, which is what the
	 * per-specimen and per-interaction calls need.
	 *
	 * If the map is empty the specimens are still drawn — `css/playground.css`
	 * carries a zero-specificity floor for each of these components, which the
	 * real rules override the moment they apply — but it is worth saying so
	 * out loud, because it means an admin is looking at this app's
	 * approximation of a component rather than at the component.
	 *
	 * @return {Object<string, Array<string>>} Class name → scope attributes.
	 */
	function ensureScopes() {
		if (typeof document === 'undefined') {
			return {}
		}
		if (scopes === null) {
			scopes = componentScopes()
			if (Object.keys(scopes).length === 0) {
				console.warn(
					'[thematiq] no Vue component styles found on this page; the'
						+ " specimens fall back to the playground's own approximation.",
				)
			}
		}
		return scopes
	}

	/**
	 * Stamp a specimen with whatever scopes this page turned out to have.
	 *
	 * @param {Element} root The subtree to stamp.
	 * @return {void}
	 */
	function scopeSpecimen(root) {
		applyScopes(root, ensureScopes())
	}

	/* ---------------------------------------------------------------- */
	/* The stage                                                         */
	/* ---------------------------------------------------------------- */

	// The specimens of a stage: one wide drawing, or one cell per drawn state.
	function drawSpecimens(state, component, build, ground) {
		if (component.layout === 'wide') {
			// One specimen, full width. A table,
			// a list, a dialog or a navigation column cannot be judged from a
			// thumbnail of one state: what an admin is deciding about is the
			// rhythm of the whole thing — the rules between rows, the zebra
			// against the hover, the spacing of the crumbs.
			var wide = el('div', 'nldesign-pg-wide')
			renderMarkup(
				wide,
				typeof build === 'function'
					? build(null, component, versionOf(state, component))
					: fallbackSample(),
			)
			scopeSpecimen(wide)
			ground.appendChild(wide)
		} else {
			var cells = el('div', 'nldesign-pg-states')
			drawnStates(component).forEach(function (stateDef) {
				var cell = el('div', 'nldesign-pg-st')
				var sample = el('div', 'nldesign-pg-sample')
				renderMarkup(
					sample,
					typeof build === 'function'
						? build(stateDef.id, component)
						: fallbackSample(),
				)
				scopeSpecimen(sample)
				cell.appendChild(sample)
				// The STATE under the specimen ("hover"), not the label — the
				// label says what the state's tokens paint and is the legend's
				// job. Saying it twice leaves the cells unnamed and the legend
				// redundant.
				cell.appendChild(el('span', '', stateDef.id))
				cells.appendChild(cell)
			})
			ground.appendChild(cells)
		}

		// What is left of the legend: the corner radius, which is the one fact
		// about a specimen that no row below states in the same words. The
		// numbered list that used to sit here, and the markers that replaced
		// it, both said what the cell captions and the rows already say — the
		// state's name above each specimen, and what each token paints beside
		// its own row.
	}

	// The corner radius the component is drawn with, when it names a token.
	function appendLegend(state, component) {
		var legend = el('div', 'nldesign-pg-callouts')
		if (component.radiusToken) {
			legend.appendChild(
				el(
					'span',
					'nldesign-pg-dim',
					t('thematiq', 'corner radius {value}', {
						value: readVar(state.preview, component.radiusToken, '8px'),
					})
						+ ' ← '
						+ component.radiusToken,
				),
			)
		}
		if (legend.childNodes.length > 0) {
			state.stage.appendChild(legend)
		}

		// Where the stage reports what a specimen just did. Always present and
		// always the same height, so saying something never moves anything.
		// The states an admin makes for themselves get a line saying so, rather
		// than a frozen copy pretending to be one.
	}

	// What hover and focus show, and what the header glyphs do on old releases.
	function appendPointerNotes(state, component) {
		var pointable = component.states.filter(isPointable)
		if (pointable.length > 0) {
			state.stage.appendChild(
				el(
					'div',
					'nldesign-pg-pointable',
					t(
						'thematiq',
						'Hover the component, or give it focus, for {states}.',
						{
							states: pointable
								.map(function (stateDef) {
									return stateDef.id
								})
								.join(t('thematiq', ' and ')),
						},
					),
				),
			)
		}

		// Nextcloud 32 and 33 draw the app menu from white icon IMAGES, and a
		// colour cannot reach an image — only a filter can, and Nextcloud picks
		// that filter from its own background colour, not from the header's.
		// Said on the stage, because the specimen is right and still looks like
		// the glyph token is broken.
		if (component.id === 'header-bar' && versionOf(state, component) < 34) {
			state.stage.appendChild(
				el(
					'div',
					'nldesign-pg-pointable',
					t(
						'thematiq',
						'On Nextcloud 32 and 33 the app icons are images, so "Header glyphs" does not recolor them: they stay white. The other header glyphs do follow it. From Nextcloud 34 the app menu follows it too.',
					),
				),
			)
		}
	}

	/**
	 * Draw one component on the stage: its title, one cell per state under its
	 * own name, and the legend.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Object} component The component to draw.
	 * @return {void}
	 */
	function renderStage(state, component) {
		state.stage.replaceChildren()

		// Name the component this stage is drawing, so the theme can reach the
		// specimen the way it reaches the real thing.
		//
		// A specimen carries the component's real CLASS names, which is enough
		// for every component whose own rules are class-scoped. It is not
		// enough for the four whose rules are id-scoped — `#header`, and the
		// three under `#body-login` — because a specimen cannot carry an id
		// that belongs to the page it is drawn on. The login button is the
		// visible case: its specimen is the same `.button-vue--primary` markup
		// as the primary button's, so without this hook it was painted by the
		// PRIMARY button's token and an admin editing the login colour saw
		// nothing move.
		//
		// css/component-scopes.css lists `[data-thematiq-component='<id>']`
		// beside each component's real selectors, so the specimen resolves the
		// same tokens the real component does. Nothing in the design-system
		// stylesheets knows about the playground; the redirect is entirely in
		// the generated scope layer.
		state.stage.setAttribute('data-thematiq-component', component.id)

		// Drop the scope map so this stage is stamped from the sheets that are
		// loaded NOW. See ensureScopes(): a map read while one chunk was still
		// in flight is partial rather than empty, and keeping it leaves that
		// chunk's specimens unstamped for the rest of the session.
		scopes = null

		// When this page turns out not to carry the component stylesheets, the
		// specimens are this app's approximation of the components rather than
		// the components themselves. css/playground.css keeps a floor under
		// this class so that case draws something honest instead of nothing;
		// when the stylesheets ARE there the class is absent, and every rule in
		// that floor is absent with it.
		state.stage.classList.toggle(
			'nldesign-pg-unscoped',
			Object.keys(ensureScopes()).length === 0,
		)

		var heading = el('div', 'nldesign-pg-stage-title', component.title + ' ')
		heading.appendChild(el('span', 'nldesign-pg-dim', '· ' + component.subtitle))
		state.stage.appendChild(heading)

		var build = STAGES[component.id]

		// A component that differs between the supported versions can be asked
		// about as any of them: `versionNotes` in js/playground/components.json
		// lists what differs. The header and the note cards are also DRAWN as
		// the chosen version; for the others the stage says what that version
		// does differently. A component every version draws the same gets no
		// switch, because there would be nothing to switch.
		if (hasVersions(component) === true) {
			state.stage.appendChild(versionSwitch(state, component))
		}

		// The surface the component really sits on: the page background for the
		// chrome, the login page's ground for the login parts, a dimmed page for
		// a modal, and the app content surface for everything else. An avatar or
		// a table judged against a neutral card answers a question nobody asked;
		// what an admin needs to know is whether it will look right where it
		// actually lands.
		var ground = el(
			'div',
			'nldesign-pg-ground nldesign-pg-ground--'
				+ (component.ground || 'content'),
		)
		state.stage.appendChild(ground)

		drawSpecimens(state, component, build, ground)

		appendLegend(state, component)

		appendPointerNotes(state, component)

		versionNotes(state, component).forEach(function (line) {
			state.stage.appendChild(el('div', 'nldesign-pg-pointable', line))
		})

		var saidLine = el('div', 'nldesign-pg-say')
		saidLine.setAttribute('aria-live', 'polite')
		state.stage.appendChild(saidLine)

		decorateFields(state.stage)
		decoratePickables(state.stage)
	}

	/**
	 * Let the text fields take text.
	 *
	 * A field an admin cannot type in cannot be judged: what a token set does
	 * to an input is most of what it does to a form, and the caret, the
	 * selection and the text colour only appear once something is in it.
	 *
	 * The select is excluded even though it wears the input class — it is
	 * chosen from, not typed in — and so is anything disabled, which is the
	 * one field whose whole point is that it refuses.
	 *
	 * @param {Element} stage The stage element.
	 * @return {void}
	 */
	function decorateFields(stage) {
		// The text field is a real `<input>` and needs nothing. What is left is
		// the select, which is chosen from rather than typed in, and the
		// textarea, which is still drawn.
		var fields = stage.querySelectorAll(
			'.nldesign-pg-textarea:not(.is-disabled)',
		)
		Array.prototype.forEach.call(fields, function (field) {
			if (field.classList.contains('is-disabled') === true) {
				return
			}

			field.setAttribute('contenteditable', 'true')
			field.setAttribute('role', 'textbox')
			// A textbox in the tab order has to say what it is and how many
			// lines it takes; without these it is announced as an unnamed
			// single-line field that then behaves like neither.
			field.setAttribute('aria-multiline', 'true')
			field.setAttribute('aria-label', t('thematiq', 'Text area specimen'))
			field.setAttribute('spellcheck', 'false')
		})
	}

	/**
	 * The row of Nextcloud versions the header specimen can be drawn as.
	 *
	 * This exists so an admin can answer "what does my theme do to the header
	 * after the upgrade" without upgrading — 34 replaced the app-entry row with
	 * a waffle and a current-app button, and 35 grouped those two under one
	 * highlight and turned the search trigger into a field in a centre column.
	 * A theme that reached the old shape may reach nothing in the new one. The
	 * version they are running is marked, so switching away from it is visibly
	 * a hypothetical.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Object} component The header component.
	 * @return {Element} The switch.
	 */
	function versionSwitch(state, component) {
		var row = el('div', 'nldesign-pg-versions')
		row.appendChild(
			el('span', 'nldesign-pg-dim', t('thematiq', 'Nextcloud version')),
		)

		HEADER_VERSIONS.forEach(function (version) {
			var running = version === state.serverVersion
			var button = el(
				'button',
				'nldesign-pg-version'
					+ (version === versionOf(state, component) ? ' on' : '')
					+ (running ? ' is-running' : ''),
				String(version),
			)
			button.type = 'button'
			if (running === true) {
				button.title = t('thematiq', 'The version this instance is running')
			}
			button.addEventListener('click', function () {
				state.versions[component.id] = version
				// A versioned component can offer different rows per version,
				// so the panel is rebuilt with the stage. The header only
				// changes its drawing.
				if (component.versioned === true) {
					enterComponent(state, component)
					return
				}
				renderStage(state, component)
			})
			row.appendChild(button)
		})

		return row
	}

	/**
	 * The version a component is drawn as: the one chosen for it, else the one
	 * this instance runs.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Object} component The component.
	 * @return {number} A supported major version.
	 */
	function versionOf(state, component) {
		var chosen = state.versions[component.id]
		return headerMajor(chosen === undefined ? state.serverVersion : chosen)
	}

	/**
	 * Whether a component differs between the supported versions at all.
	 *
	 * @param {Object} component The component.
	 * @return {boolean} True when it has version notes, or is drawn per version.
	 */
	function hasVersions(component) {
		return (
			(component.versionNotes || []).length > 0
			|| component.id === 'header-bar'
			|| component.versioned === true
		)
	}

	/**
	 * What the stage says about the version a component is drawn as.
	 *
	 * `versionNotes` in js/playground/components.json holds what a version
	 * does differently, read off each version's own component stylesheets. A
	 * component with none is drawn the same by every supported version and has
	 * no switch, so nothing is said. Only
	 * the header and the note cards are also DRAWN as another version; for the
	 * rest the preview keeps the styles of the version this instance runs, and
	 * says so while another one is chosen.
	 *
	 * @param {Object} state The instrument state.
	 * @param {Object} component The component.
	 * @return {Array<string>} The lines to show.
	 */
	function versionNotes(state, component) {
		var version = versionOf(state, component)
		var running = headerMajor(state.serverVersion)
		var notes = component.versionNotes || []
		var lines = []

		if (hasVersions(component) === false) {
			return lines
		}

		notes.forEach(function (note) {
			if (note.versions.indexOf(version) !== -1) {
				lines.push(
					t('thematiq', 'Nextcloud {version}:', {
						version: String(version),
					})
						+ ' '
						+ note.text,
				)
			}
		})

		var drawn = component.id === 'header-bar' || component.versioned === true
		if (version !== running && drawn === false) {
			lines.push(
				t(
					'thematiq',
					'The preview keeps the styles of Nextcloud {running}, the version this instance runs.',
					{ running: String(running) },
				),
			)
		}

		return lines
	}

	/**
	 * Wire the stage once: marker tooltips, and specimens that answer back.
	 *
	 * Delegated from the stage rather than bound per specimen, because the
	 * stage is rebuilt from scratch on every selection and per-element
	 * listeners would have to be re-attached each time — and any that were
	 * missed would leave a specimen that silently stops responding.
	 *
	 * @param {Element} stage The stage element.
	 * @return {void}
	 */
	function bindStage(stage) {
		// The login card is a real `<form>`, because core's own stylesheet styles
		// one and a div is not one. A real form submits — on Enter in a field,
		// and that would navigate the admin off the settings page mid-edit.
		// Nothing on this stage ever wants a submission.
		stage.addEventListener('submit', function (event) {
			event.preventDefault()
		})

		stage.addEventListener('click', function (event) {
			// A specimen link is a real `<a href>`, for its hover and focus.
			// Following it would rewrite the hash this instrument keeps its
			// selection in.
			if (
				typeof event.target.closest === 'function'
				&& event.target.closest('a[href]') !== null
			) {
				event.preventDefault()
			}
			pressFrom(stage, event.target)
		})

		// The button specimens are real `<button>` elements, which the browser
		// already activates on Enter and Space by firing a click, so the
		// handler above covers them. The pickable rows are not, and keyOn()
		// gives them the keys their widget promises.
		stage.addEventListener('keydown', function (event) {
			keyOn(stage, event)
		})
	}

	/**
	 * Press the specimen button an event landed on, if it was one.
	 *
	 * @param {EventTarget} target The event target.
	 * @return {void}
	 */
	function pressFrom(stage, target) {
		if (target === null || typeof target.closest !== 'function') {
			return
		}

		// The actions trigger is drawn with button(), so it carries the specimen
		// button class — but it opens a menu rather than answering a press, and
		// interact() is where that lives.
		var opensMenu =
			target.closest('.nldesign-pg-actions .action-item__menutoggle') !== null
		var pressed = opensMenu === true ? null : target.closest('.nldesign-pg-btn')
		if (pressed !== null) {
			pressButton(stage, pressed)
			return
		}

		interact(stage, target)
	}

	/**
	 * Everything on a stage that is not a button, answering the way the real
	 * component would.
	 *
	 * An earlier version of this held the element documenting each state frozen,
	 * so the drawing could never contradict its own labels. In use that was the
	 * wrong trade by a wide margin: the documented row is the selected one in
	 * almost every component, so the one row an admin reaches for was the one
	 * that refused, and the whole content area read as dead. Selection moves
	 * now.
	 *
	 * @param {Element} stage The stage element.
	 * @param {Element} target The clicked element.
	 * @return {void}
	 */
	function interact(stage, target) {
		// Tried in this order; the first that recognises the clicked element answers it.
		var handlers = [
			toggleActionsMenu,
			chooseOption,
			pickMenuItem,
			flipChoice,
			pickInSet,
		]
		for (var i = 0; i < handlers.length; i++) {
			if (handlers[i](stage, target)) {
				return
			}
		}
	}

	/**
	 * The actions menu: its trigger is the whole point of an actions menu,
	 * and it did nothing at all.
	 *
	 * @param {Element} stage The stage element.
	 * @param {Element} target The clicked element.
	 * @return {boolean} Whether the click was the menu's trigger.
	 */
	function toggleActionsMenu(stage, target) {
		var toggle = target.closest('.nldesign-pg-actions .action-item__menutoggle')
		if (toggle === null) {
			return false
		}
		var menu = toggle.closest('.nldesign-pg-actions')
		var closed = menu.classList.toggle('is-closed')
		toggle.setAttribute('aria-expanded', closed ? 'false' : 'true')
		say(
			stage,
			closed ? t('thematiq', 'Menu closed') : t('thematiq', 'Menu opened'),
		)
		return true
	}

	/**
	 * Choosing from the select writes the choice into the field.
	 *
	 * @param {Element} stage The stage element.
	 * @param {Element} target The clicked element.
	 * @return {boolean} Whether the click was on an option.
	 */
	function chooseOption(stage, target) {
		var option = target.closest('.nldesign-pg-option')
		if (option === null) {
			return false
		}
		var field = stage.querySelector('.nldesign-pg-select')
		if (field !== null) {
			setLabel(field, firstLine(option))
		}
		var options = option.closest(OPTIONS.group)
		if (options !== null) {
			pick(options, option, OPTIONS.row, OPTIONS.on)
		}
		// The name is the specimen's own label and stays in the language the
		// drawing is in; the sentence around it is the instrument speaking.
		say(
			stage,
			t('thematiq', '{name} selected', {
				name: firstLine(option),
			}),
		)
		return true
	}

	/**
	 * Picking a menu item closes the menu behind it, the way a menu does.
	 *
	 * @param {Element} stage The stage element.
	 * @param {Element} target The clicked element.
	 * @return {boolean} Whether the click was on a menu item.
	 */
	function pickMenuItem(stage, target) {
		var item = target.closest('.nldesign-pg-action')
		if (item === null) {
			return false
		}
		var owner = item.closest('.nldesign-pg-actions')
		if (owner !== null) {
			owner.classList.add('is-closed')
		}
		say(stage, t('thematiq', '{name} selected', { name: firstLine(item) }))
		return true
	}

	/**
	 * A checkbox, radio or switch flips.
	 *
	 * @param {Element} stage The stage element.
	 * @param {Element} target The clicked element.
	 * @return {boolean} Whether the click was on a choice.
	 */
	function flipChoice(stage, target) {
		var choice = target.closest('.nldesign-pg-choice')
		if (choice === null) {
			return false
		}
		// A click on the label is followed by the browser's own click on
		// the input it names, which lands here as well. Answering both
		// flipped the choice twice and left it where it was.
		var label = target.closest('label')
		if (label !== null && choice.contains(label) && label.htmlFor !== '') {
			return true
		}
		toggleChoice(choice)
		say(
			stage,
			choice.classList.contains('checkbox-radio-switch--checked')
				? t('thematiq', 'Switched on')
				: t('thematiq', 'Switched off'),
		)
		return true
	}

	/**
	 * Everything that is one of a set: rows, entries, tabs, crumbs.
	 *
	 * @param {Element} stage The stage element.
	 * @param {Element} target The clicked element.
	 * @return {boolean} Whether the click selected a row of a set.
	 */
	function pickInSet(stage, target) {
		for (var i = 0; i < PICKABLE.length; i++) {
			var group = PICKABLE[i]
			var row = target.closest(group.row)
			var within = row === null ? null : row.closest(group.group)
			if (within !== null) {
				pickAndSay(stage, within, row, group)
				return true
			}
		}
		return false
	}

	/**
	 * Select a row of a set and tell assistive technology which one.
	 *
	 * @param {Element} stage The stage element.
	 * @param {Element} within The set the row is in.
	 * @param {Element} row The clicked row.
	 * @param {Object} group The pickable group that matched.
	 * @return {void}
	 */
	function pickAndSay(stage, within, row, group) {
		pick(within, row, group.row, group.on)
		say(stage, t('thematiq', '{name} selected', { name: firstLine(row) }))
	}

	/**
	 * The set a row selector belongs to.
	 *
	 * @param {string} rowSelector A `row` out of SETS.
	 * @return {?Object} Its set, or null for a selector no set names.
	 */
	function setFor(rowSelector) {
		for (var i = 0; i < SETS.length; i++) {
			if (SETS[i].row === rowSelector) {
				return SETS[i]
			}
		}

		return null
	}

	/**
	 * The rows of one set that belong to this container and to no nearer one.
	 *
	 * @param {Element} group The container the set lives in.
	 * @param {Object} set Its entry in SETS.
	 * @return {Array<Element>} The rows, in document order.
	 */
	function rowsOf(group, set) {
		var groupSelector = set.group
		return Array.prototype.filter.call(
			group.querySelectorAll(set.row),
			function (candidate) {
				return candidate.closest(groupSelector) === group
			},
		)
	}

	/**
	 * Say on one row whether it is the picked one, in the attributes a keyboard
	 * and a screen reader read: its state attribute and, in a composite widget,
	 * whether it is the set's one tab stop.
	 *
	 * @param {Element} row The row.
	 * @param {Object} set Its entry in SETS.
	 * @param {boolean} picked Whether it is the picked one.
	 * @param {boolean} stop Whether it holds the set's tab stop.
	 * @return {void}
	 */
	function markRow(row, set, picked, stop) {
		if (set.role !== undefined) {
			row.setAttribute('role', set.role)
		}

		if (set.state === 'aria-current') {
			if (picked === true) {
				row.setAttribute('aria-current', set.value)
			} else {
				row.removeAttribute('aria-current')
			}
		} else {
			row.setAttribute(set.state, picked === true ? set.value : 'false')
		}

		if (set.arrows !== undefined) {
			row.setAttribute('tabindex', stop === true ? '0' : '-1')
		} else {
			row.setAttribute('tabindex', '0')
		}
	}

	/**
	 * Give every pickable set on a freshly drawn stage its roles, its tab stops
	 * and its current pick, read off the classes the specimen was drawn with.
	 *
	 * Done once over the drawn markup rather than written into each specimen,
	 * so SETS is the one place that says how a set is reached, and a specimen
	 * added later cannot forget it.
	 *
	 * @param {Element} root The stage, or any element holding specimens.
	 * @return {void}
	 */
	function decoratePickables(root) {
		SETS.forEach(function (set) {
			var marker = set.on.split(' ')[0]
			Array.prototype.forEach.call(
				root.querySelectorAll(set.group),
				function (group) {
					var rows = rowsOf(group, set)
					if (rows.length === 0) {
						return
					}
					if (set.groupRole !== undefined) {
						group.setAttribute('role', set.groupRole)
					}
					if (set === OPTIONS) {
						group.setAttribute('aria-label', t('thematiq', 'Country'))
					}

					var picked = rows.filter(function (row) {
						return row.classList.contains(marker)
					})
					var stop = picked.length > 0 ? picked[0] : rows[0]
					rows.forEach(function (row) {
						markRow(row, set, picked.indexOf(row) !== -1, row === stop)
					})
				},
			)
		})
	}

	/**
	 * Move the pick to the element that was picked: its state classes, its
	 * state attribute and, in a composite widget, the set's tab stop.
	 *
	 * @param {Element} group The container the set lives in.
	 * @param {Element} row The element that was picked.
	 * @param {string} rowSelector How to find the others.
	 * @param {string} on The class names that mark the picked one.
	 * @return {void}
	 */
	function pick(group, row, rowSelector, on) {
		var classes = on.split(' ')
		var set = setFor(rowSelector)

		Array.prototype.forEach.call(
			group.querySelectorAll(rowSelector),
			function (candidate) {
				classes.forEach(function (name) {
					candidate.classList.remove(name)
				})
				if (set !== null && candidate.closest(set.group) === group) {
					markRow(candidate, set, false, false)
				}
			},
		)

		classes.forEach(function (name) {
			row.classList.add(name)
		})
		if (set !== null) {
			markRow(row, set, true, true)
		}
	}

	/**
	 * The set a focused element is a row of, if it is one.
	 *
	 * Only the row ITSELF counts: a key pressed in a field inside a row is the
	 * field's, not the row's.
	 *
	 * @param {Element} target The focused element.
	 * @return {?Object} Its entry in SETS, or null.
	 */
	function rowSetOf(target) {
		if (target === null || typeof target.matches !== 'function') {
			return null
		}
		for (var i = 0; i < SETS.length; i++) {
			if (
				target.matches(SETS[i].row) === true
				&& target.closest(SETS[i].group) !== null
			) {
				return SETS[i]
			}
		}

		return null
	}

	// A space on a specimen button must not scroll the page.
	function holdSpaceOnButton(target, event) {
		if (
			event.key === ' '
			&& typeof target.closest === 'function'
			&& target.closest('.nldesign-pg-btn') !== null
		) {
			event.preventDefault()
		}
	}

	// The row an arrow, Home or End key moves to, or -1 when it moves nowhere.
	function rowToFocus(key, arrows, index, count) {
		var back = arrows === 'horizontal' ? 'ArrowLeft' : 'ArrowUp'
		var next = arrows === 'horizontal' ? 'ArrowRight' : 'ArrowDown'
		if (key === next) {
			return (index + 1) % count
		}
		if (key === back) {
			return (index - 1 + count) % count
		}
		if (key === 'Home') {
			return 0
		}
		return key === 'End' ? count - 1 : -1
	}

	/**
	 * Answer a key on a stage the way the widget it draws would.
	 *
	 * Enter and Space pick the focused row, as a click does. In a composite
	 * widget the arrow keys, Home and End move between its rows, and in tabs
	 * the pick follows the focus. Space never scrolls the panel from under a
	 * row or a specimen button.
	 *
	 * @param {Element} stage The stage element.
	 * @param {KeyboardEvent} event The key event.
	 * @return {void}
	 */
	function keyOn(stage, event) {
		var target = event.target
		var set = rowSetOf(target)

		if (set === null) {
			holdSpaceOnButton(target, event)
			return
		}

		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault()
			interact(stage, target)
			return
		}

		if (set.arrows === undefined) {
			return
		}

		var rows = rowsOf(target.closest(set.group), set)
		var to = rowToFocus(event.key, set.arrows, rows.indexOf(target), rows.length)
		if (to === -1) {
			return
		}

		event.preventDefault()
		focusRow(rows, to)
		if (set.follows === true) {
			interact(stage, rows[to])
		}
	}

	/**
	 * Move the roving tab stop to one row and focus it.
	 *
	 * @param {Array<Element>} rows The rows of the set.
	 * @param {number} to The position to focus.
	 * @return {void}
	 */
	function focusRow(rows, to) {
		rows.forEach(function (row) {
			row.setAttribute('tabindex', row === rows[to] ? '0' : '-1')
		})
		rows[to].focus()
	}

	/**
	 * The kind of a choice element: radio, switch or checkbox.
	 *
	 * @param {Element} choice The choice element.
	 * @return {string} The kind.
	 */
	function choiceKind(choice) {
		if (choice.classList.contains('checkbox-radio-switch-radio')) {
			return 'radio'
		}
		return choice.classList.contains('checkbox-radio-switch-switch')
			? 'switch'
			: 'checkbox'
	}

	/**
	 * Flip one checkbox, radio or switch.
	 *
	 * A radio turns its siblings off, because a radio group that allows two
	 * answers is not a radio group; a checkbox and a switch answer only for
	 * themselves.
	 *
	 * @param {Element} choice The choice element.
	 * @return {void}
	 */
	function toggleChoice(choice) {
		var control = choice.querySelector('.checkbox-radio-switch__input')
		var isRadio = control !== null && control.type === 'radio'
		var kind = choiceKind(choice)
		var on = choice.classList.contains('checkbox-radio-switch--checked')

		if (isRadio === true && on === false) {
			var group = choice.parentNode.querySelectorAll(
				'.checkbox-radio-switch-radio',
			)
			Array.prototype.forEach.call(group, function (sibling) {
				setChoice(sibling, 'radio', false)
			})
		}

		setChoice(choice, kind, on === false)
	}

	/**
	 * Put one choice into a state, the way the component itself would.
	 *
	 * The checked look of a Nextcloud checkbox is a DIFFERENT icon, not a class
	 * on the same square, so flipping one means swapping the glyph as well as
	 * the state classes — and flipping the real control underneath, which is
	 * what the component's own `:focus-within` and sibling selectors read.
	 *
	 * @param {Element} choice The choice element.
	 * @param {string} kind checkbox, radio or switch.
	 * @param {boolean} checked The state to put it in.
	 * @return {void}
	 */
	function setChoice(choice, kind, checked) {
		choice.classList.toggle('checkbox-radio-switch--checked', checked)

		var control = choice.querySelector('.checkbox-radio-switch__input')
		if (control !== null) {
			control.checked = checked
		}

		var icon = choice.querySelector('.checkbox-content__icon')
		if (icon !== null) {
			icon.classList.toggle('checkbox-content__icon--checked', checked)
			renderMarkup(icon, choiceIcon(kind, checked))
			scopeSpecimen(icon)
		}
	}

	/**
	 * Replace an element's own text without disturbing anything nested in it.
	 *
	 * `textContent = x` would delete the option list nested inside the select
	 * field along with the label.
	 *
	 * @param {Element} element The element to relabel.
	 * @param {string} text The new label.
	 * @return {void}
	 */
	function setLabel(element, text) {
		Array.prototype.forEach.call(element.childNodes, function (node) {
			if (node.nodeType === 3) {
				node.textContent = ''
			}
		})
		element.insertBefore(document.createTextNode(text), element.firstChild)
	}

	/**
	 * What to call the thing that was just picked.
	 *
	 * Three ways, in order. A row that names itself — a record, a list entry, a
	 * navigation label — says so in a dedicated element. Otherwise the
	 * element's OWN text, which skips a counter bubble living inside it. Only
	 * failing both does it fall back to
	 * everything inside, which is where "Jan BakkerHeeft je uitgenodigd3"
	 * comes from and why it is last.
	 *
	 * @param {Element} element The element to read.
	 * @return {string} Its label.
	 */
	function firstLine(element) {
		var named = element.querySelector(
			'.nldesign-pg-rec-name, .nldesign-pg-listitem-name, .nldesign-pg-nav-label',
		)
		if (named !== null) {
			return named.textContent.trim()
		}

		var own = ''
		Array.prototype.forEach.call(element.childNodes, function (node) {
			if (node.nodeType === 3) {
				own += node.textContent
			}
		})
		if (own.trim() !== '') {
			return own.trim()
		}

		// A table row: its first cell is its name.
		var cell = element.querySelector('td')
		if (cell !== null) {
			return firstLine(cell)
		}

		return element.textContent.trim()
	}

	/**
	 * Answer a press on a specimen button.
	 *
	 * A specimen that does nothing when clicked reads as a broken control
	 * rather than as a picture of one, and an admin deciding whether a theme
	 * works wants to see the pressed state without leaving the panel. It is
	 * only a label swap: the button is a drawing, and anything more would
	 * invite it to be mistaken for the real thing.
	 *
	 * @param {Element} button The specimen button.
	 * @return {void}
	 */
	function pressButton(stage, button) {
		var done = button.getAttribute('data-done')
		if (done === null || done === '') {
			return
		}

		// A disabled specimen must stay unresponsive — that IS its state. It is
		// a real `disabled` attribute now rather than a class standing in for
		// one, so the browser would not deliver the click at all; this stays as
		// the belt to that brace.
		if (button.disabled === true) {
			return
		}

		say(stage, done)
	}

	/**
	 * Report what just happened, in the one place on the stage that says so.
	 *
	 * The confirmation used to replace the button's own label. That made the
	 * button resize on every press — "Opslaan" is not as wide as "Opgeslagen" —
	 * and a row of specimens whose widths change under the pointer reads as a
	 * layout defect, which is precisely the judgement this panel exists to
	 * support. The line below the stage has its height reserved, so nothing on
	 * the stage moves when something is said.
	 *
	 * @param {Element} stage The stage element.
	 * @param {string} message What to report.
	 * @return {void}
	 */
	function say(stage, message) {
		var line = stage.querySelector('.nldesign-pg-say')
		if (line === null) {
			return
		}

		line.textContent = message
		if (line.dataset.timer) {
			clearTimeout(Number(line.dataset.timer))
		}
		line.dataset.timer = String(
			setTimeout(function () {
				line.textContent = ''
				delete line.dataset.timer
			}, 2000),
		)
	}

	/**
	 * What a component with no stage markup shows. The inventory test makes this
	 * unreachable; it exists so a data file from a newer version degrades to a
	 * blank swatch rather than to a broken stage.
	 *
	 * @return {string} The markup.
	 */
	function fallbackSample() {
		return '<span class="nldesign-pg-swatch"></span>'
	}

	// The login form's fields, as `Login.vue` renders them.
	function loginFieldset() {
		return (
			'<fieldset class="login-form__fieldset nldesign-pg-loginfields">'
			+ '<h2 class="login-form__headline">'
			+ t('thematiq', 'Log in to Nextcloud')
			+ '</h2>'
			+ field(t('thematiq', 'Account name or email'), 'default', {
				inside: true,
			})
			+ field(t('thematiq', 'Password'), 'default', {
				inside: true,
				type: 'password',
				trailing: revealEye(),
			})
			+ choice('checkbox', true, t('thematiq', 'Remember me'))
			// Named as the login button, because on the real page it IS one:
			// `#body-login .button-vue--primary` puts it in the login button's
			// scope. This stage is named `login-card`, so without the hook the
			// submit resolved the PRIMARY button's token, and a login colour —
			// saved or still being edited — never reached the card.
			+ button('primary', 'default', t('thematiq', 'Log in'), {
				icon: submitArrow(),
				wide: true,
				done: t('thematiq', 'Signing in …'),
				attrs: ' data-thematiq-component="login-button"',
			})
			+ '</fieldset>'
		)
	}

	/**
	 * The stage markup per component, keyed by the inventory's component id.
	 *
	 * Called once per state for a component the stage draws as cells, and once
	 * with a null state for a `layout: wide` one, which returns its whole
	 * specimen in a single drawing.
	 *
	 * Two rules hold throughout. Every specimen carries the class names
	 * Nextcloud's own components emit — `button-vue`, `notecard`, `list-item`,
	 * `app-navigation-entry` — so that whatever the page already has loaded for
	 * those components styles the specimen exactly as it styles the real thing,
	 * and so Thematiq's own rules for them apply here too. And every value comes
	 * from the REAL Nextcloud variables, never the preview's `--prev-*` scale
	 * model: a second set of values would only show what the preview thinks the
	 * theme does.
	 *
	 * @type {Object<string, function(?string, Object): string>}
	 */
	var STAGES = {
		'header-bar': function (state, component, version) {
			var major = headerMajor(version)
			// Everything from 34 on: the waffle app menu, the centred search,
			// and the glyph fade. `columns` is the narrower 35-only change.
			var modern = major >= 34
			// 35 rebuilt the bar as three real columns — `.header-start`,
			// `.header-center`, `.header-end` — where 34 centred the search by
			// floating it over a two-column bar. The start side has to become a
			// wrapper for that, because a centre column only stays centred
			// between a start and an end that both grow.
			var columns = major >= 35

			var start =
				'<span class="nldesign-pg-header-logo logo"></span>'
				+ (modern ? (columns ? appMenu35() : appMenu34()) : appMenu32())

			return (
				'<div class="nldesign-pg-header'
				+ (modern ? ' is-modern' : '')
				+ (columns ? ' is-v35' : '')
				+ '">'
				+ (columns
					? '<span class="nldesign-pg-header-start">' + start + '</span>'
					: start)
				// Version drift, not a style choice, and the second of two in
				// this one bar: 34 moved the search into the middle, where 32
				// and 33 put a magnifier among the glyphs on the right, and 35
				// turned that middle trigger into a field. It is branched the
				// way the app menu above it is, because the shape and the
				// position both changed, not just the class name.
				+ (modern ? (columns ? headerSearch35() : headerSearch34()) : '')
				+ '<span class="nldesign-pg-header-end">'
				+ (modern ? '' : headerSearch32())
				+ glyph('bell', 'nldesign-pg-bell', 'bellDot')
				+ glyph('contacts', 'nldesign-pg-contacts')
				+ accountPlate()
				+ '</span>'
				+ '</div>'
			)
		},
		'login-card': function () {
			// `layout.guest.php` and `Login.vue` as they actually render, nesting
			// and all: the wrapper that holds the header and the card together
			// and pushes the footer off them, the visually hidden product name,
			// the guest box, and the empty alternative-logins container an
			// instance with SSO fills. Flattening any of it leaves core's own
			// stylesheet with nothing to match.
			return (
				'<div class="nldesign-pg-guestpage">'
				+ '<div class="wrapper"><div class="v-align">'
				// No `id="header"`, though the guest layout has one: this page
				// already has an element with that id and its own scripts look
				// it up. The generated stylesheet rewrites core's `#header`
				// selector to the class the guest layout always pairs it with.
				+ '<header><div class="header-guest">'
				+ '<div class="logo"></div>'
				+ '</div></header>'
				+ '<div class="guest-content">'
				+ '<h1 class="hidden-visually">Nextcloud</h1>'
				+ '<div>'
				+ '<div class="guest-box login-box nldesign-pg-logincard">'
				+ '<div class="login-box__wrapper nldesign-pg-loginwrap">'
				+ '<form method="post" name="login" class="login-form">'
				+ loginFieldset()
				+ '</form>'
				// Both of these are NcButtons on the real card, not links: wide,
				// tertiary, stacked under the form, and siblings of it rather
				// than children.
				+ button(
					'tertiary',
					'default',
					t('thematiq', 'Log in with a device'),
					{
						wide: true,
						done: t('thematiq', 'Device login opened'),
					},
				)
				+ button('tertiary', 'default', t('thematiq', 'Forgot password?'), {
					wide: true,
					done: t('thematiq', 'Password reset opened'),
				})
				+ '</div>'
				+ '<div class="login-box__alternative-logins"></div>'
				+ '</div>'
				+ '</div>'
				+ '</div>'
				+ '</div></div>'
				// Core's own footer, a sibling of the wrapper rather than a
				// child of it — which is where the real page puts it, and which
				// means the hide-slogan stylesheet reaches it here exactly as it
				// reaches the real one.
				+ '<footer class="guest-box">'
				+ '<p class="info">'
				+ t('thematiq', 'A safe home for all your data')
				+ '</p>'
				+ '</footer>'
				+ '</div>'
			)
		},
		'login-button': function (state) {
			// With the arrow, because `LoginButton` always has one: the chip and
			// the card must not draw the same button two different ways.
			return button('primary', state, t('thematiq', 'Log in'), {
				icon: submitArrow(),
				done: t('thematiq', 'Signing in …'),
			})
		},
		'logo-slogan': function () {
			return (
				'<span class="nldesign-pg-loginbg header-guest nldesign-pg-brandbox">'
				+ '<span class="nldesign-pg-header-logo logo"></span>'
				+ '<span class="nldesign-pg-slogan">'
				+ t('thematiq', 'A safe home')
				+ '</span>'
				+ '</span>'
			)
		},
		'login-background': function () {
			// The ground under this specimen IS the thing being shown, so the
			// box itself paints nothing. What it carries is the login page in
			// miniature — logo, slogan, card — because a background is judged
			// by what sits on it, and an empty rectangle gave an admin nothing
			// to judge against.
			return (
				'<span class="nldesign-pg-loginbg nldesign-pg-brandbox nldesign-pg-bgdemo">'
				+ '<span class="nldesign-pg-header-logo logo"></span>'
				+ '<span class="nldesign-pg-slogan">'
				+ t('thematiq', 'A safe home')
				+ '</span>'
				+ '<span class="nldesign-pg-bgcard"></span>'
				+ '</span>'
			)
		},
		'app-navigation': function () {
			// On the page background, not on the stage's own ground: the
			// navigation column is a surface ON another surface, and the pair is
			// the thing an admin is judging. Floating it on a neutral card makes
			// a set look coherent that is not, and vice versa.
			return (
				'<div class="app-navigation nldesign-pg-nav">'
				+ '<div class="nldesign-pg-nav-caption">'
				+ t('thematiq', 'Files')
				+ '</div>'
				+ '<ul>'
				+ navEntry(t('thematiq', 'All files'), '')
				+ navEntry(t('thematiq', 'Favorites'), 'is-selected active', '3')
				+ navEntry(t('thematiq', 'Shared with you'), '')
				+ navEntry(t('thematiq', 'Deleted files'), '')
				+ '</ul>'
				+ '<div class="app-navigation-toggle nldesign-pg-navtoggle"></div>'
				+ '</div>'
			)
		},
		'content-card': function () {
			return (
				'<div class="content nldesign-pg-container">'
				+ '<div class="app-content nldesign-pg-appcontent">'
				// A register and one of its publications, because the dividers
				// are only visible between real rows, and a column of grey bars
				// showed the divider token painting nothing.
				+ '<div class="app-content-list nldesign-pg-col">'
				+ [
					['Woo-verzoek jeugdzorg', 'Gepubliceerd · 12 mrt'],
					['Besluitenlijst college', 'Concept · 9 mrt'],
					['Subsidieregister 2026', 'Gepubliceerd · 2 mrt'],
					['Inkoopcontracten', 'In behandeling · 28 feb'],
				]
					.map(function (row, index) {
						return (
							'<div class="nldesign-pg-rec'
							+ (index === 1 ? ' is-selected' : '')
							+ '"><span class="nldesign-pg-rec-name">'
							+ row[0]
							+ '</span><span class="nldesign-pg-muted is-maxcontrast">'
							+ row[1]
							+ '</span></div>'
						)
					})
					.join('')
				+ '</div>'
				+ '<div class="app-content-details nldesign-pg-col '
				+ 'nldesign-pg-col--detail">'
				+ '<div class="nldesign-pg-rec-title">Besluitenlijst college</div>'
				+ '<dl class="nldesign-pg-meta">'
				+ '<dt>Register</dt><dd>Besluiten</dd>'
				+ '<dt>'
				+ t('thematiq', 'Status')
				+ '</dt><dd>Concept</dd>'
				+ '<dt>'
				+ t('thematiq', 'Modified')
				+ '</dt><dd>9 maart 2026 om 14:02</dd>'
				+ '</dl>'
				+ '<p class="nldesign-pg-paragraph">Wekelijkse besluitenlijst van het '
				+ 'college van burgemeester en wethouders, inclusief bijlagen en '
				+ 'openbaar gemaakte stukken.</p>'
				+ '<span class="nldesign-pg-scrollbar">'
				+ '</span>'
				+ '</div>'
				+ '</div></div>'
			)
		},
		table: function () {
			var rows = [
				['Jaarverslag 2025.pdf', '2,4 MB', t('thematiq', 'Today'), '', ''],
				['Begroting.xlsx', '812 kB', t('thematiq', 'Yesterday'), 'is-zebra'],
				['Notulen raad.docx', '64 kB', '3 dagen geleden', '', ''],
				['Bijlage A.png', '1,1 MB', 'Vorige week', 'is-zebra', ''],
				['Archief', '—', 'Vorige maand', '', ''],
			]
			return (
				'<table class="nldesign-pg-table">'
				+ '<thead><tr>'
				+ '<th>'
				+ t('thematiq', 'Name')
				+ ''
				+ '</th><th>'
				+ t('thematiq', 'Size')
				+ '</th><th>'
				+ t('thematiq', 'Modified')
				+ '</th><th></th>'
				+ '</tr></thead><tbody>'
				+ rows
					.map(function (row) {
						return (
							'<tr class="'
							+ row[3]
							+ '">'
							+ '<td>'
							+ row[0]
							+ row[4]
							+ '</td>'
							+ '<td class="nldesign-pg-td--muted">'
							+ row[1]
							+ '</td>'
							+ '<td class="nldesign-pg-td--muted">'
							+ row[2]
							+ '</td>'
							+ '<td class="nldesign-pg-td--actions"><span class="icon-more">⋯</span></td>'
							+ '</tr>'
						)
					})
					.join('')
				+ '</tbody></table>'
			)
		},
		sidebar: function () {
			return (
				'<div class="app-sidebar nldesign-pg-sidebar">'
				+ '<div class="nldesign-pg-sidebar-head">'
				+ '<span class="avatardiv nldesign-pg-avatar">JV</span>'
				+ '<span class="nldesign-pg-sidebar-title"><strong>Jaarverslag 2025.pdf</strong>'
				+ '<span class="nldesign-pg-muted is-maxcontrast">2,4 MB · vandaag gewijzigd</span></span>'
				+ '<span class="nldesign-pg-glyph nldesign-pg-glyph--dark"></span>'
				+ '</div>'
				+ '<div class="nldesign-pg-tabs">'
				+ '<span class="nldesign-pg-tab is-active">'
				+ t('thematiq', 'Sharing')
				+ ''
				+ '</span>'
				+ '<span class="nldesign-pg-tab">'
				+ t('thematiq', 'Versions')
				+ '</span>'
				+ '<span class="nldesign-pg-tab">'
				+ t('thematiq', 'Activity')
				+ '</span>'
				+ '</div>'
				// The Delen tab is the active one, so the body shows sharing —
				// a specimen whose tab strip says one thing and whose body
				// shows nothing is the emptiness this panel is meant to expose.
				+ '<div class="nldesign-pg-sidebar-body">'
				+ field(
					t('thematiq', 'Name, federated cloud ID or email'),
					'default',
				)
				+ '<ul class="nldesign-pg-list nldesign-pg-shares">'
				+ listItem('Marianne de Vries', t('thematiq', 'Can edit'), '')
				+ listItem('Team Communicatie', t('thematiq', 'Can view'), '')
				+ listItem(
					t('thematiq', 'Public link'),
					t('thematiq', 'Can view')
						+ ' · '
						+ t('thematiq', 'expires {date}', { date: '1 Apr' }),
					'',
				)
				+ '</ul>'
				+ '</div></div>'
			)
		},
		'list-item': function () {
			return (
				'<ul class="nldesign-pg-list">'
				+ listItem(
					'Marianne de Vries',
					t('thematiq', 'Shared {name} with you', {
						name: '"Begroting.xlsx"',
					}),
					'',
				)
				+ listItem(
					'Gemeente Voorbeeld',
					t('thematiq', 'New comment on {name}', { name: 'Jaarverslag' }),
					'',
				)
				+ listItem(
					'Jan Bakker',
					t('thematiq', 'Invited you to {name}', { name: 'Overleg' }),
					'is-selected active',
				)
				+ '</ul>'
			)
		},
		'empty-content': function () {
			return (
				'<div class="empty-content nldesign-pg-empty">'
				+ '<div class="empty-content__icon nldesign-pg-empty-icon">☐</div>'
				+ '<h2 class="empty-content__name nldesign-pg-empty-name">'
				+ t('thematiq', 'No files found')
				+ '</h2>'
				+ '<p class="empty-content__description nldesign-pg-muted is-maxcontrast">'
				+ ''
				+ t('thematiq', 'Upload a file or create a folder to get started.')
				+ '</p>'
				+ button('secondary', 'default', t('thematiq', 'Upload file'))
				+ '</div>'
			)
		},
		'actions-menu': function () {
			return (
				// The trigger is `.action-item__menutoggle`, NcActions' own
				// class, which is unchanged from 32 to 34. The bare
				// `.menutoggle` this carried before is the pre-Vue name, which
				// only 32 still styles, so on 34 the trigger fell through to
				// this app's own floor instead of being painted by the
				// component it is meant to be showing.
				// The trigger is an NcButton, not a glyph: NcActions renders
				// `h(NcButton, { class: 'action-item__menutoggle', variant:
				// triggerButtonVariant })` with a dots-horizontal icon at 20px,
				// tertiary and icon-only. Building it with this file's own
				// button() gives it the same DOM and the same pair of variant
				// spellings every other button specimen carries.
				'<div class="nldesign-pg-actions">'
				+ button('tertiary', 'default', '', {
					icon: mdi('dots-horizontal-icon', DOTS_PATH, 20),
					label: t('thematiq', 'Actions'),
					extra: 'action-item__menutoggle',
					// The specimen is really interactive — the class toggle
					// drives display:none on the popover — so the trigger has to
					// say what it controls and whether it is open, or a screen
					// reader hears only the live region and never the control's
					// own state. The menu is drawn open.
					attrs: ' aria-haspopup="true" aria-expanded="true"',
				})
				+ '<div class="popover nldesign-pg-popover">'
				+ '<ul class="popovermenu" role="menu">'
				+ action(EYE_PATH, t('thematiq', 'View'))
				+ action(PENCIL_PATH, t('thematiq', 'Edit'))
				+ action(TRASH_PATH, t('thematiq', 'Delete'))
				+ '</ul></div></div>'
			)
		},
		avatar: function (state) {
			return avatarPlate('RB', state === 'status', true)
		},
		breadcrumbs: function () {
			return (
				'<nav class="nldesign-pg-crumbs">'
				+ '<span class="nldesign-pg-crumb">Home'
				+ '</span>'
				+ '<span class="nldesign-pg-sep">›</span>'
				+ '<span class="nldesign-pg-crumb">Documenten</span>'
				+ '<span class="nldesign-pg-sep">›</span>'
				+ '<span class="nldesign-pg-crumb">Rapportages</span>'
				+ '<span class="nldesign-pg-sep">›</span>'
				+ '<span class="nldesign-pg-crumb is-current">Q3</span>'
				+ '</nav>'
			)
		},
		'settings-section': function () {
			return (
				// NcSettingsSection's own class names, so the section scope
				// reaches the heading as it does on a real settings page.
				'<div class="settings-section nldesign-pg-section">'
				+ '<h2 class="settings-section__name nldesign-pg-section-title">'
				+ t('thematiq', 'Background and colors')
				+ ''
				+ '</h2>'
				+ '<p class="nldesign-pg-muted is-maxcontrast nldesign-pg-reading">'
				+ t(
					'thematiq',
					'Pick a color that suits your organisation. It is used in the header, on the login page and in emails.',
				)
				+ '</p>'
				+ button('secondary', 'default', t('thematiq', 'Save changes'))
				+ '<hr class="nldesign-pg-hr">'
				+ '</div>'
			)
		},
		'text-input': function (state) {
			// A placeholder, so the empty field shows the placeholder colour
			// the text input's own rows set.
			return field(
				state === 'invalid'
					? t('thematiq', 'Email address')
					: t('thematiq', 'Account name'),
				state,
				{ placeholder: t('thematiq', 'e.g. j.jansen') },
			)
		},
		select: function () {
			return (
				// The chosen value in NcSelect's pill, then the open list, whose
				// options answer the pointer the way the real dropdown does.
				'<div class="nldesign-pg-selectwrap">'
				+ '<span class="nldesign-pg-input nldesign-pg-select">'
				+ '<span class="nldesign-pg-selected">Nederland</span>'
				+ '</span>'
				+ '<ul class="nldesign-pg-options">'
				+ '<li class="nldesign-pg-option">België</li>'
				+ '<li class="nldesign-pg-option">Duitsland</li>'
				+ '<li class="nldesign-pg-option">Frankrijk</li>'
				+ '<li class="nldesign-pg-option">Luxemburg</li>'
				+ '</ul></div>'
			)
		},
		'checkbox-switch': function () {
			return (
				'<div class="nldesign-pg-choices">'
				+ choice('checkbox', false, t('thematiq', 'Not checked'))
				+ choice('checkbox', true, t('thematiq', 'Checked'))
				+ choice('radio', false, t('thematiq', 'Not selected'))
				+ choice('radio', true, t('thematiq', 'Selected'))
				+ choice('switch', false, t('thematiq', 'Off'))
				+ choice('switch', true, t('thematiq', 'On'))
				+ '</div>'
			)
		},
		textarea: function (state) {
			// Empty, so its placeholder shows; invalid, filled in and edged in
			// the invalid colour. Focus is the admin's own: click into it.
			var invalid = state === 'invalid'
			return (
				'<span class="nldesign-pg-input nldesign-pg-textarea'
				+ (invalid ? ' is-invalid' : '')
				+ '" data-placeholder="'
				+ attr(t('thematiq', 'Describe the change in a few lines…'))
				+ '">'
				+ (invalid
					? t('thematiq', 'A longer explanation, over several lines.')
					: '')
				+ '</span>'
			)
		},
		dialog: function () {
			return (
				'<div class="modal-container nldesign-pg-dialog">'
				+ '<div class="nldesign-pg-dialog-head">'
				+ '<strong>'
				+ t('thematiq', 'Apply token set: OpenWOO')
				+ '</strong>'
				+ '<span class="nldesign-pg-glyph nldesign-pg-glyph--dark"></span>'
				+ '</div>'
				+ '<div class="nldesign-pg-dialog-body">'
				+ '<p class="nldesign-pg-paragraph">'
				+ t(
					'thematiq',
					'These values change. Check which of them you want to apply to your own overrides.',
				)
				+ '</p>'
				// The dialog this stands for is Thematiq's own apply dialog, so
				// it shows what that one shows: the values about to change.
				+ '<ul class="nldesign-pg-changes">'
				+ [
					[t('thematiq', 'Primary color'), '#0082c9', '#23845c'],
					[t('thematiq', 'Corner radius'), '4px', '8px'],
					[t('thematiq', 'Heading text'), '#ffffff', '#11304e'],
				]
					.map(function (row) {
						return (
							'<li><span class="nldesign-pg-change-name">'
							+ row[0]
							+ '</span><span class="nldesign-pg-muted is-maxcontrast">'
							+ row[1]
							+ ' → </span><strong>'
							+ row[2]
							+ '</strong></li>'
						)
					})
					.join('')
				+ '</ul>'
				+ '</div>'
				+ '<div class="nldesign-pg-dialog-foot">'
				+ button('secondary', 'default', t('thematiq', 'Cancel'))
				+ button('primary', 'default', t('thematiq', 'Apply'))
				+ '</div></div>'
			)
		},
		progress: function (state) {
			if (state === 'loading') {
				return '<span class="icon-loading nldesign-pg-spinner"></span>'
			}
			return (
				'<span class="nldesign-pg-progress">'
				+ '<span class="nldesign-pg-progress-fill"></span>'
				+ '</span>'
			)
		},
		'primary-button': function (state) {
			return button('primary', state, t('thematiq', 'Save'))
		},
		'secondary-button': function (state) {
			return button('secondary', state, t('thematiq', 'Cancel'))
		},
		'tertiary-button': function (state) {
			return button('tertiary', state, t('thematiq', 'More options'))
		},
		'error-button': function (state) {
			return button('error', state, t('thematiq', 'Delete'))
		},
		'success-button': function (state) {
			return button('success', state, t('thematiq', 'Approve'))
		},
		'note-cards': function (state, component, version) {
			// Nextcloud 32 (@nextcloud/vue 8) mixed the fill from the `-rgb`
			// token at 10% and drew the stripe in the type colour; 33 and later
			// fill the card with the type colour itself.
			var legacy = headerMajor(version) <= 32 ? ' is-v32' : ''
			return [
				[
					'info',
					1,
					t(
						'thematiq',
						'This token set was imported from an NL Design System theme.',
					),
				],
				[
					'warning',
					2,
					t('thematiq', 'Two colors do not meet the WCAG AA threshold.'),
				],
				['error', 3, t('thematiq', 'The token set could not be saved.')],
				[
					'success',
					4,
					t(
						'thematiq',
						'The token set has been applied to the whole instance.',
					),
				],
			]
				.map(function (def) {
					return (
						'<div class="notecard notecard--'
						+ def[0]
						+ ' nldesign-pg-note is-'
						+ def[0]
						+ legacy
						+ '">'
						+ '<span class="nldesign-pg-note-icon"></span>'
						+ '<span>'
						+ def[2]
						+ '</span>'
						+ '</div>'
					)
				})
				.join('')
		},
		'badge-counter': function (state) {
			if (state === 'favorite') {
				return '<span class="nldesign-pg-star">★</span>'
			}
			if (state === 'pill') {
				// The Conduction apps' own class, so the status-badge scope in
				// css/component-scopes.css reaches these the way it reaches a
				// real pill.
				return [
					['info', t('thematiq', 'Received')],
					['success', t('thematiq', 'Completed')],
					['warning', t('thematiq', 'Waiting')],
					['error', t('thematiq', 'Overdue')],
				]
					.map(function (def) {
						return (
							'<span class="cn-status-badge nldesign-pg-pill is-'
							+ def[0]
							+ '">'
							+ def[1]
							+ '</span>'
						)
					})
					.join('')
			}
			return '<span class="nldesign-pg-bubble">12</span>'
		},
		toast: function () {
			return [
				['success', 1, t('thematiq', 'Token overrides saved.')],
				['error', 2, t('thematiq', 'Saving failed.')],
				['warning', 3, t('thematiq', 'One set is incomplete.')],
				[
					'info',
					4,
					t('thematiq', 'You are previewing in your own session.'),
				],
			]
				.map(function (def) {
					return (
						// Core's own toast classes, so the same paint rules that reach
						// a real toast in css/component-scopes.css reach this one.
						'<div class="toastify toast toast-'
						+ def[0]
						+ ' nldesign-pg-toast is-'
						+ def[0]
						+ '">'
						+ def[2]
						+ '</div>'
					)
				})
				.join('')
		},
		heading: function () {
			return (
				'<div class="nldesign-pg-type">'
				+ '<h1 class="nldesign-pg-h1">'
				+ t('thematiq', 'Theme and house style')
				+ ''
				+ '</h1>'
				+ '<h2 class="nldesign-pg-h2">'
				+ t('thematiq', 'Background and colors')
				+ '</h2>'
				+ '<h3 class="nldesign-pg-h3">'
				+ t('thematiq', 'Upload your own token set')
				+ '</h3>'
				+ '<h4 class="nldesign-pg-h4">'
				+ t('thematiq', 'Before you upload')
				+ '</h4>'
				+ '</div>'
			)
		},
		paragraph: function () {
			return (
				'<p class="nldesign-pg-paragraph nldesign-pg-reading">'
				+ t(
					'thematiq',
					'Pick a token set as your basis, or adjust individual Nextcloud tokens below. A token set decides the colors, the typography and the shape of every part you see here. What you save applies to everyone on this instance, on every page.',
				)
				+ '</p>'
			)
		},
		link: function () {
			// Real links, so hover and keyboard focus are the browser's own
			// states and the page's link rules reach them as they reach any
			// link. bindStage() keeps a click from leaving the page.
			return (
				'<p class="nldesign-pg-paragraph nldesign-pg-reading">'
				+ t('thematiq', 'Read more about the NL Design System in the ')
				+ '<a href="#" class="nldesign-pg-link">'
				+ t('thematiq', 'documentation')
				+ '</a>'
				+ t('thematiq', ', or look at the ')
				+ '<a href="#" class="nldesign-pg-link">'
				+ t('thematiq', 'example themes')
				+ '</a>'
				+ '.</p>'
			)
		},
		'muted-text': function () {
			return (
				'<div class="nldesign-pg-type">'
				+ '<p class="nldesign-pg-muted is-maxcontrast">'
				+ t('thematiq', 'Secondary text that must still meet AA.')
				+ ''
				+ '</p>'
				+ '<p class="nldesign-pg-muted is-light">'
				+ t('thematiq', 'Text one step lighter than the body.')
				+ ''
				+ '</p>'
				+ '<p class="nldesign-pg-muted is-lighter">'
				+ t('thematiq', 'The lightest text Nextcloud uses.')
				+ ''
				+ '</p>'
				+ '</div>'
			)
		},
		'status-text': function () {
			return (
				'<div class="nldesign-pg-type">'
				+ '<p class="nldesign-pg-status is-error">'
				+ t('thematiq', 'This field is required.')
				+ ''
				+ '</p>'
				+ '<p class="nldesign-pg-status is-warning">'
				+ t('thematiq', 'Two values do not meet the AA threshold.')
				+ ''
				+ '</p>'
				+ '<p class="nldesign-pg-status is-success">'
				+ t('thematiq', 'Your changes have been saved.')
				+ ''
				+ '</p>'
				+ '</div>'
			)
		},
	}

	/**
	 * An account avatar, in NcAvatar's own class names.
	 *
	 * Drawn as a light plate with dark initials, because that is what Nextcloud
	 * actually puts there: the avatar is an IMAGE — uploaded, or generated from
	 * the account name — and an opaque image covers whatever background colour
	 * the cascade gives `.avatardiv`. Painting the plate with the brand colour,
	 * as an earlier version did, produced a brand disc on a brand-coloured
	 * header that no user will ever see, and that looked like a bug in this
	 * panel rather than what it was: a claim about a token that does not paint
	 * this.
	 *
	 * @param {string} initials The initials to show.
	 * @param {boolean} status Whether to hang a status dot off it.
	 * @param {boolean} [large] Whether to draw it at the size the sidebar uses.
	 * @return {string} The markup.
	 */
	/**
	 * The account the header specimen should show.
	 *
	 * The bar an admin is judging is THEIR bar, and a stranger's initials in
	 * the corner of it is the one detail that makes the whole drawing read as
	 * somebody else's screenshot. `OC.getCurrentUser()` is the same source the
	 * real avatar menu uses.
	 *
	 * Guarded because this file is also loaded under Node by the unit tests,
	 * where there is no `OC` and no session.
	 *
	 * @return {{uid: string, name: string}} The signed-in account, or empties.
	 */
	function currentUser() {
		if (typeof OC === 'undefined' || typeof OC.getCurrentUser !== 'function') {
			return { uid: '', name: '' }
		}

		var who = OC.getCurrentUser() || {}

		return {
			uid: who.uid || '',
			name: who.displayName || who.uid || '',
		}
	}

	/**
	 * The initials Nextcloud would put on an avatar with no picture.
	 *
	 * @param {string} name A display name.
	 * @return {string} One or two letters.
	 */
	function initialsOf(name) {
		var words = String(name).trim().split(/\s+/).filter(Boolean)
		if (words.length === 0) {
			return '?'
		}
		if (words.length === 1) {
			return words[0].charAt(0).toUpperCase()
		}

		return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase()
	}

	/** Make a string safe to sit inside a quoted HTML attribute (#622). */
	function attr(value) {
		return String(value)
			.replace(/&/g, '&amp;')
			.replace(/"/g, '&quot;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/'/g, '&#39;')
	}

	/**
	 * The account glyph at the end of the header: the signed-in user's own
	 * avatar, with the status bubble the real one carries.
	 *
	 * Falls back to initials when there is no session to ask — and the avatar
	 * endpoint itself falls back to initials for an account with no picture,
	 * which is exactly what the real header does.
	 *
	 * @return {string} The markup.
	 */
	function accountPlate() {
		var who = currentUser()
		if (who.uid === '') {
			return avatarPlate('?', true, true)
		}

		var picture = OC.generateUrl('/avatar/{user}/64', { user: who.uid })

		return (
			'<span class="nldesign-pg-avatarwrap">'
			+ '<span class="avatardiv nldesign-pg-avatar nldesign-pg-avatar--lg'
			+ ' nldesign-pg-avatar--photo" title="'
			+ attr(who.name)
			+ '" style="background-image:url('
			+ picture
			+ ')">'
			+ attr(initialsOf(who.name))
			+ '</span>'
			+ statusOnline()
			+ '</span>'
		)
	}

	function avatarSpan(initials, large) {
		return (
			'<span class="avatardiv nldesign-pg-avatar'
			+ (large ? ' nldesign-pg-avatar--lg' : '')
			+ '">'
			+ initials
			+ '</span>'
		)
	}

	function avatarPlate(initials, status, large) {
		var plate = avatarSpan(initials, large)

		if (status !== true) {
			return plate
		}

		return (
			'<span class="nldesign-pg-avatarwrap">'
			+ plate
			+ statusOnline()
			+ '</span>'
		)
	}

	/**
	 * The glyphs the 34 header carries, as the paths core's own components
	 * render.
	 *
	 * Transcribed from the live header's DOM. They were CSS masks before, which
	 * left a soft edge on every one of them — a mask samples an SVG into an
	 * alpha channel and then paints a box through it, so the result is a
	 * blurred stencil rather than a drawn shape. Core renders `<svg
	 * fill="currentColor">` inline, so the specimen does too and the glyphs
	 * come out identical instead of merely similar.
	 */
	var HEADER_GLYPHS = {
		// IconDotsGrid — nine dots, not a repeating gradient.
		waffle:
			'M12 16C13.1 16 14 16.9 14 18S13.1 20 12 20 10 19.1 10 18 10.9 16 12 16M12 10C13.1'
			+ ' 10 14 10.9 14 12S13.1 14 12 14 10 13.1 10 12 10.9 10 12 10M12 4C13.1 4 14 4.9'
			+ ' 14 6S13.1 8 12 8 10 7.1 10 6 10.9 4 12 4M6 16C7.1 16 8 16.9 8 18S7.1 20 6 20 4'
			+ ' 19.1 4 18 4.9 16 6 16M6 10C7.1 10 8 10.9 8 12S7.1 14 6 14 4 13.1 4 12 4.9 10 6'
			+ ' 10M6 4C7.1 4 8 4.9 8 6S7.1 8 6 8 4 7.1 4 6 4.9 4 6 4M18 16C19.1 16 20 16.9 20'
			+ ' 18S19.1 20 18 20 16 19.1 16 18 16.9 16 18 16M18 10C19.1 10 20 10.9 20 12S19.1'
			+ ' 14 18 14 16 13.1 16 12 16.9 10 18 10M18 4C19.1 4 20 4.9 20 6S19.1 8 18 8 16'
			+ ' 7.1 16 6 16.9 4 18 4Z',
		magnify:
			'M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19'
			+ 'L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,'
			+ '9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5'
			+ 'C14,7 12,5 9.5,5Z',
		// The notifications bell, in the shape it takes WITH unread items: core
		// swaps in a cut-out bell and draws the dot as a second path, rather
		// than stacking a badge on top of the plain one.
		bell:
			'M 19,11.79 C 18.5,11.92 18,12 17.5,12 14.47,12 12,9.53 12,6.5 12,5.03 12.58,3.7'
			+ ' 13.5,2.71 13.15,2.28 12.61,2 12,2 10.9,2 10,2.9 10,4 V 4.29 C 7.03,5.17 5,7.9'
			+ ' 5,11 v 6 l -2,2 v 1 H 21 V 19 L 19,17 V 11.79 M 12,23 c 1.11,0 2,-0.89'
			+ ' 2,-2 h -4 c 0,1.11 0.9,2 2,2 z',
		bellDot:
			'M 21,6.5 C 21,8.43 19.43,10 17.5,10 15.57,10 14,8.43 14,6.5 14,4.57 15.57,3'
			+ ' 17.5,3 19.43,3 21,4.57 21,6.5',
		contacts:
			'M20,0H4V2H20V0M4,24H20V22H4V24M20,4H4A2,2 0 0,0 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,'
			+ '0 22,18V6A2,2 0 0,0 20,4M12,6.75A2.25,2.25 0 0,1 14.25,9A2.25,2.25 0 0,1 12,'
			+ '11.25A2.25,2.25 0 0,1 9.75,9A2.25,2.25 0 0,1 12,6.75M17,17H7V15.5C7,13.83 10.33,'
			+ '13 12,13C13.67,13 17,13.83 17,15.5V17Z',
	}

	/**
	 * The "online" status badge, as the account button renders it.
	 *
	 * A check inside a filled circle, not the plain dot the specimen drew: the
	 * dot is what Nextcloud used before statuses carried a meaning, and an
	 * admin comparing the two bars reads the difference immediately. Its own
	 * viewBox, because core's status icons come from a 960-unit set rather than
	 * the 24-unit one the header glyphs use.
	 *
	 * @return {string} The markup.
	 */
	function statusOnline() {
		return (
			'<span class="user-status-icon nldesign-pg-userstatus" aria-hidden="true">'
			+ '<svg viewBox="0 -960 960 960" width="16" height="16">'
			+ '<path d="m424-296 282-282-56-56-226 226-114-114-56 56 170 170Zm56 216q-83 0-156'
			+ '-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880'
			+ 'q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127'
			+ ' 85.5T480-80Z"></path>'
			+ '</svg></span>'
		)
	}

	/**
	 * One header glyph, drawn the way core draws it.
	 *
	 * @param {string} name A key of HEADER_GLYPHS.
	 * @param {string} [className] Extra classes for the wrapping span.
	 * @param {string} [extra] A second path, for the bell's unread dot.
	 * @return {string} The markup.
	 */
	function glyph(name, className, extra) {
		return (
			'<span class="nldesign-pg-glyphbox '
			+ (className || '')
			+ '" aria-hidden="true">'
			+ '<svg fill="currentColor" width="20" height="20" viewBox="0 0 24 24">'
			+ '<path d="'
			+ HEADER_GLYPHS[name]
			+ '"></path>'
			+ glyphDot(extra)
			+ '</svg></span>'
		)
	}

	/**
	 * The second path of a glyph, the bell's unread dot, or nothing.
	 *
	 * @param {string} [extra] A key of HEADER_GLYPHS, or nothing.
	 * @return {string} The markup.
	 */
	function glyphDot(extra) {
		return extra
			? '<path class="nldesign-pg-belldot" d="'
					+ HEADER_GLYPHS[extra]
					+ '"></path>'
			: ''
	}

	/**
	 * The app icons the header specimen draws.
	 *
	 * Core's own pictograms, not blocks. `dist/icons.css` ships every one of
	 * these with a `-white` variant precisely because they sit on a saturated
	 * header, so the specimen can use the icons the real bar uses instead of
	 * standing in for them with squares.
	 */
	var HEADER_ICONS = [
		'icon-category-dashboard-white',
		'icon-files-white',
		'icon-picture-white',
		'icon-music-white',
		'icon-comment-white',
		'icon-category-office-white',
		'icon-category-monitoring-white',
	]

	/**
	 * The app menu as Nextcloud 32 and 33 draw it: a row of app entries.
	 *
	 * Icons, not labels. The real bar is a row of app icons between the logo
	 * and the account glyphs with the active app marked by a bar under it;
	 * labels only appear in the overflow menu, and drawing them here made the
	 * specimen a row of chunky boxes that looks nothing like the bar it stands
	 * for. `core/src/components/AppMenuEntry.vue` is where these class names
	 * come from — it exists in v32.0.0 and v33.0.0 and is gone in v34.0.0.
	 *
	 * @return {string} The markup.
	 */
	function appMenu32() {
		var apps = ''
		HEADER_ICONS.forEach(function (icon, index) {
			var active = index === 1
			apps +=
				'<li class="app-menu-entry'
				+ (active ? ' app-menu-entry--active' : '')
				+ '">'
				+ '<span class="nldesign-pg-icon '
				+ icon
				+ '"></span>'
				+ '</li>'
		})

		return (
			'<nav class="app-menu"><ul class="app-menu__list">'
			+ apps
			+ '</ul></nav>'
		)
	}

	/**
	 * The app menu as Nextcloud 34 draws it: a waffle and the current app.
	 *
	 * 34 deleted the entry row outright. What replaced it is a
	 * `tertiary-no-background` button carrying a dots-grid icon, which opens a
	 * popover grid, and beside it a second button naming the app you are in.
	 * The popover itself is not drawn: floating-vue renders it outside
	 * `#header` — which is why core exposes a `popover-base-class` prop at all
	 * — so a header specimen containing one would be showing something that
	 * never appears inside the header.
	 *
	 * @return {string} The markup.
	 */
	function appMenu34() {
		return (
			'<nav class="app-menu nldesign-pg-appmenu">'
			+ '<span class="app-menu__waffle nldesign-pg-waffle">'
			+ glyph('waffle')
			+ '</span>'
			+ '<span class="app-menu__current-app nldesign-pg-currentapp">'
			+ '<span class="app-menu__current-app-icon nldesign-pg-appicon"></span>'
			+ '<span class="app-menu__current-app-name">Thematiq</span>'
			+ '</span>'
			+ '</nav>'
		)
	}

	/**
	 * The app menu as Nextcloud 35 draws it: the same two buttons, grouped.
	 *
	 * 35 kept 34's waffle and current-app buttons and wrapped them in one
	 * `.app-menu__trigger`, which carries a single highlight spanning both —
	 * where 34 gave each button its own. The pair is what an admin sees change,
	 * so the wrapper is drawn even though nothing hovers here: a theme reaching
	 * `.app-menu__waffle:hover` for the highlight paints nothing on 35, and
	 * that is only visible if the element it moved to exists in the specimen.
	 *
	 * The current-app icon also gained a level: 34 rendered an `<img
	 * class="app-menu__current-app-icon">`, 35 nests a `__glyph` span inside
	 * that class so the outer element can carry the header fade while the inner
	 * one carries the icon shape.
	 *
	 * @return {string} The markup.
	 */
	function appMenu35() {
		return (
			'<nav class="app-menu nldesign-pg-appmenu">'
			+ '<span class="app-menu__trigger nldesign-pg-appmenutrigger">'
			+ '<span class="app-menu__waffle nldesign-pg-waffle">'
			+ glyph('waffle')
			+ '</span>'
			+ '<span class="app-menu__current-app nldesign-pg-currentapp">'
			+ '<span class="app-menu__current-app-icon nldesign-pg-appfade">'
			+ '<span class="app-menu__current-app-glyph nldesign-pg-appicon">'
			+ '</span>'
			+ '</span>'
			+ '<span class="app-menu__current-app-name">Thematiq</span>'
			+ '</span>'
			+ '</span>'
			+ '</nav>'
		)
	}

	/**
	 * The header search, as 32 and 33 draw it: a glyph among the account ones.
	 *
	 * `UnifiedSearch.vue` wraps an `NcHeaderButton`, so the magnifier on the
	 * right of the bar is `.header-menu__trigger`, inside `#unified-search`
	 * — which carries `.header-menu` — inside `.unified-search-menu`. The
	 * class this specimen used to carry, `.unified-search__button`, is emitted
	 * by neither 32 nor 34: it is a pre-Vue name, so nothing but this app's own
	 * fallback floor ever painted it, in either version.
	 *
	 * @return {string} The markup.
	 */
	function headerSearch32() {
		return (
			'<span class="unified-search-menu nldesign-pg-searchmenu">'
			+ '<span class="header-menu">'
			+ '<span class="header-menu__trigger nldesign-pg-icon '
			+ 'icon-search-white"></span>'
			+ '</span></span>'
		)
	}

	/**
	 * The header search, as 34 draws it: a field in the middle of the bar.
	 *
	 * 32 and 33 put a magnifier BUTTON among the account glyphs on the right;
	 * 34 replaced it with `UnifiedSearchInput`, a `<search>` element carrying
	 * the placeholder, sitting between the app menu and the glyphs. That is a
	 * change of shape and of position, not just of class name, so the specimen
	 * has to move it rather than rename it.
	 *
	 * @return {string} The markup.
	 */
	function headerSearch34() {
		// The real structure: the <search> element is a centred, click-through
		// track, and the BUTTON inside it is the thing you see. Flattening the
		// two into one element is what made the specimen a left-aligned pill
		// instead of a centred field.
		return (
			'<search class="unified-search-input nldesign-pg-search">'
			+ '<span class="unified-search-input__button nldesign-pg-searchbtn">'
			+ glyph('magnify', 'unified-search-input__icon')
			+ '<span class="unified-search-input__label">'
			+ t('thematiq', 'Search apps, files, tags, messages …')
			+ '</span>'
			+ '</span>'
			+ '</search>'
		)
	}

	/**
	 * The header search, as 35 draws it: a real field in a real centre column.
	 *
	 * 34's trigger was a `<button class="unified-search-input__button">` that
	 * carried the icon and the label itself. 35 replaced it with
	 * `.unified-search-input__field` — a container holding a decorative
	 * `__resting` group (magnifier and placeholder), the real `<input>`, and a
	 * `__shortcut` hint naming the keys that focus it. The placeholder changed
	 * with it, from "Search apps, files, tags, messages …" to "Apps, files,
	 * messages, and more".
	 *
	 * The `<input>` is not drawn. It is transparent and empty until the field
	 * is focused, and the specimen is a still life of the bar at rest — the
	 * same reason 34's popover is left out of the app menu above. What the
	 * resting field does show is the surface an admin is judging: a black wash
	 * on the header, which a dark token set turns invisible unless core's own
	 * primary tint reaches it.
	 *
	 * @return {string} The markup.
	 */
	function headerSearch35() {
		return (
			'<search class="unified-search-input nldesign-pg-search35">'
			+ '<span class="unified-search-input__field nldesign-pg-searchfield">'
			+ '<span class="unified-search-input__resting nldesign-pg-searchresting">'
			+ glyph('magnify', 'unified-search-input__icon')
			+ '<span class="unified-search-input__label">'
			+ t('thematiq', 'Apps, files, messages, and more')
			+ '</span>'
			+ '</span>'
			// Real `<kbd>` elements, because that is what NcKbd renders and
			// what core's own rule for the hint selects — `:deep(kbd)`, not a
			// class of its own.
			+ '<span class="unified-search-input__shortcut nldesign-pg-searchkbd"'
			+ ' aria-hidden="true">'
			+ '<kbd>Ctrl</kbd><kbd>K</kbd>'
			+ '</span>'
			+ '</span>'
			+ '</search>'
		)
	}

	/** Material icon paths, for the actions menu rows. */
	var EYE_PATH =
		'M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,'
		+ '17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17M12,'
		+ '4.5C7,4.5 2.73,7.61 1,12C2.73,16.39 7,19.5 12,19.5C17,19.5 21.27,'
		+ '16.39 23,12C21.27,7.61 17,4.5 12,4.5Z'
	var PENCIL_PATH =
		'M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 '
		+ '16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,'
		+ '6.18L3,17.25Z'
	var TRASH_PATH =
		'M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 '
		+ '18,19V7H6V19Z'
	var DOTS_PATH =
		'M16,12A2,2 0 0,1 18,10A2,2 0 0,1 20,12A2,2 0 0,1 18,14A2,2 0 0,1 16,'
		+ '12M10,12A2,2 0 0,1 12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 '
		+ '10,12M4,12A2,2 0 0,1 6,10A2,2 0 0,1 8,12A2,2 0 0,1 6,14A2,2 0 0,1 4,12Z'

	/**
	 * One row of the actions menu, in NcActionButton's own class names.
	 *
	 * `<li class="action">` wrapping `<button class="action-button
	 * button-vue focusable">`, label in `.action-button__text` inside
	 * `.action-button__longtext-wrapper`. Identical in @nextcloud/vue 8 and 9,
	 * so there is nothing to branch.
	 *
	 * The ICON is `.icon-vue`, not `.action-button__icon`. That distinction
	 * is the whole reason this row needed rewriting: NcActionButton emits
	 * `__icon` only on the FALLBACK span, for the legacy `icon` prop, and
	 * action.scss styles it as a background-IMAGE box. Every real menu passes a
	 * component through the icon slot instead, which is an NcIconSvgWrapper and
	 * renders `.icon-vue` around a bare `<svg>` in a `<span>`. Naming
	 * `__icon` put an inline SVG inside a class meant for a background image,
	 * and left the 34px gutter to be hard-coded here — when `.icon-vue` gets
	 * it from its own `min-width: var(--default-clickable-area)`, which is
	 * where the real menu's alignment comes from.
	 *
	 * The svg carries no width, height or fill: the wrapper sizes it and
	 * `fill: currentColor` colours it, exactly as the real one does.
	 *
	 * Menu semantics are the component's too — `role="menu"` on the list,
	 * `presentation` on each item, `menuitem` on each button.
	 *
	 * @param {string} path The Material icon path.
	 * @param {string} label The row label.
	 * @return {string} The markup.
	 */
	function action(path, label) {
		return (
			'<li class="action nldesign-pg-action" role="presentation">'
			+ '<button type="button" role="menuitem" '
			+ 'class="action-button button-vue focusable">'
			+ '<span aria-hidden="true" role="img" class="icon-vue">'
			+ '<span><svg viewBox="0 0 24 24"><path d="'
			+ path
			+ '"></path></svg></span></span>'
			+ '<span class="action-button__longtext-wrapper">'
			+ '<span class="action-button__text">'
			+ label
			+ '</span></span>'
			+ '</button></li>'
		)
	}

	/**
	 * The major version a header specimen should be drawn as.
	 *
	 * @param {?number} version The version asked for, if any.
	 * @return {number} A supported major version.
	 */
	function headerMajor(version) {
		if (HEADER_VERSIONS.indexOf(version) !== -1) {
			return version
		}

		return HEADER_VERSIONS[HEADER_VERSIONS.length - 1]
	}

	/**
	 * One navigation entry, in NcAppNavigationItem's own class names.
	 *
	 * @param {string} label The entry label.
	 * @param {string} modifier Extra state classes.
	 * @param {string} [counter] A counter bubble value.
	 * @return {string} The markup.
	 */
	function navEntry(label, modifier, counter) {
		return (
			'<li class="app-navigation-entry nldesign-pg-nav-entry '
			+ modifier
			+ '">'
			+ '<span class="nldesign-pg-glyph nldesign-pg-glyph--dark"></span>'
			+ '<span class="nldesign-pg-nav-label">'
			+ label
			+ '</span>'
			+ (counter
				? '<span class="counter-bubble__counter nldesign-pg-bubble nldesign-pg-bubble--nav">'
					+ counter
					+ '</span>'
				: '')
			+ '</li>'
		)
	}

	/**
	 * One list row, in NcListItem's own class names.
	 *
	 * @param {string} name The row's name line.
	 * @param {string} subname Its second line.
	 * @param {string} modifier Extra state classes.
	 * @return {string} The markup.
	 */
	function listItem(name, subname, modifier) {
		return (
			'<li class="list-item nldesign-pg-listitem '
			+ modifier
			+ '">'
			+ '<span class="avatardiv nldesign-pg-avatar">'
			+ name.charAt(0)
			+ '</span>'
			+ '<span class="list-item-content nldesign-pg-listitem-content">'
			+ '<span class="nldesign-pg-listitem-name">'
			+ name
			+ '</span>'
			+ '<span class="nldesign-pg-muted is-maxcontrast">'
			+ subname
			+ '</span>'
			+ '</span>'
			+ '<span class="nldesign-pg-bubble">3</span>'
			+ '</li>'
		)
	}

	/** Counter behind specimenId(). */
	var uid = 0

	/**
	 * A specimen-unique id, for the one place the real components need one:
	 * tying a label to the input it names. Prefixed, because the settings page
	 * has its own ids and the real login page's are not ours to reuse.
	 *
	 * @return {string} An id nothing else on the page carries.
	 */
	function specimenId() {
		uid += 1
		return 'nldesign-pg-f' + uid
	}

	/**
	 * One mdi glyph, in the wrapper vue-material-design-icons emits.
	 *
	 * The wrapper is not decoration: NcButton sizes its icon slot through
	 * `.button-vue__icon > *` and NcCheckboxContent through
	 * `.checkbox-content__icon > *`, and the `material-design-icon` span is the
	 * child those rules were measured against.
	 *
	 * @param {string} name The icon's own class, as the icon set names it.
	 * @param {string} path The glyph.
	 * @param {number} size The pixel size the real component asks for.
	 * @return {string} The markup.
	 */
	function mdi(name, path, size) {
		return (
			'<span aria-hidden="true" role="img" class="material-design-icon '
			+ name
			+ '">'
			+ '<svg fill="currentColor" width="'
			+ size
			+ '" height="'
			+ size
			+ '" viewBox="0 0 24 24" class="material-design-icon__svg">'
			+ '<path d="'
			+ path
			+ '"></path></svg></span>'
		)
	}

	/**
	 * The arrow core's `LoginButton` puts in NcButton's icon slot.
	 *
	 * @return {string} The markup.
	 */
	function submitArrow() {
		return mdi(
			'arrow-right-icon submit-wrapper__icon',
			'M4,11V13H16L10.5,18.5L11.92,19.92L19.84,12L11.92,4.08L10.5,5.5L16,11H4Z',
			24,
		)
	}

	/**
	 * The reveal button NcPasswordField hangs inside the password box.
	 *
	 * A whole NcButton — icon-only, tertiary-no-background — carrying
	 * NcInputField's own `input-field__trailing-button`, which is what makes the
	 * password box the one field whose text stops short of its own edge.
	 *
	 * @return {string} The markup.
	 */
	function revealEye() {
		return button('tertiary-no-background', 'default', '', {
			extra: 'input-field__trailing-button',
			label: t('thematiq', 'Show password'),
			icon: mdi(
				'eye-icon',
				'M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,'
					+ '9M12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,'
					+ '1 12,17M12,4.5C7,4.5 2.73,7.61 1,12C2.73,16.39 7,19.5 12,19.5C'
					+ '17,19.5 21.27,16.39 23,12C21.27,7.61 17,4.5 12,4.5Z',
				18,
			),
		})
	}

	function fieldClasses(inside, state, settings) {
		var classes = ['input-field', 'nldesign-pg-field']
		if (inside === false) {
			classes.push('input-field--label-outside')
		}
		if (settings.trailing) {
			classes.push('input-field--trailing-icon')
		}
		if (state === 'invalid') {
			classes.push('input-field--error')
		}
		return classes
	}

	function fieldBox(label, state, settings, id) {
		var inside = settings.inside === true
		var filled = state === 'focus' || state === 'invalid'
		return (
			'<div class="'
			+ fieldClasses(inside, state, settings).join(' ')
			+ '">'
			+ '<div class="input-field__main-wrapper">'
			+ '<input id="'
			+ id
			+ '" class="input-field__input" type="'
			+ (settings.type || 'text')
			+ '" placeholder="'
			+ attr(settings.placeholder || '')
			+ '" aria-live="polite" value="'
			+ (filled ? 'Ingevulde waarde' : '')
			+ '">'
			+ (inside
				? '<label for="'
					+ id
					+ '" class="input-field__label">'
					+ label
					+ '</label>'
				: '')
			// Always rendered, always empty, always hidden: the real component
			// emits it whether or not there is a leading icon.
			+ '<div class="input-field__icon input-field__icon--leading"'
			+ ' style="display: none;"></div>'
			+ (settings.trailing || '')
			+ '</div>'
			+ (state === 'invalid'
				? '<p class="input-field__helper-text-message">'
					+ ''
					+ t('thematiq', 'This field is required.')
					+ '</p>'
				: '')
			+ '</div>'
		)
	}

	/**
	 * One input, in NcInputField's own DOM.
	 *
	 * A real `<input>` inside a real `input-field__main-wrapper`, because that
	 * is the structure the component's stylesheet is written against: the label
	 * is placed over the input and floats onto its top edge on
	 * `:not(:placeholder-shown)`, the border is a box-shadow on the input
	 * itself, and the trailing button is positioned against the wrapper. None
	 * of that can reach a stack of spans.
	 *
	 * Two label placements, both real. Without `label-outside` — the default,
	 * and what the login form uses — the label sits inside the box. With it the
	 * consumer renders its own caption above, which is what the remaining
	 * specimens show. The input stays typeable on purpose: the float is
	 * behaviour worth seeing, and it is a pseudo-class, not a picture.
	 *
	 * @param {string} label The field label.
	 * @param {string} state default, focus or invalid.
	 * @param {Object} [options] `inside` places the label over the input,
	 *   `trailing` is markup for a trailing button, `type` is the input type,
	 *   `placeholder` is the hint an empty field shows.
	 * @return {string} The markup.
	 */
	function field(label, state, options) {
		var settings = options || {}
		var inside = settings.inside === true
		var id = specimenId()
		var box = fieldBox(label, state, settings, id)

		if (inside === true) {
			return box
		}

		// Label-outside means the CONSUMER renders the label, outside the
		// component: NcInputField only stops reserving room for one.
		return (
			'<span class="nldesign-pg-fieldbox">'
			+ '<label for="'
			+ id
			+ '" class="nldesign-pg-field-label">'
			+ label
			+ '</label>'
			+ box
			+ '</span>'
		)
	}

	/**
	 * The mdi glyphs NcCheckboxContent swaps between.
	 *
	 * The checked look of a Nextcloud checkbox is not a CSS state on a square:
	 * the component renders a DIFFERENT icon, and the stylesheet only colours
	 * it. Paths copied from the instance's own bundle.
	 */
	var CHOICE_ICONS = {
		checkbox: {
			offName: 'checkbox-blank-outline-icon',
			onName: 'checkbox-marked-icon',
			off:
				'M19,3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5'
				+ 'C21,3.89 20.1,3 19,3M19,5V19H5V5H19Z',
			on:
				'M10,17L5,12L6.41,10.58L10,14.17L17.59,6.58L19,8M19,3H5C3.89,3 3,'
				+ '3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3Z',
		},
		radio: {
			offName: 'radiobox-blank-icon',
			onName: 'radiobox-marked-icon',
			off:
				'M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,'
				+ '20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,'
				+ '10 0 0,0 12,2Z',
			on:
				'M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,'
				+ '20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,'
				+ '10 0 0,0 12,2M12,7A5,5 0 0,0 7,12A5,5 0 0,0 12,17A5,5 0 0,0 17,'
				+ '12A5,5 0 0,0 12,7Z',
		},
		// The switch is the one glyph still drawn here: NcIconToggleSwitch
		// addresses its own shape through a CSS-module class whose name is a
		// build hash, so there is no selector a specimen can carry to be given
		// it. Everything around the glyph is still the component's own.
		switch: {
			offName: 'toggle-switch-off-icon',
			onName: 'toggle-switch-icon',
			off:
				'M17,7H7A5,5 0 0,0 2,12A5,5 0 0,0 7,17H17A5,5 0 0,0 22,12A5,5 0 0,'
				+ '0 17,7M7,15A3,3 0 0,1 4,12A3,3 0 0,1 7,9A3,3 0 0,1 10,12A3,3 0 0,'
				+ '1 7,15Z',
			on:
				'M17,7H7A5,5 0 0,0 2,12A5,5 0 0,0 7,17H17A5,5 0 0,0 22,12A5,5 0 0,'
				+ '0 17,7M17,15A3,3 0 0,1 14,12A3,3 0 0,1 17,9A3,3 0 0,1 20,12A3,3 '
				+ '0 0,1 17,15Z',
		},
	}

	/**
	 * The icon inside a choice, at the size the component asks for.
	 *
	 * @param {string} kind checkbox, radio or switch.
	 * @param {boolean} checked Whether it is on.
	 * @return {string} The markup.
	 */
	function choiceIcon(kind, checked) {
		var set = CHOICE_ICONS[kind] || CHOICE_ICONS.checkbox
		return mdi(
			checked === true ? set.onName : set.offName,
			checked === true ? set.on : set.off,
			kind === 'switch' ? 36 : 24,
		)
	}

	/**
	 * One checkbox, radio or switch, in NcCheckboxRadioSwitch's own DOM.
	 *
	 * @param {string} kind checkbox, radio or switch.
	 * @param {boolean} checked Whether it is on.
	 * @param {string} label Its label.
	 * @return {string} The markup.
	 */
	function choice(kind, checked, label) {
		var classes = [
			'checkbox-radio-switch',
			'checkbox-radio-switch-' + kind,
			'nldesign-pg-choice',
		]
		if (checked === true) {
			classes.push('checkbox-radio-switch--checked')
		}

		// The component v-binds these two onto the root under names that are
		// build hashes, and the properties they feed are not. Setting those
		// inline is the one thing a specimen can do to be sized by the
		// component's own rules rather than by an unresolved calc().
		var sizes =
			kind === 'switch'
				? '--icon-size:36px;--icon-height:16px'
				: '--icon-size:24px;--icon-height:24px'

		// The content is a `<label for>` the way NcCheckboxContent renders it
		// (`tag="label"`), so the control has a name and clicking its text
		// reaches it. Drawn as a span, every choice was announced as an
		// unnamed checkbox (WCAG 4.1.2).
		var id = specimenId()

		return (
			'<span style="'
			+ sizes
			+ '" class="'
			+ classes.join(' ')
			+ '">'
			+ '<input id="'
			+ id
			+ '" class="checkbox-radio-switch__input" type="'
			+ (kind === 'radio' ? 'radio' : 'checkbox')
			+ '"'
			// What NcCheckboxRadioSwitch puts on the input of a switch.
			+ (kind === 'switch' ? ' role="switch"' : '')
			+ (checked === true ? ' checked' : '')
			+ '>'
			+ '<label for="'
			+ id
			+ '" class="checkbox-content checkbox-radio-switch__content'
			+ ' checkbox-content-'
			+ kind
			+ ' checkbox-content--has-text">'
			+ '<span aria-hidden="true" inert class="checkbox-content__icon'
			+ (checked === true ? ' checkbox-content__icon--checked' : '')
			+ ' checkbox-radio-switch__icon">'
			+ choiceIcon(kind, checked)
			+ '</span>'
			+ '<span class="checkbox-content__wrapper">'
			+ '<span class="checkbox-content__text checkbox-radio-switch__text">'
			+ label
			+ '</span></span></label>'
			+ '</span>'
		)
	}

	/**
	 * The class list of one button specimen: its shape, both spellings of the
	 * variant, the width and extra classes, and the pressed state.
	 */
	function buttonClasses(kind, state, shape, settings) {
		// Both spellings of the variant, because NcButton renamed it between the
		// releases this app supports: @nextcloud/vue 8 (NC 32) emits
		// `button-vue--vue-${variant}`, vue 9 (NC 34) emits
		// `button-vue--${variant}`. A specimen carrying one of them is painted
		// by the page's own stylesheet on one release and by this app's floor on
		// the other, which is a specimen that lies about half the fleet.
		//
		// The shape class is vue 8 only — vue 9 deleted --icon-only,
		// --text-only and --icon-and-text outright and tells the shapes apart
		// with :empty and :has() on the spans instead. It is still emitted so
		// the 32 stylesheet has something to match, and the spans stay
		// CONDITIONAL rather than following vue 9's always-render-then-:empty:
		// vue 8 has no :empty rule, so an empty icon span would add a whole
		// --button-inner-size to every text-only button on NC 32. Omitting the
		// span lays out the same on 34 as hiding it does.
		var classes = [
			'button-vue',
			'button-vue--size-normal',
			'button-vue--' + shape,
			'button-vue--vue-' + kind,
			'button-vue--' + kind,
			'nldesign-pg-btn',
		]
		if (kind.indexOf('tertiary') === 0 && kind !== 'tertiary') {
			classes.push('button-vue--tertiary')
		}
		if (settings.wide === true) {
			classes.push('button-vue--wide')
		}
		if (settings.extra) {
			classes.push(settings.extra)
		}
		// The one state a drawing still has to hold still: `:active` lasts
		// exactly as long as the press, and the cell exists to put the pressed
		// colour beside the resting one.
		if (state === 'active') {
			classes.push('is-active')
		}
		return classes
	}

	function buttonShape(hasIcon, hasText) {
		if (hasIcon && hasText) {
			return 'icon-and-text'
		}
		return hasIcon ? 'icon-only' : 'text-only'
	}

	/**
	 * One button, in NcButton's own DOM.
	 *
	 * A real `<button>`: hover, focus, the press and disabled are pseudo-classes
	 * and an attribute on exactly that element, so drawing it as a span means
	 * imitating every one of them.
	 *
	 * The variant class keeps its `vue-` infix, which is what this Nextcloud's
	 * login page actually emits and what Thematiq's element-overrides.css is
	 * written against. Which spans are rendered follows the shape: a button with
	 * no text renders no text span at all, because the component's own `:empty`
	 * and `:has()` rules are what turn an icon-only button square.
	 *
	 * @param {string} kind The NcButton variant: primary, secondary, tertiary,
	 *   tertiary-no-background, error or success.
	 * @param {string} state The state to draw.
	 * @param {string} label Its label.
	 * @param {Object} [options] `icon` is markup for the icon slot; `wide` fills
	 *   the container, as NcButton's `wide` prop does; `done` replaces the line
	 *   the press writes below the stage; `extra` is a class the consuming
	 *   component adds, the way NcInputField marks its trailing button; `label`
	 *   is an aria-label, for an icon-only button that has no text to read.
	 * @return {string} The markup.
	 */
	function button(kind, state, label, options) {
		var settings = options || {}
		var classes = buttonClasses(
			kind,
			state,
			buttonShape(Boolean(settings.icon), Boolean(label)),
			settings,
		)

		return (
			'<button type="button" class="'
			+ classes.join(' ')
			+ '" data-done="'
			+ (settings.done || buttonDone(kind))
			+ '"'
			+ (settings.label ? ' aria-label="' + attr(settings.label) + '"' : '')
			+ (settings.attrs || '')
			+ (state === 'disabled' ? ' disabled' : '')
			+ '><span class="button-vue__wrapper">'
			+ buttonSpans(label, settings.icon)
			+ '</span></button>'
		)
	}

	/**
	 * The icon and text spans of a specimen button; a part it lacks has no span.
	 *
	 * @param {string} label Its label.
	 * @param {string} [icon] Markup for the icon slot.
	 * @return {string} The markup.
	 */
	function buttonSpans(label, icon) {
		return (
			(icon
				? '<span aria-hidden="true" class="button-vue__icon">'
					+ icon
					+ '</span>'
				: '')
			+ (label ? '<span class="button-vue__text">' + label + '</span>' : '')
		)
	}

	/* ---------------------------------------------------------------- */
	/* Export as token set                                               */
	/* ---------------------------------------------------------------- */

	/**
	 * The button that serialises the active set plus the admin's saved
	 * overrides into one token set file.
	 *
	 * This is how a set authored in this panel leaves it: the custom-set upload
	 * and `css/tokens/*.css` both expect a whole set, not a patch.
	 *
	 * @param {Object} state The instrument state.
	 * @return {Element} The button.
	 */
	function exportButton(state) {
		var button = el(
			'button',
			'nldesign-btn nldesign-btn--small',
			t('thematiq', 'Export as token set'),
		)
		button.type = 'button'
		button.id = 'nldesign-pg-export-btn'
		button.addEventListener('click', function () {
			downloadTokenSet(state)
		})
		return button
	}

	/**
	 * The token values the page is ACTUALLY wearing, not the ones the server
	 * read out of a file.
	 *
	 * The two differ whenever the file is not the whole story, and for the
	 * `nextcloud` set they differ by construction: that set is resolved from
	 * the running instance, so its values exist only in the cascade. Reading
	 * the cascade is also the only approach that cannot go stale — a computed
	 * value is whatever this Nextcloud version actually decided, on every
	 * version, with nothing to keep in sync.
	 *
	 * The server's map stays as the fallback and as the KEY SET: it defines
	 * which tokens a set is made of, and a token the cascade has no value for
	 * still belongs in the export.
	 *
	 * Takes the reader as an argument rather than reaching for the document, so
	 * the merge itself stays pure and testable without a DOM.
	 *
	 * @param {Object} tokens The server-published token map.
	 * @param {Function} read Given (name, fallback), returns the live value.
	 * @return {Object} The same keys, resolved against the live cascade.
	 */
	function liveTokens(tokens, read) {
		var live = {}
		Object.keys(tokens).forEach(function (name) {
			live[name] = read(name, tokens[name])
		})
		return live
	}

	/**
	 * The design system a set is worn on, as the token set dropdown records it.
	 *
	 * @param {string} tokenSet The token set id.
	 * @return {string} The design system id, or '' when the page does not list the set.
	 */
	function designSystemOf(tokenSet) {
		var select = document.getElementById('nldesign-token-set-select')
		if (select === null || !tokenSet) {
			return ''
		}
		var option = [].slice.call(select.options).find(function (entry) {
			return entry.value === tokenSet
		})
		if (option === undefined) {
			return ''
		}
		return option.getAttribute('data-design-system') || 'nldesign'
	}

	/**
	 * Fetch the overrides as they are SAVED — not as they are typed — and offer
	 * the resulting token set as a file.
	 *
	 * Saved and not typed, because a token set file is a thing an admin hands to
	 * another instance: exporting unsaved edits would produce a file that no
	 * instance, including this one, is actually wearing.
	 *
	 * The overrides are the ones saved for the set being exported. Without the
	 * set named, the server answers for the instance's active set, which a
	 * session preview makes a different one.
	 *
	 * @param {Object} state The instrument state.
	 * @return {void}
	 */
	function downloadTokenSet(state) {
		var url = OC.generateUrl('/apps/thematiq/settings/overrides')
		if (state.tokenSet) {
			url += '?tokenSet=' + encodeURIComponent(state.tokenSet)
		}
		fetch(url, {
			headers: { requesttoken: OC.requestToken },
		})
			.then(function (response) {
				// Checked here and nowhere else in this file, because export is
				// the one caller whose failure the admin KEEPS: a 403 or a 500
				// parsed as `{}` downloads a file with every override missing,
				// and it looks exactly like a correct export of a set that has
				// none. Every other reader just re-renders a screen.
				if (response.ok === false) {
					throw new Error('overrides request failed: ' + response.status)
				}

				return response.json()
			})
			.then(function (data) {
				var result = exportCss(
					liveTokens(state.exportTokens, function (name, fallback) {
						return readVar(document.documentElement, name, fallback)
					}),
					data.overrides || {},
					state.sources,
					designSystemOf(state.tokenSet),
				)

				var blob = new Blob([result.css], { type: 'text/css' })
				var url = URL.createObjectURL(blob)
				var link = document.createElement('a')
				link.href = url
				// Named after the set it came from: an admin comparing two
				// exports otherwise gets `token-set (1).css` and has to open
				// both to find out which is which.
				link.download =
					(slug(state.tokenSet || 'token-set') || 'token-set') + '.css'
				document.body.appendChild(link)
				link.click()
				document.body.removeChild(link)
				URL.revokeObjectURL(url)

				if (result.overruled.length > 0) {
					// Two overrides, one line in the file. Said out loud with
					// the winner named, because the admin has to know WHICH of
					// the two colours the set they are handing on will wear.
					notify(
						t(
							'thematiq',
							'{count} overrides share a token with another override and are not in the file: {names}',
							{
								count: result.overruled.length,
								names: result.overruled
									.map(function (loss) {
										return (
											loss.name
											+ ' ('
											+ loss.token
											+ ' took '
											+ loss.winner
											+ ')'
										)
									})
									.join(', '),
							},
						),
					)
				}

				if (result.unexpressed.length > 0) {
					// Said out loud rather than dropped quietly: a token set has
					// no vocabulary for these, so the file cannot carry them and
					// the admin would otherwise re-import a set that had lost an
					// override without saying so.
					notify(
						t(
							'thematiq',
							'{count} saved overrides are not part of the token set vocabulary and are not in the file: {names}',
							{
								count: result.unexpressed.length,
								names: result.unexpressed.join(', '),
							},
						),
					)
				}
			})
			.catch(function (error) {
				console.error('[thematiq] exporting the token set failed:', error)
				notify(t('thematiq', 'The token set could not be exported.'))
			})
	}

	return {
		// Pure, unit-tested without a DOM.
		nextTabIndex: nextTabIndex,
		slug: slug,
		componentsFor: componentsFor,
		componentById: componentById,
		rowsByState: rowsByState,
		parseHash: parseHash,
		hashFor: hashFor,
		hashIn: hashIn,
		exportCss: exportCss,
		liveTokens: liveTokens,
		componentScopes: componentScopes,
		applyScopes: applyScopes,
		PICKABLE: PICKABLE,
		OPTIONS: OPTIONS,
		POINTABLE: POINTABLE,
		STAGES: STAGES,
		FULL_VIEW: FULL_VIEW,
		// The interaction layer, driven under jsdom by
		// tests/vitest/playgroundInteraction.spec.js. Exported for that
		// alone: the browser reaches all of it through boot().
		build: build,
		setTab: setTab,
		select: select,
		enterComponent: enterComponent,
		exitComponent: exitComponent,
		renderStage: renderStage,
		cloneRow: cloneRow,
		wireReset: wireReset,
		bindStage: bindStage,
		interact: interact,
		pick: pick,
		decoratePickables: decoratePickables,
		toggleChoice: toggleChoice,
		setChoice: setChoice,
		pressButton: pressButton,
		say: say,
		// The browser entry point.
		boot: boot,
	}
})
