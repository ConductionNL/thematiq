#!/usr/bin/env node

/**
 * Turn the component-token mapping into the two stylesheets that apply it.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * WHY THIS EXISTS
 *
 * Nextcloud has around sixty global variables and every component draws from
 * them, so `--color-primary-element` paints the primary button, the selected
 * navigation entry, the sidebar's active tab, a focused text input, the checked
 * checkbox, the progress bar, the dialog's confirm button and the counter
 * bubble. The token editor could only write those globals, which is why moving
 * `Primary button` in the playground moved all eight at once.
 *
 * `scripts/mapping/component-tokens.json` says, for each component, which
 * global it consumes and which component token replaces it. This generator
 * turns that table into CSS so the mapping is stated once and the stylesheets
 * cannot drift from the registry PHP builds out of the same file.
 *
 * WHAT IT EMITS
 *
 *   css/component-scopes.css  the per-component re-scope, always loaded
 *   css/primary-lock.css      the `primary_drives_components` toggle's layer
 *
 * Neither file declares a component token. They only redirect which value an
 * already-existing Nextcloud variable resolves to, so an instance that has
 * never set a component token renders byte-identically to one without this
 * layer at all.
 *
 * THE `--thematiq-global-*` CAPTURE IS LOAD-BEARING
 *
 * A scope rule cannot say
 *
 *     --color-primary-element: var(--X, var(--color-primary-element))
 *
 * because a custom property whose value depends on itself is discarded as
 * invalid — the same cycle `StockTokensService` documents for
 * `--nldesign-color-primary`. So `body` copies each global under a
 * `--thematiq-global-*` name first and the scopes fall back to the copy. The
 * copy resolves on `body`, which is where the design systems declare the
 * globals, so there is no cycle and an unset component token is
 * indistinguishable from stock.
 *
 * `:root` is the wrong element for that copy and was the bug: Nextcloud core
 * declares the globals there, the design systems declare them on `body`, so a
 * `:root` capture pinned every fallback to core's palette.
 *
 * Note that the capture is deliberately NOT `!important`. custom-overrides.css
 * writes admin-set globals at `:root` with `!important` and loads later, so the
 * capture has to lose to it: an admin who moves the brand primary must move
 * every component that has not been given a value of its own.
 *
 * WHY THE SCOPES DO NOT NEED `!important`
 *
 * Custom properties cascade per element. A declaration on `.app-navigation`
 * beats one inherited from `:root` whatever its importance, because inheritance
 * only supplies a value to an element that has no declaration of its own. So
 * these rules win inside their subtree without competing on weight, and
 * Nextcloud's own stylesheets keep doing the painting.
 */

