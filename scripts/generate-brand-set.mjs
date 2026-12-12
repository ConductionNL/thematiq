#!/usr/bin/env node

/**
 * Generate a FULL NL Design System token set for one brand.
 *
 * WHY THIS EXISTS
 * ---------------
 * `scripts/generate-tokens.mjs` turns the nl-design-system/themes repo into
 * `--nldesign-*` colour variables. That is enough to tint Nextcloud's own
 * chrome, and it is NOT enough to theme an NL Design System component: the
 * components read `--utrecht-*` / `--ams-*` tokens, and a set that defines
 * only `--nldesign-*` leaves every button, textbox and pagination control
 * rendering in the upstream default. Measured on this repo before this
 * script existed: 4 of 48 token sets defined the component vocabulary. The
 * other 44 produced a page that looks like the generic design system wearing
 * one accent colour.
 *
 * A set generated here covers the component vocabulary, so `portal.theme`
 * changes what a visitor actually sees rather than which class name is in
 * the DOM.
 *
 * HOW A SET IS COMPOSED — three sources, in precedence order
 * ---------------------------------------------------------
 *   A. The brand's own palette, verbatim from its upstream package.
 *   B. The brand's own component mapping, verbatim from its upstream package
 *      (e.g. RODS ships `dist/theme.css` with 582 `--utrecht-*` tokens that
 *      Rotterdam authored). This is authoritative and is never overwritten.
 *   C. The shared role layer (`css/tokens/vng.css`) fills ONLY the component
 *      tokens B does not define, with the colour ramp re-pointed at the
 *      brand. 707 of the role layer's declarations are `var()` aliases onto
 *      that ramp, which is why re-branding means replacing a ramp rather
 *      than re-authoring components.
 *   D. The `--nldesign-*` semantic layer Nextcloud's chrome and Portaliq's
 *      site renderer read, authored in the brand file.
 *
 * C is filtered by NAME against B before it is emitted, so a brand's own
 * decision always beats the shared fallback regardless of source order.
 *
 * The run prints exact coverage — how many component tokens came from the
 * brand, how many from the role layer, and how many literal colours the ramp
 * could not account for. That last number is the one worth reading: an
 * unsubstituted literal is a VNG colour that survived into the brand's file,
 * and it is invisible on screen until someone recognises the wrong blue.
 *
 * ONE FLAT `:root` BLOCK is emitted, deliberately. A shared applier rewrites
 * that selector to scope a set to a single portal; a second block or a
 * compound selector silently escapes the rewrite.
 *
 * Usage:
 *   node scripts/generate-brand-set.mjs <brandId> <pathToUpstreamPackage> [upstreamVersion]
 *
 * Example:
 *   npm pack @gemeente-rotterdam/design-tokens && tar xzf *.tgz
 *   node scripts/generate-brand-set.mjs rotterdam ./package 1.1.0
 */

/* global console, process */

import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { converter, loadConverterContext } from './lib/converter-context.mjs'
import { completeSemanticLayer, toHex } from './lib/partial-semantic.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))

const TOKENS_DIR = join(__dirname, '..', 'css', 'tokens')
const BRANDS_DIR = join(__dirname, 'brands')
const TOKEN_SETS_PATH = join(__dirname, '..', 'token-sets.json')
const ROLE_LAYER_PATH = join(TOKENS_DIR, 'vng.css')

/**
 * The stylesheet with every `/* ... *\/` comment removed.
 *
 * Comments are prose, and prose is where a declaration scanner goes wrong:
 * an apostrophe ("VNG's") toggles the quote state, and a token named in
 * backticks (`--utrecht-document-background-color: ...`) reads as a
 * declaration whose value runs until the next unquoted `;`. The comment at
 * css/tokens/vng.css:78 did both, and the scan swallowed the whole
 * `--nldesign-*` semantic layer that follows it, 46 declarations, found while
 * testing thematiq#2687. So the comments go first, quote-aware: a `/*`
 * inside a quoted value (a data URI, say) is content, not a comment.
 *
 * @param {string} css Stylesheet source.
 * @returns {string} The same source with its comments blanked to one space.
 */
export function withoutComments(css) {
	let out = ''
	let index = 0
	let quote = null

	while (index < css.length) {
		const character = css[index]

		if (quote !== null) {
			if (character === quote && css[index - 1] !== '\\') {
				quote = null
			}
			out += character
			index++
		} else if (character === '"' || character === "'") {
			quote = character
			out += character
			index++
		} else if (character === '/' && css[index + 1] === '*') {
			const end = css.indexOf('*/', index + 2)
			// An unterminated comment runs to the end of the sheet, as in CSS.
			index = end === -1 ? css.length : end + 2
			out += ' '
		} else {
			out += character
			index++
		}
	}

	return out
}

/**
 * Every custom-property declaration in a stylesheet, in source order.
 *
 * Scans rather than pattern-matches, because a token value can legitimately
 * contain the character that ends a declaration. `[^;}]+` looks correct and
 * truncates
 *
 *     --ams-date-input-...-background-image: url('data:image/svg+xml;base64,…');
 *
 * at the `;` inside the data URI, emitting an unterminated `url('…` that
 * leaves the whole `:root` block unparseable from that line onward. Two
 * declarations in the role layer are of this shape, and the resulting file
 * still LOOKS right for its first 2,987 lines.
 *
 * So: `;` and `}` terminate a value only outside quotes and outside
 * parentheses.
 *
 * @param {string} css Stylesheet source.
 * @returns {Array<{name: string, value: string}>} Declarations in order.
 */
