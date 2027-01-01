/**
 * SPDX-FileCopyrightText: 2026 Conduction / NL Design System Contributors
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Pure design-token / colour transforms for the NL Design System admin
 * settings page.
 *
 * These functions are framework-light and side-effect-free so they can be
 * unit-tested offline (Vitest, `tests/vitest/`) and reused. The admin settings
 * script (`js/admin.js`) consumes them via the `window.NldesignTokenTransforms`
 * global it registers, falling back to inline copies if this module is not
 * loaded (so a missing script can never break the live theming page).
 *
 * Dual-mode: exports via `module.exports` under Node (Vitest) and assigns to
 * `window.NldesignTokenTransforms` in the browser. No `import`/`export` syntax
 * so it can be served as a plain <script> alongside admin.js without a bundler.
 */

;(function (root, factory) {
	var api = factory()
	if (typeof module !== 'undefined' && module.exports) {
		module.exports = api
	}
	if (root) {
		root.NldesignTokenTransforms = api
	}
})(typeof self !== 'undefined' ? self : this, function () {
	'use strict'

	/**
	 * Darken a 6-digit hex colour by the given fraction (0–1).
	 * Returns the original value unchanged if it is not a #RRGGBB hex string.
	 *
	 * @param {string} hex A #RRGGBB colour.
	 * @param {number} fraction The fraction to darken by (0 = unchanged, 1 = black).
	 * @return {string} The darkened #rrggbb colour, or the original input.
	 */
	function darkenHex(hex, fraction) {
		var m = /^#([0-9a-fA-F]{6})$/.exec(hex)
		if (m === null) {
			return hex
		}
		var f = Math.min(1, Math.max(0, Number(fraction) || 0))
		var r = Math.max(0, Math.round(parseInt(m[1].substring(0, 2), 16) * (1 - f)))
		var g = Math.max(0, Math.round(parseInt(m[1].substring(2, 4), 16) * (1 - f)))
		var b = Math.max(0, Math.round(parseInt(m[1].substring(4, 6), 16) * (1 - f)))
		return '#' + pad2(r) + pad2(g) + pad2(b)
	}

	/**
	 * Two-digit lower-case hex for a 0–255 channel value.
	 *
	 * @param {number} value A channel value.
	 * @return {string} Two hex digits.
	 */
	function pad2(value) {
		return ('0' + value.toString(16)).slice(-2)
	}

	/**
	 * Derive the preview palette for a token set from its theming metadata.
	 *
	 * Mirrors the `getPreviewColors` logic in admin.js: the primary colour comes
	 * from `tokenSet.theming.primary_color`, the hover is a 10%-darker shade, and
	 * the primary text is always white. Falls back to a neutral dark when no
	 * theming metadata is present.
	 *
	 * @param {?object} tokenSet A token-set entry (from token-sets.json), or null.
	 * @return {{primary: string, primaryHover: string, primaryText: string}} The palette.
	 */
	function getPreviewColors(tokenSet) {
		var primary =
			tokenSet && tokenSet.theming && tokenSet.theming.primary_color
				? tokenSet.theming.primary_color
				: '#333333'
		return {
			primary: primary,
			primaryHover: darkenHex(primary, 0.1),
			primaryText: '#ffffff',
		}
	}

	/**
	 * Normalise a colour value into a #RRGGBB string suitable for an
	 * `<input type="color">` picker. Handles #RRGGBB (passthrough), #RGB
	 * (expanded), an `r, g, b` triplet (the shape the `-rgb` tokens take),
	 * and empty/invalid (→ #000000). Named colours / other CSS
	 * colour syntaxes are NOT resolved here (admin.js does that via a canvas in
	 * the browser); this pure helper returns the safe fallback for them.
	 *
	 * @param {?string} value A colour value.
	 * @return {string} A #RRGGBB string.
	 */
	function normaliseColorForPicker(value) {
		if (value === undefined || value === null || value === '') {
			return '#000000'
		}
		var v = String(value).trim()
		if (/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(v) === true) {
			return expandHex(v).toLowerCase()
		}
		var triplet = /^(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})$/.exec(v)
		if (triplet !== null) {
			return channelsToHex(triplet.slice(1).map(Number))
		}
		return null
	}

	/**
	 * A #rgb colour as #rrggbb; a #rrggbb colour as it is.
	 *
	 * @param {string} v The colour.
	 * @return {string} The six-digit colour.
	 */
	function expandHex(v) {
		if (v.length === 7) {
			return v
		}
		return '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3]
	}

	/**
	 * Three channel values as a #rrggbb string; a channel above 255 is cut to 255.
	 *
	 * @param {Array<number>} channels The red, green and blue channels.
	 * @return {string} The colour.
	 */
	function channelsToHex(channels) {
		return (
			'#'
			+ channels
				.map(function (channel) {
					return ('0' + Math.min(255, channel).toString(16)).slice(-2)
				})
				.join('')
		)
	}

	/**
	 * A colour as the `r, g, b` triplet the `-rgb` tokens hold.
	 *
	 * Nextcloud 32 mixes its note-card fills from these (`rgba(var(--color-
	 * success-rgb), 0.1)`), so the value has to be the bare triplet, not a
	 * colour. The editor offers a colour picker for such a token and writes the
	 * triplet, so nobody has to work one out by hand.
	 *
	 * @param {?string} value A #RRGGBB / #RGB colour, or a triplet already.
	 * @return {?string} `r, g, b`, or null when the value is not one of those.
	 */
	function hexToRgbTriplet(value) {
		var hex = normaliseColorForPicker(value)
		if (
			hex === null
			|| value === undefined
			|| value === null
			|| String(value).trim() === ''
		) {
			return null
		}
		return [1, 3, 5]
			.map(function (at) {
				return parseInt(hex.slice(at, at + 2), 16)
			})
			.join(', ')
	}

	/**
	 * Resolve the human-readable display name for a design-system id.
	 *
	 * @param {string} dsId A design-system id (`none`, `nldesign`, …).
	 * @return {string} The display name, or the id itself when unknown.
	 */
	function designSystemLabel(dsId) {
		var names = {
			none: 'Stock Nextcloud',
			nldesign: 'NL Design System',
		}
		return names[dsId] || dsId
	}

	/**
	 * Group a flat list of DTCG import diagnostics (`{path, reason, detail?}`,
	 * the shape a custom-token-set upload response's `skipped`/`errors` arrays
	 * carry) by `reason`, sorted alphabetically by reason so rendering is
	 * stable. Framework-free and i18n-free — the caller (admin.js) turns each
	 * `reason` code into a localised label; this only groups.
	 *
	 * @param {Array<{path: string, reason: string, detail?: string}>} entries Diagnostic entries.
	 * @return {Array<{reason: string, items: Array<{path: string, reason: string, detail?: string}>}>}
	 *   One group per distinct reason, alphabetically ordered.
	 */
	function groupDiagnosticsByReason(entries) {
		if (!Array.isArray(entries) || entries.length === 0) {
			return []
		}

		var byReason = {}
		entries.forEach(function (entry) {
			var reason = (entry && entry.reason) || 'unknown'
			if (byReason[reason] === undefined) {
				byReason[reason] = []
			}
			byReason[reason].push(entry)
		})

		return Object.keys(byReason)
			.sort()
			.map(function (reason) {
				return { reason: reason, items: byReason[reason] }
			})
	}

	/**
	 * The CSS named colours, and `transparent`. Mirrors `TokenValueValidator::NAMED_COLOURS`.
	 */
	var NAMED_COLOURS =
		'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen transparent'.split(
			' ',
		)

	/**
	 * The token a value refers to, when it is a reference `var(--nldesign-...)`,
	 * else null. Mirrors `TokenReference::targetOf()`.
	 *
	 * @param {string} value The token value.
	 * @return {string|null} The referred token's name.
	 */
	function referenceTarget(value) {
		var match = /^var\(\s*(--nldesign-[a-z0-9-]+)\s*\)$/i.exec(
			String(value).trim(),
		)
		return match === null ? null : match[1].toLowerCase()
	}

	/**
	 * Whether a value is valid for its token type. Mirrors `TokenValueValidator::isValid()`;
	 * both run tests/Unit/fixtures/token-value-grammar.json.
	 *
	 * @param {string} type `color`, `duration`, `easing`, `rgb` or `text`.
	 * @param {string} value The value.
	 * @return {boolean} True when it passes.
	 */
	function isValidTokenValue(type, value) {
		var v = String(value).trim()

		switch (type) {
			case 'color':
				return isValidColour(v.toLowerCase())
			case 'duration':
				return isValidDuration(v)
			case 'easing':
				return isValidEasing(v)
			case 'rgb':
				return isValidRgbTriplet(v)
			default:
				return v !== ''
		}
	}

	/**
	 * Whether a lower-cased value is a hex colour, an rgb/rgba/hsl/hsla call or a named colour.
	 *
	 * @param {string} v The value.
	 * @return {boolean} True when it passes.
	 */
	function isValidColour(v) {
		var number = '\\s*-?[0-9.]+%?\\s*'
		var call = '^(rgb|rgba|hsl|hsla)\\((' + number + ',){2}' + number
		return (
			/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(v)
			|| new RegExp(call + '(,' + number + ')?\\)$').test(v)
			|| NAMED_COLOURS.indexOf(v) !== -1
		)
	}

	/**
	 * Whether a value is a duration in ms (up to 5000) or s (up to 5).
	 *
	 * @param {string} v The value.
	 * @return {boolean} True when it passes.
	 */
	function isValidDuration(v) {
		var match = /^([0-9]+(?:\.[0-9]+)?)(ms|s)$/.exec(v)
		return (
			match !== null && parseFloat(match[1]) <= (match[2] === 's' ? 5 : 5000)
		)
	}

	/**
	 * Whether a value is a named easing or a cubic-bezier with its x values in 0 to 1.
	 *
	 * @param {string} v The value.
	 * @return {boolean} True when it passes.
	 */
	function isValidEasing(v) {
		var keywords = ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out']
		if (keywords.indexOf(v) !== -1) {
			return true
		}
		return isValidBezier(v)
	}

	/**
	 * Whether a value is a cubic-bezier with its x values in 0 to 1.
	 *
	 * @param {string} v The value.
	 * @return {boolean} True when it passes.
	 */
	function isValidBezier(v) {
		var n = '\\s*(-?[0-9]*\\.?[0-9]+)\\s*'
		var match = new RegExp(
			'^cubic-bezier\\(' + n + ',' + n + ',' + n + ',' + n + '\\)$',
		).exec(v)
		return (
			match !== null
			&& parseFloat(match[1]) >= 0
			&& parseFloat(match[1]) <= 1
			&& parseFloat(match[3]) >= 0
			&& parseFloat(match[3]) <= 1
		)
	}

	/**
	 * Whether a value is an `r, g, b` triplet with every channel up to 255.
	 *
	 * @param {string} v The value.
	 * @return {boolean} True when it passes.
	 */
	function isValidRgbTriplet(v) {
		var match = /^([0-9]{1,3})\s*,\s*([0-9]{1,3})\s*,\s*([0-9]{1,3})$/.exec(v)
		return match !== null && Math.max(+match[1], +match[2], +match[3]) <= 255
	}

	/**
	 * Split a colour into the six-digit hex the native picker takes and an opacity percentage.
	 *
	 * @param {string} value `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa` or `rgb()`/`rgba()`.
	 * @return {{hex: string, alpha: number}|null} The parts, or null when it cannot be read.
	 */
	function splitAlpha(value) {
		var v = String(value).trim().toLowerCase()
		var hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(v)
		var parts = hex !== null ? hexParts(hex[1]) : rgbParts(v)

		if (parts === null) {
			return null
		}

		return {
			hex: channelsToHex(parts.channels),
			alpha: Math.round(parts.alpha * 100),
		}
	}

	/**
	 * The channels and the opacity of the digits of a hex colour.
	 *
	 * @param {string} digits The 3, 4, 6 or 8 digits after the `#`.
	 * @return {{channels: Array<number>, alpha: number}} The channels and the opacity from 0 to 1.
	 */
	function hexParts(digits) {
		if (digits.length <= 4) {
			digits = digits
				.split('')
				.map(function (c) {
					return c + c
				})
				.join('')
		}
		return {
			channels: [0, 2, 4].map(function (i) {
				return parseInt(digits.slice(i, i + 2), 16)
			}),
			alpha: digits.length === 8 ? parseInt(digits.slice(6, 8), 16) / 255 : 1,
		}
	}

	/**
	 * The channels and the opacity of an `rgb()` or `rgba()` colour.
	 *
	 * @param {string} v The lower-cased colour.
	 * @return {{channels: Array<number>, alpha: number}|null} The parts, or null when it is neither.
	 */
	function rgbParts(v) {
		var rgb =
			/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(
				v,
			)
		if (rgb === null) {
			return null
		}
		return {
			channels: [+rgb[1], +rgb[2], +rgb[3]],
			alpha: rgb[4] !== undefined ? Math.min(1, parseFloat(rgb[4])) : 1,
		}
	}

	/**
	 * Join a six-digit hex and an opacity percentage: `#rrggbbaa`, or `#rrggbb` at 100.
	 *
	 * @param {string} hex `#rrggbb`.
	 * @param {number} alpha 0 to 100.
	 * @return {string} The colour.
	 */
	function joinAlpha(hex, alpha) {
		var percent = Math.max(0, Math.min(100, Math.round(Number(alpha))))
		if (percent === 100) {
			return hex
		}

		return hex + ('0' + Math.round((percent / 100) * 255).toString(16)).slice(-2)
	}

	/**
	 * Page text among Nextcloud's own variables; the editor measures each
	 * against the page background (OverridesCssBuilder::LIGHT_TEXT_PAIRS).
	 */
	var TEXT_CONTRAST_TOKENS = [
		'--color-main-text',
		'--color-text-maxcontrast',
		'--color-text-lighter',
	]

	/**
	 * Relative luminance of a #rrggbb colour (WCAG 2).
	 *
	 * @param {string} hex `#rrggbb`.
	 * @return {number} The luminance.
	 */
	function luminance(hex) {
		var channels = [1, 3, 5].map(function (start) {
			var value = parseInt(hex.slice(start, start + 2), 16) / 255
			return value <= 0.03928
				? value / 12.92
				: Math.pow((value + 0.055) / 1.055, 2.4)
		})
		return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
	}

	/**
	 * The contrast ratio of two colours, lighter over darker.
	 *
	 * @param {string} first A #rrggbb colour.
	 * @param {string} second A #rrggbb colour.
	 * @return {number} The ratio, from 1 to 21.
	 */
	function contrastRatio(first, second) {
		var light = Math.max(luminance(first), luminance(second))
		var dark = Math.min(luminance(first), luminance(second))
		return (light + 0.05) / (dark + 0.05)
	}

	/**
	 * The contrast of a page text colour on the page background, when it falls
	 * under 4.5:1 (WCAG 1.4.3). The server steps such a value when it writes
	 * the file; the editor says so beside the field.
	 *
	 * @param {string} name The token.
	 * @param {string} value Its colour.
	 * @param {string} background The page background; white when it is not a colour.
	 * @return {?number} The ratio to two decimals (floored), or null when it passes or cannot be measured.
	 */
	function textContrastShortfall(name, value, background) {
		if (TEXT_CONTRAST_TOKENS.indexOf(name) === -1) {
			return null
		}
		var foreground = value ? normaliseColorForPicker(value) : null
		if (foreground === null) {
			return null
		}
		var page =
			(background ? normaliseColorForPicker(background) : null) || '#ffffff'
		var ratio = contrastRatio(foreground, page)
		return ratio >= 4.5 ? null : Math.floor(ratio * 100) / 100
	}

	return {
		TEXT_CONTRAST_TOKENS: TEXT_CONTRAST_TOKENS,
		textContrastShortfall: textContrastShortfall,
		isValidTokenValue: isValidTokenValue,
		referenceTarget: referenceTarget,
		splitAlpha: splitAlpha,
		joinAlpha: joinAlpha,
		darkenHex: darkenHex,
		getPreviewColors: getPreviewColors,
		normaliseColorForPicker: normaliseColorForPicker,
		hexToRgbTriplet: hexToRgbTriplet,
		designSystemLabel: designSystemLabel,
		groupDiagnosticsByReason: groupDiagnosticsByReason,
	}
})
