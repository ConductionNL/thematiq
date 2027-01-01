/**
 * The first-time setup's model: the steps, the choices the administrator makes, and the one request
 * Apply sends. No Vue here, so the rules are tested on their own (tests/vitest/setupWizard.spec.js).
 *
 * Nothing is written before Apply (design.md, "Nothing changes until Apply"): the steps only change
 * `choices`; `applyRequest(choices)` is the body of `POST /apps/thematiq/api/setup/action/apply`.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/first-time-setup/spec.md
 */

/**
 * The steps in order (rail: Welcome, House style, Nextcloud theme, Login page, Apps menu, Done). All
 * six are always in the rail; the Nextcloud theme step is passed over for Nextcloud default.
 */
export const STEP_IDS = [
	'welcome',
	'house-style',
	'nextcloud-theme',
	'login-page',
	'apps-menu',
	'done',
]

/** The set that means "no house style, only the apps menu". */
export const NEXTCLOUD_DEFAULT = 'nextcloud'

/** The sets the house style step offers first, after the stored set (TqSetupHouseStyle). */
export const FEATURED_SETS = [
	'zuiddrecht',
	'rijkshuisstijl',
	'amsterdam',
	'rotterdam',
]

/** The walkthrough the done step hands over to (change apps-menu-walkthrough, REQ-TQWT-002). */
export const WALKTHROUGH = {
	key: 'apps_menu_walkthrough_seen_version-progress',
	tourId: 'apps-menu',
	firstStep: 'open',
}

/** The workplace menu defaults step 5 shows while the menu is on, with their ranges. */
export const MENU_RANGES = { columns: [3, 5], rowsAboveFold: [1, 3] }

/**
 * The choices the wizard opens with: the stored ones (`status.current`, so Set up again shows what is
 * set), else the shipped defaults. The theme switch and the apps menu are on by default.
 *
 * @param {object|null} status The setup status document.
 * @return {object} The choices.
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-setup-contract-is-for-administrators-only-req-tqfs-005
 */
export function initialChoices(status) {
	const known = status || {}
	const current = known.current || {}
	const stored = storedChoices(known, current)
	return {
		tokenSet: current.tokenSet || NEXTCLOUD_DEFAULT,
		confirmRestricted: false,
		nextcloudThemeFollows: stored.nextcloudThemeFollows !== false,
		loginStyle: loginStyleOf(current),
		hideSlogan: current.hideSlogan === true,
		menu: menuChoices(current.menu || {}),
	}
}

/**
 * The stored choices once setup ran, none before.
 *
 * @param {object} known The setup status document.
 * @param {object} current The status' current choices.
 * @return {object} The stored choices.
 */
function storedChoices(known, current) {
	return known.completed || known.configured ? current : {}
}

/**
 * The stored sign-in style: the Nextcloud one when chosen, else the house style.
 *
 * @param {object} current The status' current choices.
 * @return {string} `nextcloud` or `house-style`.
 */
function loginStyleOf(current) {
	return current.loginStyle === 'nextcloud' ? 'nextcloud' : 'house-style'
}

/**
 * The apps menu choices from the stored menu: on unless switched off, the defaults in range.
 *
 * @param {object} menu The stored menu choices.
 * @return {object} The menu choices.
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-apps-menu-step-is-one-switch-req-tqfs-010
 * @spec openspec/specs/apps-menu-settings/spec.md
 */
export function menuChoices(menu) {
	return {
		enabled: menu.enabled !== false,
		columns: clamp(menu.columns, MENU_RANGES.columns, 4),
		rowsAboveFold: clamp(menu.rowsAboveFold, MENU_RANGES.rowsAboveFold, 2),
		// Show titles before Show payoff; a payoff needs titles (apps-menu-show-titles REQ-TQMT-004).
		titles: menu.titles !== false,
		payoff: menu.payoff !== false,
		// The board's two create switches and the contacts switch (quick-actions-toggles,
		// top-bar-contacts-switch), each on unless stored off.
		showCreateRow: menu.showCreateRow !== false,
		showExternalApps: menu.showExternalApps !== false,
		showCreateButton: menu.showCreateButton !== false,
		showContactsMenu: menu.showContactsMenu !== false,
	}
}

/**
 * A whole number held inside a range, or the fallback.
 *
 * @param {*} value The value.
 * @param {number[]} range The lowest and highest allowed.
 * @param {number} fallback Used when the value is not a number.
 * @return {number}
 */