export function readDeclarations(source) {
	const css = withoutComments(source)
	const declarations = []
	const namePattern = /(--[A-Za-z0-9_-]+)\s*:/g
	let match

	while ((match = namePattern.exec(css)) !== null) {
		let index = namePattern.lastIndex
		let depth = 0
		let quote = null
		let value = ''

		while (index < css.length) {
			const character = css[index]

			if (quote !== null) {
				if (character === quote && css[index - 1] !== '\\') {
					quote = null
				}
			} else if (character === '"' || character === "'") {
				quote = character
			} else if (character === '(') {
				depth++
			} else if (character === ')') {
				depth--
			} else if ((character === ';' || character === '}') && depth <= 0) {
				break
			}

			value += character
			index++
		}

		// Collapse internal whitespace: upstream pretty-printers wrap long
		// `var(\n  --name\n)` values across lines, and passing those through
		// verbatim puts raw newlines and foreign indentation inside a block
		// this file otherwise formats consistently. Quoted content is left
		// alone — a data URI has no whitespace to collapse, and rewriting one
		// would corrupt it.
		const collapsed =
			value.includes("'") === true || value.includes('"') === true
				? value.trim()
				: value.replace(/\s+/g, ' ').trim()

		declarations.push({ name: match[1], value: collapsed })
		namePattern.lastIndex = index
	}

	return declarations
}

/**
 * Last-wins de-duplication.
 *
 * Upstream files legitimately redefine a token (RODS resolves
 * `--rods-color-base-green` to a tint further down its own file), so the
 * final occurrence is the effective one and is what must be emitted.
 *
 * @param {Array<{name: string, value: string}>} declarations Input.
 * @returns {Map<string, string>} Effective name → value.
 */
export function effective(declarations) {
	const result = new Map()
	for (const { name, value } of declarations) {
		result.set(name, value)
	}
	return result
}

/**
 * Normalise a hex colour so `#FFF`, `#ffffff` and `#FFFFFF` compare equal.
 *
 * Only 3- and 6-digit hexes are folded. An 8-digit hex carries alpha and is
 * left alone, because the ramp's alpha entries are geometry rather than
 * brand and must not be swapped by value.
 *
 * @param {string} hex A hex colour.
 * @returns {string} Lower-case 6-digit form, or the input unchanged.
 */
function normaliseHex(hex) {
	const value = hex.toLowerCase()
	if (/^#[0-9a-f]{3}$/.test(value) === true) {
		return '#' + value[1] + value[1] + value[2] + value[2] + value[3] + value[3]
	}
	return value
}

/**
 * Render one `--name: value;` line.
 *
 * @param {string} name Property name.
 * @param {string} value Property value.
 * @returns {string} The declaration line.
 */
function declaration(name, value) {
	return `\t${name}: ${value};`
}

/**
 * The ramp steps of a brand that do not say where their value came from.
 *
 * A ramp value without a source is a colour nobody can check: was it quoted
 * from the brand, or chosen, and against which contrast rule? The example sets
 * mix quoted and chosen steps, so the source is what tells them apart
 * (openspec/changes/example-gemeente-theme, task 1.1a).
 *
 * @param {object} brand The parsed brand file.
 * @return {string[]} The ramp keys whose `from` is missing or empty.
 */
export function rampStepsWithoutSource(brand) {
	return Object.entries(brand.ramp ?? {})
		.filter(([, entry]) => typeof entry?.from !== 'string' || entry.from.trim() === '')
		.map(([key]) => key)
}

/**
 * Print a message and stop the run with exit code 1.
 *
 * @param {string} message What went wrong.
 */
function fail(message) {
	console.error(message)
	process.exit(1)
}

/**
 * Read a brand file and refuse one that cannot be generated.
 *
 * @param {string|undefined} brandId The brand id from the command line.
 * @returns {object} The parsed brand file.
 */
function loadBrand(brandId) {
	// The upstream path is required only by brands that declare one; a brand
	// with an inline palette is generated with the id alone.
	if (!brandId) {
		fail(
			'Usage: node scripts/generate-brand-set.mjs <brandId> [pathToUpstreamPackage] [upstreamVersion]',
		)
	}

	const brandPath = join(BRANDS_DIR, `${brandId}.json`)
	if (existsSync(brandPath) === false) {
		fail(`No brand definition at ${brandPath}`)
	}

	const brand = JSON.parse(readFileSync(brandPath, 'utf8'))

	const unsourced = rampStepsWithoutSource(brand)
	if (unsourced.length > 0) {
		fail(
			`Brand '${brandId}': ramp step(s) without a \`from\`: ${unsourced.join(', ')}. Say where each value came from.`,
		)
	}

	return brand
}

/**
 * The body of the first rule whose selector is exactly `selector`.
 *
 * A package that ships its light theme and its dark-mode and viewport
 * overrides in one stylesheet would otherwise be read last-wins across all of
 * them, so a dark value replaces the light one.
 *
 * @param {string} css Stylesheet source.
 * @param {string} selector The rule's selector, e.g. `.utrecht-theme`.
 * @returns {string} The rule's body, or '' when there is no such rule.
 */