import { readFileSync, writeFileSync, mkdtempSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { tmpdir } from 'os'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const MAPPING_PATH = join(ROOT, 'scripts/mapping/component-tokens.json')
const SCOPES_PATH = join(ROOT, 'css/component-scopes.css')
const LOCK_PATH = join(ROOT, 'css/primary-lock.css')
const THEME_SCOPES_PATH = join(ROOT, 'css/theme-scopes.css')
const STATUS_PATH = join(ROOT, 'scripts/mapping/variable-status.json')
const INVENTORY_PATH = join(ROOT, 'scripts/mapping/nextcloud-variables.json')

const mapping = JSON.parse(readFileSync(MAPPING_PATH, 'utf-8'))

/*
 * The settable theme variables: Nextcloud's own theme vocabulary that a token
 * set may now set without forcing a value on every theme that does not. Each
 * has an `--nldesign-nc-*` token with NO default, so unset it resolves to the
 * value Nextcloud declared for the active theme.
 */
const inventory = JSON.parse(readFileSync(INVENTORY_PATH, 'utf-8')).variables
const status = JSON.parse(readFileSync(STATUS_PATH, 'utf-8')).variables
const settable = Object.entries(status)
	.filter(([name, entry]) => entry.status === 'settable' && inventory[name]?.class === 'theme')
	.map(([name, entry]) => ({ name, token: entry.token, perScheme: entry.perScheme === true }))
	.sort((a, b) => a.name.localeCompare(b.name))
const settableToken = Object.fromEntries(settable.map((entry) => [entry.name, entry.token]))

/**
 * The `--thematiq-global-*` name a global is captured under.
 *
 * @param {string} global A Nextcloud custom property name, with its leading dashes.
 *
 * @return {string} The capture name.
 */
function captureName(global) {
	return mapping.capturePrefix + global.replace(/^--/, '')
}

/**
 * Every Nextcloud variable a token redirects: its `global`, then `alsoGlobals`.
 *
 * One role can be read from different variables in different versions of a
 * component. The selected navigation entry writes its label in
 * `--color-main-text` and, where thematiq's own link rule reaches it first, in
 * `--color-primary-element-text`. `alsoGlobals` lets one token answer for the
 * role wherever it is read. `global` stays the one the editor reads the live
 * value from.
 *
 * @param {object} token A token's mapping entry.
 *
 * @return {Array<string>} The variable names, `global` first.
 */
function globalsOf(token) {
	return [token.global].concat(token.alsoGlobals === undefined ? [] : token.alsoGlobals)
}

/**
 * What a redirect falls back to when its own token is unset.
 *
 * Normally the captured global. A token that refines another component token,
 * the selected entry's label refining the label of every entry, names that
 * token as `fallback`, and it is tried first. Without it the more specific
 * rule would hand the element the global and silently drop a value an
 * instance had set on the broader token. Only the token's own `global` has
 * that parent: an `alsoGlobals` variable falls back to its capture.
 *
 * @param {object} token A token's mapping entry.
 * @param {string} global The variable being redirected.
 *
 * @return {string} The fallback expression.
 */
function redirectFallback(token, global) {
	const captured = 'var(' + captureName(global) + ')'
	if (token.fallback === undefined || global !== token.global) {
		return captured
	}

	return 'var(' + token.fallback + ', ' + captured + ')'
}

/*
 * A component that mapped two of its tokens onto the SAME global would emit two
 * declarations of one property in one rule, and the second would silently win —
 * one of the two chips' controls would do nothing. Caught here rather than in a
 * browser.
 */
const collisions = []
for (const [id, component] of Object.entries(mapping.components)) {
	const seen = new Map()
	for (const [name, token] of Object.entries(component.tokens)) {
		// A paint redeclares no global, so it cannot collide with anything.
		if (token.paint !== undefined) {
			continue
		}
		for (const global of globalsOf(token)) {
			if (seen.has(global) === true) {
				collisions.push(
					id
						+ ': '
						+ seen.get(global)
						+ ' and '
						+ name
						+ ' both re-scope '
						+ global,
				)
			}
			seen.set(global, name)
		}
	}
}
if (collisions.length > 0) {
	process.stderr.write(
		'generate-component-scopes: a component maps two tokens onto one global.\n  '
			+ collisions.join('\n  ')
			+ '\n',
	)
	process.exit(1)
}

// REUSE-IgnoreStart -- the SPDX tags below are DATA, not this file's own: they
// are the header written INTO the two generated stylesheets. Same licence as
// this file, but REUSE should read it off the emitted files, not twice here.
const BANNER = [
	'/**',
	' * GENERATED FILE — do not edit.',
	' *',
	' * SPDX-License-Identifier: EUPL-1.2',
	' * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>',
	' *',
	' * Source: scripts/mapping/component-tokens.json',
	' * Regenerate: npm run generate:component-scopes',
	' */',
	'',
]
// REUSE-IgnoreEnd

/* ------------------------------------------------------------------ scopes */

const scopes = [
	...BANNER,
	'/*',
	' * Component-scoped tokens.',
	' *',
	" * Each rule below redeclares, inside one component's subtree, the Nextcloud",
	' * variable that component consumes — so the component follows its own token',
	" * when one is set and the brand-wide global when one is not. Nextcloud's own",
	' * stylesheets keep doing the painting; only the value they see changes.',
	' *',
	' * The capture block copies each global under a name the scopes can fall back',
	' * to. Falling back to the global directly would be a self-referential custom',
	' * property, which CSS discards as invalid.',
	' *',
	' * IT IS `body`, NOT `:root`, AND THAT IS THE WHOLE POINT.',
	' *',
	' * Every design system declares the Nextcloud globals on `body` —',
	' * css/systems/nldesign/theme.css does, and so do the high-contrast,',
	' * summer-breeze and lasuite sheets. Nextcloud core declares its OWN on',
	' * `:root`, because ThemeInjectionService serves the default theme with',
	" * `plain=true`. So a capture taken on `:root` copied core's value and never",
	" * the token set's, and every component whose token nobody had set was painted",
	' * Nextcloud blue instead of the brand colour.',
	' *',
	' * `body` sees both: what it declares itself, and whatever `:root` declares,',
	' * by inheritance. There is no element between `body` and the components that',
	' * declares a global, so nothing is missed.',
	' *',
	' * The token editor\'s preview is the one exception, and it is captured again.',
	' * An unsaved edit is declared on `#nldesign-preview` and nowhere else — it is',
	' * a preview until it is saved — so a capture taken only on `body` would hand',
	' * the specimens inside the preview the saved value instead of the edit.',
	' */',
	'',
	'body,',
	'#nldesign-preview {',
]

const captured = []
for (const component of Object.values(mapping.components)) {
	for (const token of Object.values(component.tokens)) {
		for (const global of globalsOf(token)) {
			if (captured.includes(global) === false) {
				captured.push(global)
			}
		}
	}
}
// A settable variable is captured too, preferring its token: the theme
// scopes below and every component scope then fall back to the theme's value
// when one is set, and to Nextcloud's own when it is not.
for (const entry of settable) {
	if (captured.includes(entry.name) === false) {
		captured.push(entry.name)
	}
}
for (const global of captured) {
	const own = 'var(' + global + ')'
	const value = settableToken[global] === undefined ? own : 'var(' + settableToken[global] + ', ' + own + ')'
	scopes.push('\t' + captureName(global) + ': ' + value + ';')
}

/*
 * The playground stage, named after the component it is drawing.
 *
 * A specimen carries the component's real CLASS names, which is enough for
 * every component whose rules are class-scoped. It is not enough for the four
 * that are id-scoped -- `#header` and the three under `#body-login` -- because
 * a specimen cannot carry an id belonging to the page it is drawn on. Listing
 * the stage attribute beside the real selectors lets the specimen resolve the
 * same tokens the real component does. js/playground.js sets the attribute.
 */
function specimenSelector(id) {
	return "[data-thematiq-component='" + id + "']"
}

/**
 * The `--thematiq-alias-*` name an aliased component token is captured under.
 *
 * @param {string} target The `--nldesign-component-*` name being redirected.
 *
 * @return {string} The capture name.
 */
function aliasCaptureName(target) {
	return '--thematiq-alias-' + target.replace(/^--/, '')
}

/*
 * Aliases: a component whose own rules read ANOTHER component's tokens.
 *
 * Re-scoping a Nextcloud global only works where a Nextcloud rule reads it. The
 * login button is painted by thematiq itself, from the PRIMARY button's tokens,
 * so there is no global left in the chain to redirect — and a more specific
 * rule is not an option either: the label is claimed at (1,3,0) by
 * `#body-login …:not(…) .button-vue__text` and by its `#content` twin, which
 * nothing this layer can write outranks.
 *
 * So the redirect happens one level up: inside the component, the token its
 * rules read IS its own token. The rules that already win then resolve to the
 * right value untouched — on the real page and on the playground specimen
 * alike, which is what makes the specimen honest without a single
 * playground-specific selector in the design-system stylesheet.
 *
 * Captured for the same reason the globals are: `X: var(Y, var(X))` on one
 * element is self-referential, and CSS discards it.
 */
function aliasesOf(component) {
	return component.aliases === undefined ? {} : component.aliases
}

const aliasTargets = []
for (const component of Object.values(mapping.components)) {
	for (const target of Object.keys(aliasesOf(component))) {
		if (aliasTargets.includes(target) === false) {
			aliasTargets.push(target)
		}
	}
}

if (aliasTargets.length > 0) {
	scopes.push(
		'',
		'\t/* Component tokens that a component redirects onto its own. */',
	)
	for (const target of aliasTargets) {
		scopes.push('\t' + aliasCaptureName(target) + ': var(' + target + ');')
	}
}
scopes.push('}', '')

/*
 * Paints: a token Nextcloud paints with NO variable to redirect.
 *
 * Nextcloud's `#header` has no background of its own — the bar is the page
 * background showing through — so no Nextcloud rule reads a variable a scope
 * could point at the header token, and a redirect has nothing to reach. A
 * `paint` entry names the property instead, and the rule paints it from the
 * token, falling back to what Nextcloud paints there when the theme sets
 * nothing. Only the real selectors: the playground draws its own specimen of
 * the component and paints it the same way in css/playground.css.
 *
 * A paint may narrow its `selectors` (a toast type, not every toast), carry
 * `important` where Nextcloud forces the property itself, and name a
 * `contrastWith` token: the background the text sits on. Then an unset text
 * token does not fall straight back to Nextcloud — while the theme sets that
 * background, the text is white on a dark one and black on a light one.
 *
 * The contrast colour is kept in a variable declared on the element, and it
 * reads the background token WITHOUT a fallback. With no background set, the
 * variable is invalid and the chain goes on to Nextcloud's own value, so an
 * instance whose theme sets neither paints exactly what Nextcloud paints.
 *
 * `lch(from …)` with `(49.44 - l) * infinity` clamps the lightness to 0 or
 * 100 at the point where white and black have equal WCAG contrast against the
 * background, so the pick is the more readable of the two.
 */
function paintsOf(component) {
	return Object.entries(component.tokens).filter(
		([, token]) => token.paint !== undefined,
	)
}

/**
 * The variable a contrast-paired paint keeps its automatic colour in.
 *
 * @param {string} name The paint's own token name.
 *
 * @return {string} The variable name.
 */
function contrastName(name) {
	return '--thematiq-contrast-' + name.replace(/^--nldesign-component-/, '')
}

/**
 * The declaration lines one paint emits.
 *
 * @param {string} name The token being painted from.
 * @param {Object} token Its mapping entry.
 *
 * @return {Array<string>} The declarations, one line per entry.
 */
function paintDeclarations(name, token) {
	const paint = token.paint
	const important = paint.important === true ? ' !important' : ''

	// A `template` wraps the token in the rest of a shorthand, for a property
	// one colour cannot fill on its own — `1px solid {token}` for an edge
	// Nextcloud does not draw. There is no fallback: with the token unset the
	// declaration is invalid at computed-value time, so the property takes
	// its initial value, which is exactly "no edge".
	if (paint.template !== undefined) {
		return ['\t' + paint.property + ': ' + paint.template.replace('{token}', 'var(' + name + ')') + important + ';']
	}

	const lines = []
	let fallback = paint.fallback

	if (paint.contrastWith !== undefined) {
		lines.push(
			'\t' + contrastName(name) + ': lch(from var(' + paint.contrastWith
				+ ') calc((49.44 - l) * infinity) 0 0);',
		)
		fallback = 'var(' + contrastName(name) + ', ' + paint.fallback + ')'
	}

	lines.push('\t' + paint.property + ': var(' + name + ', ' + fallback + ')' + important + ';')

	return lines
}

/**
 * A component's paints as rules, one per selector list.
 *
 * Paints that land on the same selectors — a toast type's background and its
 * text — share a rule, so no selector is written twice.
 *
 * @param {Object} component The component's mapping entry.
 *
 * @return {Array<string>} The rules, one line per entry.
 */
function paintRules(component) {
	const rules = new Map()
	const comments = new Map()
	for (const [name, token] of paintsOf(component)) {
		const selectors = (token.paint.selectors || component.selectors).join(',\n')
		if (rules.has(selectors) === false) {
			rules.set(selectors, [])
		}
		if (token.paint.comment !== undefined) {
			comments.set(selectors, token.paint.comment)
		}
		rules.get(selectors).push(...paintDeclarations(name, token))
	}

	const lines = []
	for (const [selectors, declarations] of rules) {
		if (comments.has(selectors)) {
			lines.push(...comments.get(selectors).map((line, index, all) => (index === 0 ? '/* ' : '   ') + line + (index === all.length - 1 ? ' */' : '')))
		}
		lines.push(selectors + ' {', ...declarations, '}', '')
	}

	return lines
}

/*
 * Self-only tokens: a redirect for the component's own box, not its subtree.
 *
 * A custom property inherits, so a redirect on a component normally reaches
 * everything inside it, and for most tokens that is the point. It is wrong for
 * a SURFACE. The app content paints itself with `--color-main-background`, and
 * so does every card, table head and dialog drawn on it: redirect that variable
 * on the content and the cards turn the same colour as the surface they are
 * meant to stand out from.
 *
 * A token flagged `selfOnly` therefore gets a second rule that hands the
 * global back to the component's children. `:where()` gives that rule no
 * specificity, so a nested component with a redirect of its own, another
 * surface included, still wins. With the token unset both rules resolve to
 * the captured global, which is the value the children had anyway, so an
 * instance that sets nothing renders exactly as before.
 */
function selfOnlyRules(component) {
	const restored = Object.values(component.tokens).filter(
		(token) => token.selfOnly === true && token.paint === undefined,
	)
	if (restored.length === 0) {
		return []
	}

	return [
		':where(' + component.selectors.join(', ') + ') > * {',
		...restored.map((token) => '\t' + token.global + ': var(' + captureName(token.global) + ');'),
		'}',
		'',
	]
}

/*
 * State tokens: a redirect for one state of the component's own box.
 *
 * The focus ring of a button is painted from `--color-main-text`, and so is
 * any label, icon or outline drawn inside or on that button. Redirecting the
 * variable on the button itself would hand the ring colour to all of them,
 * and a translucent ring colour turns the label into one that reads as
 * disabled. A token with a `state` therefore redirects its global only while
 * the component is in that state, `:focus-visible` for a focus ring, and a
 * second rule hands the global back to the component's children, so nothing
 * inside the button changes colour when it takes focus. `:where()` gives that
 * rule no specificity, as for a self-only token. With the token unset both
 * rules resolve to the captured global, the value the button had anyway.
 */
function stateRules(id, component) {
	const states = new Map()
	for (const [name, token] of Object.entries(component.tokens)) {
		if (token.state === undefined || token.paint !== undefined) {
			continue
		}
		if (states.has(token.state) === false) {
			states.set(token.state, [])
		}
		states.get(token.state).push([name, token])
	}

	const lines = []
	for (const [state, tokens] of states) {
		const selectors = component.selectors.concat(specimenSelector(id)).map((selector) => selector + state)
		lines.push(selectors.join(',\n') + ' {')
		for (const [name, token] of tokens) {
			for (const global of globalsOf(token)) {
				lines.push('\t' + global + ': var(', '\t\t' + name + ',', '\t\t' + redirectFallback(token, global), '\t);')
			}
		}
		lines.push('}', '')
		lines.push(':where(' + selectors.join(', ') + ') > * {')
		for (const [, token] of tokens) {
			for (const global of globalsOf(token)) {
				lines.push('\t' + global + ': var(' + captureName(global) + ');')
			}
		}
		lines.push('}', '')
	}

	return lines
}

/**
 * The selectors a component's redirect rule is written on.
 *
 * A component may name `except`: elements its selectors match that are drawn
 * as another component and so must keep the global. A link drawn as a button
 * (a CnLinkButtonWidget button, an NcButton with href) is a button: it paints
 * its background from `--color-primary`, and the link scope would hand it the
 * link colour instead, so it would stop following the theme primary
 * (launchpad REQ-LBN-007). `:where()` keeps the rule at the specificity of the
 * bare selector, and the component's markers (the reach test) stay as listed.
 *
 * @param {object} component A mapping component.
 * @return {string[]} The selectors.
 * @spec openspec/specs/component-tokens/spec.md
 */
function scopeSelectors(component) {
	if (Array.isArray(component.except) === false || component.except.length === 0) {
		return component.selectors
	}
	const not = ':not(:where(' + component.except.join(', ') + '))'
	return component.selectors.map((selector) => selector + not)
}

for (const [id, component] of Object.entries(mapping.components)) {
	const declarations = []
	for (const [name, token] of Object.entries(component.tokens)) {
		if (token.paint !== undefined || token.state !== undefined) {
			continue
		}
		for (const global of globalsOf(token)) {
			declarations.push('\t' + global + ': var(')
			declarations.push('\t\t' + name + ',')
			declarations.push('\t\t' + redirectFallback(token, global))
			declarations.push('\t);')
		}
	}
	for (const [target, source] of Object.entries(aliasesOf(component))) {
		declarations.push('\t' + target + ': var(')
		declarations.push('\t\t' + source + ',')
		declarations.push('\t\tvar(' + aliasCaptureName(target) + ')')
		declarations.push('\t);')
	}

	scopes.push('/* ' + id + ' */')
	// A component whose every token is a paint redirects nothing, and an empty
	// rule would only be noise.
	if (declarations.length > 0) {
		scopes.push(scopeSelectors(component).concat(specimenSelector(id)).join(',\n') + ' {')
		scopes.push(...declarations)
		scopes.push('}', '')
	}

	scopes.push(...selfOnlyRules(component))

	scopes.push(...stateRules(id, component))

	scopes.push(...paintRules(component))
}

// Hand-written rules that have no mapping entry (header popover caret, bell
// panel, navigation caption, launchpad grid margins): kept verbatim in a
// partial so regenerating never drops them.
const SCOPES_TAIL_PATH = join(ROOT, 'scripts/mapping/component-scopes-tail.css')
scopes.push(...readFileSync(SCOPES_TAIL_PATH, 'utf-8').split('\n'))

const scopesOutput = scopes.join('\n')

/* -------------------------------------------------------------------- lock */

const lock = [
	...BANNER,
	'/*',
	' * The `primary_drives_components` toggle, as a stylesheet.',
	' *',
	' * Emitted by CssInjectionService only while the admin setting is on, and',
	' * emitted AFTER custom-overrides.css so it outranks any per-component value',
	' * already stored there. Nothing is deleted: turning the setting back off',
	' * drops this layer and the stored values take effect again.',
	' *',
	' * Only the tokens flagged `primary` in the mapping appear here — the ones the',
	' * brand primary used to drive before components could be themed separately.',
	' * A component token for a border radius or a font weight is untouched, and',
	' * stays editable while the toggle is on.',
	' *',
	' * On `body` for the same reason the capture block is: these declarations read',
	' * `--thematiq-global-*`, which is declared there. Landing on `body` also means',
	" * they beat custom-overrides.css's `:root` `!important` for every descendant,",
	' * which is exactly what the toggle is for.',
	' */',
	'',
	'body {',
]

for (const [id, component] of Object.entries(mapping.components)) {
	const locked = Object.entries(component.tokens).filter(
		([, token]) => token.primary === true,
	)
	if (locked.length === 0) {
		continue
	}
	lock.push('\t/* ' + id + ' */')
	for (const [name, token] of locked) {
		lock.push(
			'\t' + name + ': var(' + captureName(token.global) + ') !important;',
		)
	}
}
lock.push('}', '')

const lockOutput = lock.join('\n')

/* ------------------------------------------------------------ theme scopes */

// The two dark scopes the generated dark stylesheets and the overrides writer
// use: a user who chose the dark theme, and a user on the system default
// whose system is dark.
const SYSTEM_DARK = 'body:not([data-theme-light]):not([data-theme-dark]):not([data-theme-light-highcontrast]):not([data-theme-dark-highcontrast])'
const CHOSEN_DARK = 'body[data-theme-dark], body[data-themes*=dark]'

const reset = settable.filter((entry) => entry.perScheme)
const themeScopes = [
	...BANNER,
	'/*',
	' * Settable theme variables.',
	' *',
	" * Each variable below is redeclared on body's children from its capture,",
	' * which is the theme\'s `--nldesign-nc-*` token when one is set and',
	' * Nextcloud\'s own value for the active theme when it is not. Nothing in',
	' * Nextcloud declares a theme variable between body and its children, so an',
	' * instance that sets none of these tokens renders exactly as before.',
	' *',
	' * The reset block makes a light-only value stay out of dark mode for the',
	' * variables Nextcloud gives a different dark value. `:where()` gives it no',
	' * specificity, so a dark variant file or a dark override outranks it.',
	' */',
	'',
	'body > *,',
	'#nldesign-preview > * {',
	...settable.map((entry) => '\t' + entry.name + ': var(' + captureName(entry.name) + ');'),
	'}',
	'',
	'@media (prefers-color-scheme: dark) {',
	'\t:where(' + SYSTEM_DARK + ') {',
	...reset.map((entry) => '\t\t' + entry.token + ': initial;'),
	'\t}',
	'}',
	'',
	':where(' + CHOSEN_DARK + ') {',
	...reset.map((entry) => '\t' + entry.token + ': initial;'),
	'}',
	'',
]
const themeScopesOutput = themeScopes.join('\n')

/* ------------------------------------------------------------------- write */

const outputs = [
	{ path: SCOPES_PATH, label: 'css/component-scopes.css', content: scopesOutput },
	{ path: LOCK_PATH, label: 'css/primary-lock.css', content: lockOutput },
	{ path: THEME_SCOPES_PATH, label: 'css/theme-scopes.css', content: themeScopesOutput },
]

if (process.argv.includes('--check') === false) {
	for (const output of outputs) {
		writeFileSync(output.path, output.content, 'utf-8')
		process.stdout.write(
			'generate-component-scopes: wrote ' + output.label + '\n',
		)
	}
	process.exit(0)
}

let stale = false
for (const output of outputs) {
	let committed = ''
	try {
		committed = readFileSync(output.path, 'utf-8')
	} catch {
		process.stderr.write(
			'generate-component-scopes: ' + output.label + ' is missing.\n',
		)
		stale = true
		continue
	}

	if (committed === output.content) {
		continue
	}

	stale = true
	const temporary = join(
		mkdtempSync(join(tmpdir(), 'thematiq-scopes-')),
		output.label.replace('css/', ''),
	)
	writeFileSync(temporary, output.content, 'utf-8')

	const committedLines = committed.split('\n')
	const generatedLines = output.content.split('\n')
	for (
		let i = 0;
		i < Math.max(committedLines.length, generatedLines.length);
		i++
	) {
		if (committedLines[i] === generatedLines[i]) {
			continue
		}
		process.stderr.write(
			'generate-component-scopes: '
				+ output.label
				+ ' is stale.\n'
				+ '  first difference at line '
				+ (i + 1)
				+ '\n'
				+ '  committed: '
				+ (committedLines[i] ?? '<end of file>')
				+ '\n'
				+ '  generated: '
				+ (generatedLines[i] ?? '<end of file>')
				+ '\n'
				+ '  regenerated to '
				+ temporary
				+ '\n',
		)
		break
	}
}

if (stale === true) {
	process.exit(1)
}

process.stdout.write('generate-component-scopes: OK, every committed file matches.\n')
process.exit(0)