export function clamp(value, range, fallback) {
	const number = Number(value)
	if (!Number.isFinite(number)) {
		return fallback
	}
	return Math.min(range[1], Math.max(range[0], Math.round(number)))
}

/**
 * Whether the wizard passes over the Nextcloud theme step: Nextcloud default has no theme to apply
 * (REQ-TQFS-008). The step stays in the rail, so the step count never changes while choosing.
 *
 * @param {object} choices The choices.
 * @return {boolean} True for Nextcloud default.
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-nextcloud-theme-step-keeps-nextclouds-theme-in-line-with-the-set-req-tqfs-008
 */
export function themeStepSkipped(choices) {
	return choices.tokenSet === NEXTCLOUD_DEFAULT
}

/**
 * The step to go to instead of a step the wizard passes over, or null to stay.
 *
 * @param {object} choices The choices.
 * @param {string} stepId The step the wizard arrived on.
 * @param {string} direction `next`, `back` or `jump`.
 * @return {string|null} The step id to move on to.
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-nextcloud-theme-step-keeps-nextclouds-theme-in-line-with-the-set-req-tqfs-008
 */
export function passOver(choices, stepId, direction) {
	if (stepId !== 'nextcloud-theme' || !themeStepSkipped(choices)) {
		return null
	}
	return direction === 'back' ? 'house-style' : 'login-page'
}

/**
 * The text colour that reads best on a background colour: black or white, whichever has the higher
 * contrast (WCAG relative luminance). A value that is not a hex colour gives null.
 *
 * @param {string} colour The background, `#rgb` or `#rrggbb`.
 * @return {string|null} `#000000`, `#ffffff` or null.
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-login-page-step-sets-the-login-page-style-req-tqfs-009
 */
export function readableOn(colour) {
	const luminance = relativeLuminance(colour)
	if (luminance === null) {
		return null
	}
	// Contrast with black is (L + 0.05) / 0.05, with white 1.05 / (L + 0.05).
	return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05)
		? '#000000'
		: '#ffffff'
}

/**
 * The WCAG relative luminance of a hex colour, or null.
 *
 * @param {string} colour `#rgb` or `#rrggbb`.
 * @return {number|null}
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-login-page-step-sets-the-login-page-style-req-tqfs-009
 */
export function relativeLuminance(colour) {
	const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(colour || '').trim())
	if (match === null) {
		return null
	}
	const hex =
		match[1].length === 3
			? match[1]
					.split('')
					.map((c) => c + c)
					.join('')
			: match[1]
	const [r, g, b] = [0, 2, 4].map((at) => {
		const channel = parseInt(hex.slice(at, at + 2), 16) / 255
		return channel <= 0.04045
			? channel / 12.92
			: Math.pow((channel + 0.055) / 1.055, 2.4)
	})
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * Whether the chosen set needs the licence statement before Next: it is restricted and nobody
 * confirmed it yet (REQ-TQFS-007).
 *
 * @param {string} tokenSet The chosen set.
 * @param {Array<object>} licences The `sets` of `GET /settings/tokensets/licences`.
 * @return {object|null} The set's licence entry when a confirmation is needed, else null.
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-house-style-step-chooses-a-token-set-and-its-licence-confirmation-req-tqfs-007
 */
export function confirmationNeeded(tokenSet, licences) {
	const entry = (licences || []).find((item) => item && item.id === tokenSet)
	return isUnconfirmedRestricted(entry) ? entry : null
}

/**
 * Whether a licence entry is restricted and nobody confirmed it yet.
 *
 * @param {object|undefined} entry The set's licence entry.
 * @return {boolean} True when the licence statement is still owed.
 */
function isUnconfirmedRestricted(entry) {
	return Boolean(
		entry
		&& entry.licence
		&& entry.licence.restricted === true
		&& !entry.confirmation,
	)
}

/**
 * Whether Next may leave the house style step: a restricted set needs the statement ticked.
 *
 * @param {object} choices The choices.
 * @param {Array<object>} licences The licence entries.
 * @return {boolean}
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-house-style-step-chooses-a-token-set-and-its-licence-confirmation-req-tqfs-007
 */
export function houseStyleReady(choices, licences) {
	return (
		confirmationNeeded(choices.tokenSet, licences) === null
		|| choices.confirmRestricted === true
	)
}