export function ruleBody(css, selector) {
	const pattern = new RegExp('(^|[}\\s])' + selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{')
	const match = pattern.exec(css)
	if (match === null) {
		return ''
	}
	let index = match.index + match[0].length
	const start = index
	let depth = 1
	while (index < css.length && depth > 0) {
		if (css[index] === '{') {
			depth++
		} else if (css[index] === '}') {
			depth--
		}
		index++
	}
	return css.slice(start, index - 1)
}

/**
 * Read an upstream stylesheet, narrowed to `upstream.onlyBlock` when set.
 *
 * @param {object} brand The parsed brand file.
 * @param {string} path The stylesheet path.
 * @returns {string} The source to read declarations from.
 */
function readUpstreamCss(brand, path) {
	const css = readFileSync(path, 'utf8')
	return brand.upstream.onlyBlock !== undefined ? ruleBody(css, brand.upstream.onlyBlock) : css
}

/**
 * Sections A + B from a published package: the brand's palette and its own
 * NL Design System mapping (RODS does this).
 *
 * @param {object} brand The parsed brand file.
 * @param {string} upstreamPath Where the package was unpacked.
 * @returns {{palette: Map<string, string>, brandComponents: Map<string, string>}} A and B.
 */
function readUpstreamSources(brand, upstreamPath) {
	const palette = new Map()
	const palettePath = join(upstreamPath, brand.upstream.paletteFile)
	const themePath = join(upstreamPath, brand.upstream.themeFile)

	for (const required of [palettePath, themePath]) {
		if (existsSync(required) === false) {
			fail(`Upstream file missing: ${required}`)
		}
	}

	const prefix = brand.upstream.palettePrefix
	for (const [name, value] of effective(
		readDeclarations(readUpstreamCss(brand, palettePath)).filter((d) =>
			d.name.startsWith(prefix),
		),
	)) {
		palette.set(name, value)
	}

	// Everything that is NOT the brand's private palette prefix: these are
	// the NL Design System component tokens the brand itself decided on.
	const brandComponents = effective(
		readDeclarations(readUpstreamCss(brand, themePath)).filter(
			(d) => d.name.startsWith(prefix) === false,
		),
	)

	// The theme file also restates palette entries; fold them in so every
	// var() reference in B resolves without reaching outside this file.
	for (const { name, value } of readDeclarations(
		readUpstreamCss(brand, themePath),
	)) {
		if (name.startsWith(prefix) === true) {
			palette.set(name, value)
		}
	}

	return { palette, brandComponents }
}

/**
 * Sections A + B from the brand file itself: an inline palette, plus the
 * component mapping captured off a running site when the brand has one.
 *
 * @param {object} brand The parsed brand file.
 * @param {string} brandId The brand id, for the error message.
 * @returns {{palette: Map<string, string>, brandComponents: Map<string, string>}} A and B.
 */
function readInlineSources(brand, brandId) {
	const palette = new Map()
	const brandComponents = new Map()

	for (const [name, value] of Object.entries(brand.palette ?? {})) {
		if (name.startsWith('_') === true) {
			continue
		}
		palette.set(name, value)
	}

	if (palette.size === 0) {
		fail(
			`Brand '${brandId}' declares neither an \`upstream\` package nor an inline \`palette\`.`,
		)
	}

	// A brand whose component mapping was CAPTURED rather than installed.
	// Same role as `upstream.themeFile`: these are the brand's own
	// decisions about NL Design System components, and section C fills only
	// what they leave out.
	//
	// Held in a separate file because it is machine-captured and roughly
	// 900 entries; mixing it into the hand-authored brand file would bury
	// the decisions a reader needs in a wall of measurements.
	if (brand.componentsFile !== undefined) {
		const componentsPath = join(BRANDS_DIR, brand.componentsFile)
		if (existsSync(componentsPath) === false) {
			fail(`Captured components file missing: ${componentsPath}`)
		}

		const captured = JSON.parse(readFileSync(componentsPath, 'utf8'))
		for (const [name, value] of Object.entries(captured.tokens ?? {})) {
			brandComponents.set(name, value)
		}
	}

	return { palette, brandComponents }
}

/**
 * The name-keyed and value-keyed ramp substitution tables for section C.
 *
 * Name-keyed: --vng-color-<key> / --tilburg-color-<key>. The old-value →
 * new-value table is built at the same time, so the literal colours scattered
 * through the role layer's own component declarations travel with the ramp
 * instead of staying VNG blue.
 *
 * @param {object} brand The parsed brand file.
 * @param {Map<string, string>} roleEffective The role layer, last-wins.
 * @returns {{rampByName: Map<string, string>, rampByValue: Map<string, string>}} The tables.
 */
export function buildRampTables(brand, roleEffective) {
	const rampByName = new Map()
	const rampByValue = new Map()

	for (const [key, entry] of Object.entries(brand.ramp)) {
		const newValue = entry.value
		for (const family of ['--vng-color-', '--tilburg-color-']) {
			const name = family + key
			rampByName.set(name, newValue)

			const oldValue = roleEffective.get(name)
			if (oldValue !== undefined && oldValue.startsWith('#') === true) {
				rampByValue.set(normaliseHex(oldValue), newValue)
			}
		}
	}

	// Literals the role layer hard-codes inside component declarations rather
	// than reaching for the ramp. They have no ramp NAME to key on, so the
	// brand names them by value. Set last: when a literal equals a ramp step's
	// value (the role layer's #004488 is both blue-500 and the interaction
	// colour), the brand's explicit choice for the literal wins.
	for (const [oldValue, entry] of Object.entries(brand.literalOverrides ?? {})) {
		rampByValue.set(normaliseHex(oldValue), entry.value)
	}

	return { rampByName, rampByValue }
}

/**
 * Swap every hex literal in a value for its ramp replacement, counting the
 * literals the ramp has no replacement for.
 *
 * @param {string} value A role-layer value.
 * @param {Map<string, string>} rampByValue Old hex → new value.
 * @param {Map<string, number>} unsubstituted Collects literals left unchanged, with their count.
 * @returns {string} The value with the ramp re-pointed.
 */
export function substituteLiterals(value, rampByValue, unsubstituted) {
	return value.replace(/#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b/g, (hex) => {
		const swapped = rampByValue.get(normaliseHex(hex))
		if (swapped !== undefined) {
			return swapped
		}
		unsubstituted.set(
			normaliseHex(hex),
			(unsubstituted.get(normaliseHex(hex)) ?? 0) + 1,
		)
		return hex
	})
}

/**
 * Whether a role-layer value carries a colour the brand did not supply: a hex
 * literal the ramp has no replacement for, or an rgb()/hsl() literal.
 *
 * @param {string} value A role-layer value.
 * @param {Map<string, string>} rampByValue Old hex → new value.
 * @returns {boolean} True when the value would carry a role-layer colour.
 */
function carriesUnsuppliedColour(value, rampByValue) {
	if (/\b(?:rgba?|hsla?)\(/i.test(value) === true) {
		return true
	}
	const hexes = value.match(/#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b/g) ?? []
	return hexes.some((hex) => rampByValue.has(normaliseHex(hex)) === false)
}

/**
 * The names a value reads through `var()`.
 *
 * @param {string} value A declaration value.
 * @returns {string[]} The custom-property names it references.
 */
function referencedNames(value) {
	return [...value.matchAll(/var\(\s*(--[A-Za-z0-9_-]+)/g)].map((match) => match[1])
}

/**
 * The role-layer declarations a PARTIAL brand leaves to Nextcloud.
 *
 * A partial brand file (`"rampMode": "partial"`) names only the colours the
 * organisation publishes. A ramp step it leaves out is not declared, and every
 * role-layer declaration that would carry a colour the brand did not supply is
 * left out too: directly (a role-layer literal the ramp does not replace) or
 * through `var()` (a missing ramp step, or another declaration left out). The
 * role layer's typefaces are left out the same way. What
 * is left out falls back to Nextcloud's own value through the bridge, instead
 * of to the role layer's VNG and Tilburg colours.
 *
 * @param {Map<string, string>} roleEffective The role layer, last-wins.
 * @param {Map<string, string>} rampByName The brand's ramp, by role-layer name.
 * @param {Map<string, string>} rampByValue Old hex → new value.
 * @param {Iterable<string>} [seed] Names to leave out as well, with what reads them.
 * @returns {Set<string>} The names left out.
 */
export function namesLeftToNextcloud(roleEffective, rampByName, rampByValue, seed = []) {
	const left = new Set(seed)
	for (const [name, value] of roleEffective) {
		const isRampStep = name.startsWith('--vng-color-') === true || name.startsWith('--tilburg-color-') === true
		// A typeface is the organisation's as much as a colour is.
		const isTypeface = name.endsWith('-font-family') === true
		if (isTypeface === true || (isRampStep === true ? rampByName.has(name) === false : carriesUnsuppliedColour(value, rampByValue) === true)) {
			left.add(name)
		}
	}

	let grew = true
	while (grew === true) {
		grew = false
		for (const [name, value] of roleEffective) {
			if (left.has(name) === true || rampByName.has(name) === true) {
				continue
			}
			if (referencedNames(value).some((ref) => left.has(ref) === true)) {
				left.add(name)
				grew = true
			}
		}
	}

	return left
}

/**
 * Section C: the shared role layer filling only what B leaves undefined, with
 * the colour ramp re-pointed at the brand.
 *
 * @param {object} brand The parsed brand file.
 * @param {Map<string, string>} brandComponents Section B; its names are skipped.
 * @param {Set<string>} overrideTargets Names the brand overrides deliberately.
 * @param {Set<string>} overrideApplied Collects the overrides that matched.
 * @returns {{roleFill: Array<{name: string, value: string}>, fromRoleLayer: number, unsubstituted: Map<string, number>, leftOut: number}} The fill and its counts.
 */
function fillFromRoleLayer(brand, brandComponents, overrideTargets, overrideApplied) {
	const roleEffective = effective(
		readDeclarations(readFileSync(ROLE_LAYER_PATH, 'utf8')),
	)
	const { rampByName, rampByValue } = buildRampTables(brand, roleEffective)
	const leftToNextcloud = brand.rampMode === 'partial'
		? namesLeftToNextcloud(roleEffective, rampByName, rampByValue)
		: new Set()

	const unsubstituted = new Map()
	const roleFill = []
	let fromRoleLayer = 0

	for (const [name, rawValue] of roleEffective) {
		// The brand's own decision always wins.
		if (brandComponents.has(name) === true) {
			continue
		}

		// A partial brand leaves what it did not publish to Nextcloud.
		if (leftToNextcloud.has(name) === true) {
			continue
		}

		let value =
			rampByName.has(name) === true
				? rampByName.get(name)
				: substituteLiterals(rawValue, rampByValue, unsubstituted)

		if (name.startsWith('--nldesign-') === true) {
			// D authors these; never let the role layer's copy through.
			continue
		}

		// The role layer's own pass at the deliberate overrides. The logo
		// tokens live HERE rather than in A or B — the role layer bakes a VNG
		// mark into them — so without this an override of one matches nothing
		// and is reported as stale while the wrong logo still ships.
		if (overrideTargets.has(name) === true) {
			value = brand.upstreamOverrides[name].value
			overrideApplied.add(name)
		}

		roleFill.push({ name, value })
		if (
			name.startsWith('--vng-color-') === false
			&& name.startsWith('--tilburg-color-') === false
		) {
			fromRoleLayer++
		}
	}

	return { roleFill, fromRoleLayer, unsubstituted, leftOut: leftToNextcloud.size }
}

/**
 * The `--nldesign-color-*` entries and the `r, g, b` triples derived from the
 * status colours.
 *
 * @param {object} semanticColours The brand file's `semantic` block.
 * @returns {Array<{name: string, value: string}>} The colour declarations.
 */
function semanticColourTokens(semanticColours) {
	const tokens = []
	for (const [key, value] of Object.entries(semanticColours)) {
		// `_`-prefixed keys are prose for the reader of the brand file, not tokens.
		if (key.startsWith('_') === true) {
			continue
		}
		tokens.push({ name: `--nldesign-color-${key}`, value })
	}
	// Nextcloud reads the status colours twice: as a colour and as the bare
	// `r, g, b` triple its translucent fills are mixed from. A brand file names
	// the colour once; the triple follows from it (thematiq#1006).
	for (const key of ['error', 'warning', 'success', 'info']) {
		const hex = semanticColours[key]
		if (typeof hex !== 'string' || semanticColours[`${key}-rgb`] !== undefined) {
			continue
		}
		const digits = normaliseHex(hex).slice(1)
		tokens.push({
			name: `--nldesign-color-${key}-rgb`,
			value: [0, 2, 4].map((offset) => parseInt(digits.slice(offset, offset + 2), 16)).join(', '),
		})
	}
	return tokens
}

/**
 * The optional weight, size and space steps.
 *
 * No layer in the app reads them under the --nldesign- prefix, so they are
 * written under the brand's own prefix, where the vocabulary audit leaves them
 * alone (thematiq#1006; they used to be foreign --nldesign-* names).
 *
 * @param {object} brand The parsed brand file.
 * @returns {Array<{name: string, value: string}>} The declarations.
 */
function brandScaleTokens(brand) {
	const tokens = []
	const typography = brand.typography ?? {}
	if (typography.weightNormal !== undefined) {
		tokens.push({
			name: `--${brand.id}-font-weight-normal`,
			value: typography.weightNormal,
		})
	}
	if (typography.weightBold !== undefined) {
		tokens.push({
			name: `--${brand.id}-font-weight-bold`,
			value: typography.weightBold,
		})
	}

	for (const [step, sizes] of Object.entries(typography.scale ?? {})) {
		tokens.push({
			name: `--${brand.id}-font-size-${step}`,
			value: sizes.fontSize,
		})
		tokens.push({
			name: `--${brand.id}-line-height-${step}`,
			value: sizes.lineHeight,
		})
	}

	for (const [step, size] of Object.entries(brand.space ?? {})) {
		tokens.push({ name: `--${brand.id}-space-${step}`, value: size })
	}
	return tokens
}

/**
 * Section D: the --nldesign-* layer Nextcloud chrome and the Portaliq site
 * renderer read, authored in the brand file.
 *
 * @param {object} brand The parsed brand file.
 * @returns {Array<{name: string, value: string}>} The declarations, in emit order.
 */
function buildSemanticLayer(brand) {
	const semantic = semanticColourTokens(brand.semantic)
	// A partial brand may publish no logo or typeface; Nextcloud keeps its own.
	if (brand.logo !== undefined) {
		semantic.push({
			name: '--nldesign-logo-url',
			value: `url('../../${brand.logo}')`,
		})
	}
	if (brand.typography?.fontFamily !== undefined) {
		semantic.push({
			name: '--nldesign-font-family',
			value: brand.typography.fontFamily,
		})
	}
	// A dark header needs Nextcloud's app-menu icons left white; the defaults
	// layer inverts them to black for its white header. Optional, so a brand
	// with a light header simply omits it.
	if (brand.headerIconFilter !== undefined) {
		semantic.push({
			name: '--nldesign-header-icon-filter',
			value: brand.headerIconFilter,
		})
	}

	semantic.push(...brandScaleTokens(brand))

	for (const [key, size] of Object.entries(brand.borderRadius ?? {})) {
		if (key.startsWith('_') === true) {
			continue
		}
		const name =
			key === 'default'
				? '--nldesign-border-radius'
				: `--nldesign-border-radius-${key}`
		semantic.push({ name, value: size })
	}

	return semantic
}

/**
 * Section E: gaps neither upstream nor the role layer fills.
 *
 * Filtered against A/B/C rather than trusted: this section exists to fill
 * holes, and an entry that shadows a token one of those already defines is
 * an override wearing a gap-filler's name. Those are reported, not emitted.
 *
 * @param {object} brand The parsed brand file.
 * @param {object} sections The sections already built: `palette`, `brandComponents`, `roleFill`.
 * @returns {{overrides: Array<[string, string]>, shadowing: string[]}} The entries kept and the names dropped.
 */
function selectGapFillers(brand, { palette, brandComponents, roleFill }) {
	const shadowing = []
	const overrides = Object.entries(brand.componentOverrides ?? {})
		.filter(([name]) => name.startsWith('_') === false)
		.filter(([name]) => {
			const alreadyDefined =
				brandComponents.has(name) === true
				|| palette.has(name) === true
				|| roleFill.some((d) => d.name === name)
			if (alreadyDefined === true) {
				shadowing.push(name)
				return false
			}
			return true
		})
	return { overrides, shadowing }
}

/**
 * Where section A came from, for the file header and section A's comment.
 *
 * @param {object} brand The parsed brand file.
 * @param {string|undefined} upstreamVersion The package version, when given.
 * @returns {string} The provenance line.
 */
function describeProvenance(brand, upstreamVersion) {
	if (brand.upstream === undefined) {
		return brand.provenance ?? 'an inline palette'
	}
	return upstreamVersion
		? `${brand.upstream.package}@${upstreamVersion}`
		: brand.upstream.package
}

/**
 * The generated stylesheet: one flat `:root` block holding sections A, B, C,
 * E (when non-empty) and D, in that order.
 *
 * @param {object} brand The parsed brand file.
 * @param {string} brandId The brand id.
 * @param {string} provenance Where section A came from.
 * @param {object} sections `palette`, `brandComponents`, `roleFill`, `overrides`, `semantic`.
 * @returns {string} The stylesheet source.
 */
function renderSet(brand, brandId, provenance, sections) {
	const { palette, brandComponents, roleFill, overrides, semantic } = sections
	const lines = []
	lines.push('/**')
	lines.push(` * ${brand.name} Design Tokens`)
	lines.push(' *')
	lines.push(` * GENERATED by scripts/generate-brand-set.mjs from ${provenance}`)
	lines.push(
		` * plus the shared role layer (css/tokens/vng.css). Do not edit by hand —`,
	)
	lines.push(
		' * re-run the generator against scripts/brands/'
			+ brandId
			+ '.json instead.',
	)
	lines.push(' *')
	lines.push(' * Section A is the brand palette, verbatim upstream.')
	lines.push(
		" * Section B is the brand's OWN component mapping, verbatim upstream.",
	)
	lines.push(
		' * Section C is the shared role layer filling only what B leaves undefined,',
	)
	lines.push(' *   with the colour ramp re-pointed at this brand.')
	lines.push(
		' * Section D is the --nldesign-* layer Nextcloud chrome and the Portaliq',
	)
	lines.push(' *   site renderer read.')
	lines.push(' *')
	lines.push(
		' * ONE FLAT :root BLOCK, deliberately — a shared applier rewrites this',
	)
	lines.push(
		' * selector to scope the set to one portal, and a second block or a compound',
	)
	lines.push(' * selector silently escapes that rewrite.')
	lines.push(' */')
	lines.push('')
	lines.push(':root {')

	lines.push(`\t/* --- A. ${brand.name} palette (${provenance}) --- */`)
	for (const [name, value] of palette) {
		lines.push(declaration(name, value))
	}

	lines.push('')
	lines.push(
		`\t/* --- B. ${brand.name}'s own NL Design System component mapping --- */`,
	)
	for (const [name, value] of brandComponents) {
		lines.push(declaration(name, value))
	}

	lines.push('')
	lines.push(
		'\t/* --- C. shared role layer, ramp re-pointed (fills only what B omits) --- */',
	)
	for (const { name, value } of roleFill) {
		lines.push(declaration(name, value))
	}

	if (overrides.length > 0) {
		lines.push('')
		lines.push('\t/* --- E. component tokens neither A/B nor C defines --- */')
		for (const [name, value] of overrides) {
			lines.push(declaration(name, value))
		}
	}

	lines.push('')
	lines.push('\t/* --- D. --nldesign-* semantic layer --- */')
	for (const { name, value } of semantic) {
		lines.push(declaration(name, value))
	}

	lines.push('}')
	lines.push('')
	return lines.join('\n')
}

/**
 * Record the brand's name, provenance and core theming in token-sets.json.
 *
 * @param {object} brand The parsed brand file.
 * @param {string} brandId The brand id.
 * @param {string|undefined} upstreamVersion The package version, when given.
 */
function recordInCatalogue(brand, brandId, upstreamVersion) {
	if (existsSync(TOKEN_SETS_PATH) === false) {
		return
	}
	const sets = JSON.parse(readFileSync(TOKEN_SETS_PATH, 'utf8'))
	const entry = sets.find((s) => s.id === brandId)
	if (entry === undefined) {
		console.log(
			`⚠ token-sets.json has no entry '${brandId}' — catalogue NOT updated, and`,
		)
		console.log(
			'  PortalThemeResolver resolves against that catalogue, so the set will',
		)
		console.log('  not be selectable until an entry exists.')
		return
	}

	entry.name = brand.name
	entry.description = brand.description
	if (brand.upstream !== undefined) {
		entry.upstreamPackage = brand.upstream.package
		if (upstreamVersion) {
			entry.upstreamVersion = upstreamVersion
		}
		if (brand.upstream.url !== undefined) {
			entry.upstreamUrl = brand.upstream.url
		}
	}
	entry.theming = {
		primary_color: brand.semantic.primary,
		background_color: '#FFFFFF',
		...(brand.logo !== undefined ? { logo: brand.logo } : {}),
	}
	// TAB-indented, matching the file as committed. Writing spaces here
	// reformats all 46 entries and buries a two-line change in a
	// 440-line diff — the change becomes unreviewable, which is a worse
	// outcome than not recording provenance at all.
	writeFileSync(
		TOKEN_SETS_PATH,
		JSON.stringify(sets, null, '\t') + '\n',
		'utf8',
	)
	console.log(`✓ token-sets.json entry '${brandId}' updated`)
}

/**
 * Report the deliberate overrides of the brand's own mapping, and the ones
 * that matched nothing.
 *
 * Each entry states a reason and the run prints it, because an override of
 * the brand's OWN decision that nobody can see is how a set quietly stops
 * being that brand's.
 *
 * @param {Array<[string, {value: string, reason: string}]>} upstreamOverrides The overrides.
 * @param {Set<string>} overrideApplied The names that matched A, B or C.
 */
function reportUpstreamOverrides(upstreamOverrides, overrideApplied) {
	if (upstreamOverrides.length > 0) {
		console.log(`\n  Upstream values REPLACED (${upstreamOverrides.length}):`)
		for (const [name, entry] of upstreamOverrides) {
			console.log(`    ${name}`)
			console.log(`      ${entry.reason}`)
		}
	}

	const missedOverrides = upstreamOverrides
		.map(([name]) => name)
		.filter((name) => (overrideApplied.has(name) === false))

	if (missedOverrides.length > 0) {
		console.log(`\n  ⚠ ${missedOverrides.length} upstreamOverrides entry/entries matched NOTHING upstream`)
		console.log('    and were dropped. They were written to correct a value that no longer')
		console.log('    exists, so the reason attached to them no longer applies:')
		for (const name of missedOverrides) {
			console.log(`      ${name}`)
		}
	}
}

/**
 * Report the componentOverrides entries dropped for shadowing A, B or C.
 *
 * @param {string[]} shadowing The dropped names.
 */
function reportShadowing(shadowing) {
	if (shadowing.length === 0) {
		return
	}
	console.log(
		`\n  ⚠ ${shadowing.length} componentOverrides entries were DROPPED because A, B or C`,
	)
	console.log(
		'    already defines them — that section fills gaps and must not shadow:',
	)
	for (const name of shadowing) {
		console.log(`      ${name}`)
	}
}

/**
 * Report the role-layer literals kept on purpose, then the ones the ramp
 * could not account for.
 *
 * The kept ones are separated from the warning so that warning keeps meaning
 * something: a list that always prints ten entries on a correct set is one
 * nobody reads, and the eleventh — the real drift — arrives into an audience
 * that has learned to skip it.
 *
 * @param {object} brand The parsed brand file.
 * @param {Map<string, number>} unsubstituted Literals left unchanged, with their count.
 */
function reportLiterals(brand, unsubstituted) {
	const keptLiterals = Object.entries(brand.keepLiterals ?? {}).filter(
		([hex]) => hex.startsWith('_') === false,
	)

	for (const [hex] of keptLiterals) {
		unsubstituted.delete(normaliseHex(hex))
	}

	if (keptLiterals.length > 0) {
		console.log(`\n  Role-layer literals KEPT deliberately (${keptLiterals.length}):`)
		for (const [hex, reason] of keptLiterals) {
			console.log(`    ${hex}  ${reason}`)
		}
	}

	if (unsubstituted.size === 0) {
		console.log(
			'\n  Ramp coverage: complete — every remaining role-layer literal is accounted for.',
		)
		return
	}

	const total = [...unsubstituted.values()].reduce((a, b) => a + b, 0)
	console.log(
		`\n  ⚠ ${unsubstituted.size} literal colours (${total} occurrences) had no ramp entry`,
	)
	console.log(
		"    and were emitted UNCHANGED — these are still the role layer's own",
	)
	console.log(
		"    colours wearing this brand's name. Add them to the brand ramp:",
	)
	for (const [hex, count] of [...unsubstituted.entries()].sort(
		(a, b) => b[1] - a[1],
	)) {
		console.log(`      ${hex}  ×${count}`)
	}
}

/**
 * The semantic tokens a partial brand leaves unnamed, completed without
 * inventing a colour: the converter reads the set as rendered so far, and
 * completeSemanticLayer() keeps only the organisation's own or Nextcloud's
 * values.
 *
 * @param {object} brand The parsed brand file.
 * @param {string} brandId The brand id.
 * @param {string} provenance Where section A came from.
 * @param {object} sections The sections rendered so far.
 * @returns {Array<{name: string, value: string}>} The tokens to add.
 */
function completePartialSemantic(brand, brandId, provenance, sections) {
	const context = loadConverterContext()
	const result = converter.convert(renderSet(brand, brandId, provenance, sections), {
		slug: brandId,
		displayName: brand.name,
		sourceName: provenance,
		table: context.table,
		tableHash: context.tableHash,
		vocabulary: context.vocabulary,
		fonts: [],
	})
	const published = new Set()
	for (const value of [...sections.palette.values(), ...sections.brandComponents.values()]) {
		const hex = toHex(value)
		if (hex !== null) {
			published.add(hex)
		}
	}
	for (const value of Object.values(brand.semantic ?? {})) {
		const hex = typeof value === 'string' ? toHex(value) : null
		if (hex !== null) {
			published.add(hex)
		}
	}
	const declaredValues = new Map(sections.semantic.map(({ name, value }) => [name, value]))
	return completeSemanticLayer({
		report: result.report,
		rules: context.table.rules,
		declared: new Set(declaredValues.keys()),
		declaredValues,
		published,
	})
}

function main() {
	const [brandId, upstreamPath, upstreamVersion] = process.argv.slice(2)
	const brand = loadBrand(brandId)

	// ---- A + B. the brand's own palette and component mapping ------------
	//
	// TWO WAYS IN, because not every design system publishes an npm package.
	//
	//   `upstream`  — read the brand's palette and its own NL Design System
	//                 mapping out of a published package (RODS does this).
	//   `palette`   — the brand states its palette inline, and contributes NO
	//                 component mapping of its own; section C then fills the
	//                 whole component vocabulary from the shared role layer.
	//
	// The inline form exists for a set whose tokens were READ OFF A RUNNING
	// SITE rather than installed. Those values are transcribed here in full
	// rather than aliased to whichever other set they happen to match today —
	// two design systems agreeing on a colour is a fact about now, not a
	// dependency, and expressing it as one makes the wrong set move when the
	// other one changes.
	const { palette, brandComponents } =
		brand.upstream !== undefined
			? readUpstreamSources(brand, upstreamPath)
			: readInlineSources(brand, brandId)

	// ---- Deliberate overrides of the brand's own upstream mapping --------
	//
	// Applied IN PLACE rather than appended. Appending wins by cascade order
	// and leaves two declarations of the same custom property in one block —
	// which stylelint rejects, and rightly: a reader looking up the token
	// finds the upstream value first and has no reason to keep scrolling.
	const upstreamOverrides = Object.entries(brand.upstreamOverrides ?? {}).filter(
		([name]) => name.startsWith('_') === false,
	)

	// Applied to A and B here; section C is built below and takes its pass
	// there, because it does not exist yet at this point. An override that
	// matches nothing in ANY of the three is reported after C is assembled.
	const overrideTargets = new Set(upstreamOverrides.map(([name]) => name))
	const overrideApplied = new Set()

	for (const [name, entry] of upstreamOverrides) {
		if (brandComponents.has(name) === true) {
			brandComponents.set(name, entry.value)
			overrideApplied.add(name)
		} else if (palette.has(name) === true) {
			palette.set(name, entry.value)
			overrideApplied.add(name)
		}
	}

	// ---- C. the shared role layer, ramp re-pointed ----------------------
	const { roleFill, fromRoleLayer, unsubstituted, leftOut } = fillFromRoleLayer(
		brand,
		brandComponents,
		overrideTargets,
		overrideApplied,
	)

	// ---- D. the --nldesign-* semantic layer -----------------------------
	const semantic = buildSemanticLayer(brand)

	// ---- E. gaps neither upstream nor the role layer fills ---------------
	const { overrides, shadowing } = selectGapFillers(brand, {
		palette,
		brandComponents,
		roleFill,
	})

	// ---- emit -----------------------------------------------------------
	const provenance = describeProvenance(brand, upstreamVersion)
	const outputPath = join(TOKENS_DIR, `${brandId}.css`)
	const sections = { palette, brandComponents, roleFill, overrides, semantic }

	// A partial brand names only what it publishes; the rest of the semantic
	// layer is completed from its own values or Nextcloud's (partial-semantic.mjs).
	if (brand.rampMode === 'partial') {
		const completed = completePartialSemantic(brand, brandId, provenance, sections)
		semantic.push(...completed)
		console.log(`  D+ completed             ${completed.length} semantic tokens from the set's own values or Nextcloud's`)
	}

	writeFileSync(
		outputPath,
		renderSet(brand, brandId, provenance, sections),
		'utf8',
	)

	// ---- record provenance in the catalogue -----------------------------
	recordInCatalogue(brand, brandId, upstreamVersion)

	// ---- report coverage ------------------------------------------------
	console.log(`\n✓ ${outputPath}`)
	console.log(`  A. brand palette         ${palette.size} tokens`)
	console.log(
		`  B. brand components      ${brandComponents.size} tokens (authoritative)`,
	)
	console.log(
		`  C. role-layer fill       ${fromRoleLayer} component tokens + ${roleFill.length - fromRoleLayer} ramp entries`,
	)
	if (brand.rampMode === 'partial') {
		console.log(`     left to Nextcloud     ${leftOut} role-layer tokens (partial ramp: colours the brand does not publish)`)
	}
	console.log(`  E. gap fillers           ${overrides.length} tokens`)

	reportUpstreamOverrides(upstreamOverrides, overrideApplied)

	console.log(`  D. semantic layer        ${semantic.length} tokens`)

	reportShadowing(shadowing)
	reportLiterals(brand, unsubstituted)
}

// Run only when executed as a script, so a test can import the pure helpers.
if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1]) {
	main()
}