/**
 * The apps menu part of the Apply body: only `{enabled: false}` when the menu is off, so none of
 * the workplace defaults is stored.
 *
 * @param {object} menu The apps menu choices.
 * @return {object} The menu part of the request body.
 */
function menuRequest(menu) {
	if (!menu.enabled) {
		return { enabled: false }
	}
	return { enabled: true, ...menuGrid(menu), ...menuFlags(menu) }
}

/**
 * The size of the apps menu, kept in range.
 *
 * @param {object} menu The apps menu choices.
 * @return {object} The columns and rows above the fold.
 */
function menuGrid(menu) {
	return {
		columns: clamp(menu.columns, MENU_RANGES.columns, 4),
		rowsAboveFold: clamp(menu.rowsAboveFold, MENU_RANGES.rowsAboveFold, 2),
	}
}

/**
 * The switches of the apps menu: titles are on unless turned off, the rest are off unless on.
 *
 * @param {object} menu The apps menu choices.
 * @return {object} The switches.
 */
function menuFlags(menu) {
	return {
		titles: menu.titles !== false,
		payoff: menu.payoff === true,
		showCreateRow: menu.showCreateRow === true,
		showExternalApps: menu.showExternalApps === true,
		showCreateButton: menu.showCreateButton === true,
		showContactsMenu: menu.showContactsMenu === true,
	}
}

/**
 * The body of Apply: every choice, once. With the apps menu off only `{enabled: false}` goes, so
 * none of the workplace defaults is stored (REQ-TQFS-010); `confirmRestricted` only when a
 * confirmation is needed and given.
 *
 * @param {object} choices The choices.
 * @param {Array<object>} licences The licence entries.
 * @return {object} The request body.
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-apps-menu-step-is-one-switch-req-tqfs-010
 * @spec openspec/specs/apps-menu-settings/spec.md
 */
export function applyRequest(choices, licences) {
	const confirmed =
		confirmationNeeded(choices.tokenSet, licences) !== null
		&& choices.confirmRestricted === true
	return {
		tokenSet: choices.tokenSet,
		nextcloudThemeFollows:
			choices.tokenSet !== NEXTCLOUD_DEFAULT
			&& choices.nextcloudThemeFollows === true,
		loginStyle: choices.loginStyle,
		hideSlogan: choices.hideSlogan === true,
		menu: menuRequest(choices.menu),
		...(confirmed ? { confirmRestricted: true } : {}),
	}
}

/**
 * The parts Apply reports, as the done step lists them, in order.
 *
 * @param {object} result The answer of Apply (`{applied, failed}`).
 * @return {Array<{id: string, applied: boolean}>}
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-done-step-sums-up-and-offers-the-apps-menu-walkthrough-req-tqfs-011
 */
export function partsOf(result) {
	const applied = (result && result.applied) || []
	const failed = (result && result.failed) || []
	return ['house-style', 'nextcloud-theme', 'login-page', 'apps-menu']
		.filter((id) => applied.includes(id) || failed.includes(id))
		.map((id) => ({ id, applied: applied.includes(id) }))
}

/** The parts of Nextcloud's theme Apply may write, in the order the done step names them. */
export const THEME_SLOTS = [
	'logo',
	'logoheader',
	'primary_color',
	'background_color',
	'background',
	'favicon',
]

/**
 * What Apply did to Nextcloud's theme, from its answer: whether the theme follows the set, and which
 * of the set's parts were written and which were not (an SVG favicon core could not take, say).
 *
 * @param {object} result The answer of Apply (`nextcloudTheme: {follows, applied, missing}`).
 * @return {{follows: boolean, applied: string[], missing: string[]}}
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-done-step-sums-up-and-offers-the-apps-menu-walkthrough-req-tqfs-011
 */
export function themeOutcome(result) {
	const theme = (result && result.nextcloudTheme) || {}
	const slots = (list) =>
		THEME_SLOTS.filter((slot) => Array.isArray(list) && list.includes(slot))
	return {
		follows: theme.follows === true,
		applied: slots(theme.applied),
		missing: slots(theme.missing),
	}
}

/**
 * The walkthrough progress that starts the tour at once after the reload (REQ-TQFS-011).
 *
 * @return {string} The stored value.
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-done-step-sums-up-and-offers-the-apps-menu-walkthrough-req-tqfs-011
 */
export function immediateWalkthrough() {
	return JSON.stringify({
		tourId: WALKTHROUGH.tourId,
		stepId: WALKTHROUGH.firstStep,
		index: 0,
		immediate: true,
	})
}
