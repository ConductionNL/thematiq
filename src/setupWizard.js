/**
 * Thematiq's first-time setup wizard (change first-time-setup, boards TqSetupWelcome, TqSetupHouseStyle,
 * TqSetupHouseStyleLicence, TqSetupTheming, TqSetupLoginPage, TqSetupAppMenu, TqSetupDone).
 *
 * js/setup-wizard-loader.js adds this bundle to an administrator's page while setup is due (the server
 * adds the loader only then, with the `setup_status` initial state). It mounts nextcloud-vue's wizard
 * dialog in its own container on `body`, so it never depends on the page's layout, and it is also
 * opened again from the version card (`window.thematiqSetupWizard.open()`).
 *
 * Nothing is written before Apply (design.md): the steps change the choices only; Apply on step 5
 * sends them once (`POST /apps/thematiq/api/setup/action/apply`). Later closes and stores nothing;
 * "Skip, keep Nextcloud as it is" runs `skip`. One thing is stored before Apply: a set uploaded with
 * "Upload your own set" goes among the own sets, as on the settings page.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-wizard-opens-for-an-administrator-on-the-first-nextcloud-page-while-setup-is-due-req-tqfs-001
 */

import { translate as t } from '@nextcloud/l10n'
import { cloneVNode, createApp, h, nextTick, reactive } from 'vue'
import {
	mdiAlertCircle,
	mdiCheckCircle,
	mdiChevronRight,
	mdiDotsGrid,
	mdiImageSyncOutline,
	mdiInformationOutline,
	mdiPaletteOutline,
	mdiTrayArrowUp,
} from '@mdi/js'
import CnWizardDialog from '@conduction/nextcloud-vue/dist/esm/components/CnWizardDialog/CnWizardDialog.vue.js'
import '@conduction/nextcloud-vue/dist/nextcloud-vue.css'
import './setupWizard.css'
import {
	applyRequest,
	confirmationNeeded,
	houseStyleReady,
	immediateWalkthrough,
	initialChoices,
	MENU_RANGES,
	FEATURED_SETS,
	NEXTCLOUD_DEFAULT,
	partsOf,
	passOver,
	readableOn,
	STEP_IDS,
	themeOutcome,
	themeStepSkipped,
	WALKTHROUGH,
} from './setupWizard/model.js'

export const APP_ID = 'thematiq'
export const CONTAINER_ID = 'thematiq-setup-wizard'

/** The rail's labels, by step. */
const RAIL = {
	welcome: () => t(APP_ID, 'Welcome'),
	'house-style': () => t(APP_ID, 'House style'),
	'nextcloud-theme': () => t(APP_ID, 'Nextcloud theme'),
	'login-page': () => t(APP_ID, 'Login page'),
	'apps-menu': () => t(APP_ID, 'Apps menu'),
	done: () => t(APP_ID, 'Done'),
}

/**
 * The address of one of this app's routes.
 *
 * @param {string} path The path under /apps/thematiq.
 * @return {string} The URL.
 */
function url(path) {
	const OC = window.OC || {}
	return typeof OC.generateUrl === 'function'
		? OC.generateUrl('/apps/thematiq' + path)
		: '/index.php/apps/thematiq' + path
}

/**
 * The address of a file this app ships, such as a set's logo.
 *
 * @param {string} path The path inside the app.
 * @return {string} The URL.
 */
function appFile(path) {
	const OC = window.OC || {}
	return typeof OC.filePath === 'function'
		? OC.filePath('thematiq', '', path)
		: '/apps/thematiq/' + path
}

/**
 * A request to the server with the CSRF token; JSON in and out.
 *
 * @param {string} method The verb.
 * @param {string} path The path under /apps/thematiq.
 * @param {object} [body] The JSON body.
 * @return {Promise<{ok: boolean, status: number, data: object}>}
 */
export async function request(method, path, body) {
	const json = body !== undefined && !(body instanceof FormData)
	const headers = {
		requesttoken: (window.OC || {}).requestToken || '',
		'OCS-APIRequest': 'true',
	}
	if (json) {
		headers['Content-Type'] = 'application/json'
	}
	const response = await fetch(url(path), {
		method,
		headers,
		body: json ? JSON.stringify(body) : body,
	})
	return { ok: response.ok, status: response.status, data: await jsonOf(response) }
}

/**
 * The JSON an answer carries, or an empty object.
 *
 * @param {Response} response The answer.
 * @return {Promise<object>}
 */
async function jsonOf(response) {
	try {
		return (await response.json()) || {}
	} catch (e) {
		return {}
	}
}

/**
 * The reason a refused answer gives, else the fallback.
 *
 * @param {object} answer The answer of request().
 * @param {string} fallback What to say otherwise.
 * @return {string}
 */
function reasonOf(answer, fallback) {
	return answer.data.message || answer.data.error || fallback
}

/**
 * The setup status the page carries (`setup_status`), or null.
 *
 * @return {object|null}
 */
export function preloadedStatus() {
	try {
		return window.OCP.InitialState.loadState(APP_ID, 'setup_status', null)
	} catch (e) {
		return null
	}
}

/**
 * Whether the page shows Nextcloud's dark theme: chosen in the personal settings, or following a
 * dark system.
 *
 * @return {boolean} True in dark.
 */
export function pageIsDark() {
	const body = document.body
	if ((body.getAttribute('data-themes') || '').indexOf('dark') !== -1) {
		return true
	}
	const chosen = [
		'data-theme-light',
		'data-theme-dark',
		'data-theme-light-highcontrast',
		'data-theme-dark-highcontrast',
	].some((name) => body.hasAttribute(name))
	return (
		!chosen
		&& typeof window.matchMedia === 'function'
		&& window.matchMedia('(prefers-color-scheme: dark)').matches
	)
}

/**
 * A set's logo for the theme the page shows: the dark version in the dark theme when the set has one.
 *
 * @param {object} theming The set's theming block.
 * @return {string|undefined} The logo's path in the app.
 */
function logoFor(theming) {
	return pageIsDark() && theming.logo_dark ? theming.logo_dark : theming.logo
}

/**
 * A 24 px icon from one path, coloured by the text colour.
 *
 * @param {string} d The path.
 * @return {object} The vnode.
 */
function svgIcon(d) {
	return h(
		'svg',
		{
			class: 'tq-setup__icon',
			viewBox: '0 0 24 24',
			width: 20,
			height: 20,
			'aria-hidden': 'true',
		},
		[h('path', { d, fill: 'currentColor' })],
	)
}

/**
 * The chevron on the done step's walkthrough button (TqSetupDone), as an icon component the wizard
 * draws with its `size`.
 *
 * @spec openspec/changes/archive/2026-11-28-first-time-setup/tasks.md#6-live-check
 */
export const ChevronRight = {
	name: 'TqChevronRight',
	props: { size: { type: Number, default: 20 } },
	render() {
		return h('span', { class: 'material-design-icon', 'aria-hidden': 'true' }, [
			h('svg', { viewBox: '0 0 24 24', width: this.size, height: this.size }, [
				h('path', { d: mdiChevronRight, fill: 'currentColor' }),
			]),
		])
	},
}

/**
 * A level-3 section heading inside the apps menu settings.
 *
 * @param {string} text The heading text.
 * @return {object} The heading node.
 */
function menuSectionHeading(text) {
	return h(
		'div',
		{ class: 'tq-setup__section', role: 'heading', 'aria-level': 3 },
		text,
	)
}

/**
 * The last path segment, or a dash for no path.
 *
 * @param {string} [path] A file path.
 * @return {string} The file name.
 */
function fileName(path) {
	return path ? path.split('/').pop() : '-'
}

/**
 * The "Now: ..." line under a theme cell. The value goes into another translated line, so it is not
 * escaped twice (Vue writes text, not HTML).
 *
 * @param {string} [value] What Nextcloud has now.
 * @return {string} The line.
 */
function nowLine(value) {
	return t(APP_ID, 'Now: {value}', { value: value || '-' }, undefined, {
		escape: false,
	})
}

/**
 * What Nextcloud shows now for a logo or favicon: the set's own, an uploaded file's name or a label.
 *
 * @param {object} now Nextcloud's stored theme.
 * @param {string} slot 'logo' or 'favicon'.
 * @param {string} uploaded The label for an upload without a file name.
 * @param {string} own The label for Nextcloud's own image.
 * @return {string} The value for the "Now" line.
 */
function nowImage(now, slot, uploaded, own) {
	const stored = now[slot] || {}
	if (stored.custom !== true) {
		return own
	}
	return stored.file ? fileName(stored.file) : uploaded
}

/**
 * A round colour swatch for a theme cell.
 *
 * @param {string} [colour] The colour, or none for transparent.
 * @return {object} The swatch node.
 */
function swatch(colour) {
	return h('span', {
		class: 'tq-setup__cell-preview',
		style: { background: colour || 'transparent' },
		'aria-hidden': 'true',
	})
}

/**
 * An image preview for a theme cell.
 *
 * @param {string} [path] The app file path, or none for an empty preview.
 * @return {object} The preview node.
 */
function imagePreview(path) {
	return h(
		'span',
		{
			class: 'tq-setup__cell-preview tq-setup__cell-preview--image',
			'aria-hidden': 'true',
		},
		path ? [h('img', { src: appFile(path), alt: '' })] : [],
	)
}

/**
 * One theme cell: label, preview, value and hint lines.
 *
 * @param {string} label The cell label.
 * @param {object} preview The preview node.
 * @param {string} value The set's value.
 * @param {Array} lines The lines under it; empty ones are left out.
 * @return {object} The cell node.
 */
function themeCell(label, preview, value, lines) {
	return h('div', { class: 'tq-setup__cell' }, [
		h('span', { class: 'tq-setup__cell-label' }, label),
		preview,
		h('strong', value),
		...lines
			.filter(Boolean)
			.map((line) => h('span', { class: 'tq-setup__hint' }, line)),
	])
}

/**
 * The four cells of the Nextcloud theme step: colours, logo and favicon, each next to what
 * Nextcloud has now.
 *
 * @param {object} theming The chosen set's theming values.
 * @param {object} now Nextcloud's stored theme, the same for every viewer and in light and dark.
 * @return {Array} The cells.
 */
function themeCells(theming, now) {
	const favicon = theming.favicon || theming.logo
	return [
		themeCell(
			t(APP_ID, 'Primary colour'),
			swatch(theming.primary_color),
			theming.primary_color || '-',
			[nowLine(now.primary_color)],
		),
		themeCell(
			t(APP_ID, 'Background colour'),
			swatch(theming.background_color),
			theming.background_color || '-',
			[nowLine(now.background_color)],
		),
		themeCell(
			t(APP_ID, 'Logo'),
			imagePreview(logoFor(theming)),
			fileName(theming.logo),
			[
				theming.logo_dark ? t(APP_ID, 'With a dark version.') : null,
				nowLine(
					nowImage(
						now,
						'logo',
						t(APP_ID, 'An uploaded logo'),
						t(APP_ID, 'Nextcloud logo'),
					),
				),
			],
		),
		themeCell(t(APP_ID, 'Favicon'), imagePreview(favicon), fileName(favicon), [
			t(APP_ID, 'In the browser tab and on the home screen of your phone.'),
			nowLine(
				nowImage(
					now,
					'favicon',
					t(APP_ID, 'An uploaded favicon'),
					t(APP_ID, 'Nextcloud favicon'),
				),
			),
		]),
	]
}

/**
 * One line of the done step: whether a part was applied, its title and the line under it.
 *
 * @param {object} item The part, with its id and whether it was applied.
 * @param {object} details The [title, line, ok] of each part, by part id.
 * @return {object} The list item node.
 */
function donePart(item, details) {
	const plain = { escape: false }
	// A third value false: the part ran, but what it says is not a success (themeLines()).
	const [title, line, ok = true] = details[item.id]
	const good = item.applied && ok
	return h(
		'li',
		{
			class: [
				'tq-setup__part',
				good ? 'tq-setup__part--ok' : 'tq-setup__part--failed',
			],
		},
		[
			svgIcon(good ? mdiCheckCircle : mdiAlertCircle),
			h('span', { class: 'tq-setup__part-text' }, [
				h(
					'strong',
					item.applied
						? title
						: t(
								APP_ID,
								'Not applied: {part}',
								{ part: RAIL[item.id]() },
								undefined,
								plain,
							),
				),
				line && item.applied
					? h('span', { class: 'tq-setup__hint' }, line)
					: null,
			]),
		],
	)
}

/**
 * The offer to see the apps menu walkthrough, shown while the menu is on.
 *
 * @return {object} The tour node.
 */
function doneTour() {
	return h('div', { class: 'tq-setup__tour' }, [
		h('span', { class: 'tq-setup__point-icon' }, [svgIcon(mdiDotsGrid)]),
		h('span', { class: 'tq-setup__part-text' }, [
			h('strong', t(APP_ID, 'See how the new apps menu works?')),
			h(
				'span',
				{ class: 'tq-setup__hint' },
				t(
					APP_ID,
					'A few short steps: opening, ordering, pinning, Create and the settings. It takes a minute. Everyone gets it the first time they open the menu.',
				),
			),
		]),
	])
}

/**
 * The footer line of the login preview, readable on the preview's ground.
 *
 * @param {string|null} ground The preview's ground colour, when it is the set's.
 * @param {string} text The footer text.
 * @return {object} The footer node.
 */
function loginFooter(ground, text) {
	const colour = readableOn(ground)
	return h(
		'span',
		{
			class: 'tq-setup__login-footer',
			style: colour ? { color: colour } : null,
		},
		text,
	)
}

/**
 * The login card of the preview: two fields, the button and the forgot-password link.
 *
 * @param {string|null} primary The set's primary colour when the house style themes the page.
 * @return {object} The card node.
 */
function loginCard(primary) {
	const colour = primary || 'var(--color-primary-element)'
	// The button text is the set's own pair, black or white on its primary: the page's
	// --color-primary-element-text belongs to the viewer's theme, not to the set.
	const buttonText = readableOn(primary) || 'var(--color-primary-element-text)'
	return h('div', { class: 'tq-setup__login-card' }, [
		h('strong', t(APP_ID, 'Log in')),
		h(
			'span',
			{ class: 'tq-setup__login-field' },
			t(APP_ID, 'Account name or email'),
		),
		h('span', { class: 'tq-setup__login-field' }, t(APP_ID, 'Password')),
		h(
			'span',
			{
				class: 'tq-setup__login-button',
				style: { background: colour, color: buttonText },
			},
			t(APP_ID, 'Log in'),
		),
		h(
			'span',
			{ class: 'tq-setup__login-link', style: { color: colour } },
			t(APP_ID, 'Forgot password?'),
		),
	])
}

/**
 * A switch drawn as the boards draw it: a bordered card, the label and help on the start, the switch
 * on the end (TqSetupAppMenu).
 *
 * @param {object} row The switch: id, label, checked, onChange, hint, disabled.
 * @return {object} The vnode.
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-apps-menu-step-is-one-switch-req-tqfs-010
 */
function switchCard({ id, label, checked, onChange, hint, disabled }) {
	return h(
		'div',
		{
			class: [
				'tq-setup__switch-card',
				disabled === true ? 'tq-setup__switch-card--disabled' : null,
			],
		},
		[
			h('div', { class: 'tq-setup__switch-text' }, [
				h('label', { for: id }, label),
				hint
					? h('p', { id: id + '-hint', class: 'tq-setup__hint' }, hint)
					: null,
			]),
			h('input', {
				id,
				type: 'checkbox',
				role: 'switch',
				class: 'tq-setup__toggle',
				checked,
				// Disabled, not hidden: it stays in the reading order with its hint (REQ-TQMT-004).
				disabled: disabled === true,
				'aria-describedby': hint ? id + '-hint' : undefined,
				onChange: (event) => onChange(event.target.checked === true),
			}),
		],
	)
}

/**
 * A radio card.
 *
 * @param {object} card The card.
 * @param {string} card.name The group name.
 * @param {string} card.value The value.
 * @param {boolean} card.checked Whether it is chosen.
 * @param {Function} card.onPick Called when chosen.
 * @param {Array} card.children The card's content.
 * @return {object} The vnode.
 */
function radioCard({ name, value, checked, onPick, children }) {
	// Keyed by value: the cards are re-rendered on every pick, and an unkeyed list let Vue patch
	// the inputs in place, so the browser's own checked state stayed on another set's radio.
	return h(
		'label',
		{
			key: value,
			class: 'tq-setup__card' + (checked ? ' tq-setup__card--on' : ''),
		},
		[
			// The mark column has one width for the radio and the upload icon, so every title lines up.
			h('span', { class: 'tq-setup__card-mark' }, [
				h('input', {
					type: 'radio',
					name,
					value,
					checked,
					onChange: () => onPick(value),
				}),
			]),
			h('span', { class: 'tq-setup__card-body' }, children),
		],
	)
}

/**
 * The wizard component.
 *
 * @spec openspec/specs/first-time-setup/spec.md
 */
export const SetupWizard = {
	name: 'ThematiqSetupWizard',
	props: {
		status: { type: Object, default: null },
		onClosed: { type: Function, default: () => {} },
	},
	setup(props) {
		const state = reactive({
			choices: initialChoices(props.status),
			sets: [],
			setsLoaded: false,
			storedSet: initialChoices(props.status).tokenSet,
			// What Nextcloud's own theme has now (the status's `nextcloudTheme`), for the theme step.
			nextcloudNow: (props.status || {}).nextcloudTheme || {},
			licences: [],
			showAll: false,
			stepId: 'welcome',
			result: null,
			uploadMessage: '',
		})
		return { state }
	},
	async mounted() {
		await this.loadCatalogue()
	},
	computed: {
		steps() {
			return STEP_IDS.map((id) => ({
				id,
				// The label carries the skipped state, so screen readers hear it as well.
				label:
					id === 'nextcloud-theme' && themeStepSkipped(this.state.choices)
						? t(APP_ID, 'Nextcloud theme, skipped')
						: RAIL[id](),
				cancelLabel: t(APP_ID, 'Later'),
				submitLabel:
					id === 'done' && this.offersWalkthrough
						? t(APP_ID, 'Start the apps menu walkthrough')
						: t(APP_ID, 'Close'),
			}))
		},
		chosenSet() {
			return (
				this.state.sets.find(
					(set) => set.id === this.state.choices.tokenSet,
				) || {
					id: this.state.choices.tokenSet,
					name: this.state.choices.tokenSet,
				}
			)
		},
		/**
		 * The name of the chosen set as the done step shows it.
		 *
		 * @return {string} The set's name, or "Nextcloud default".
		 */
		setName() {
			const choices = this.state.choices
			return choices.tokenSet === NEXTCLOUD_DEFAULT
				? t(APP_ID, 'Nextcloud default')
				: this.chosenSet.name || choices.tokenSet
		},
		/**
		 * The dialog's heading: the current step's own title, under the eyebrow
		 * "Set up Thematiq, step n of 6", as the TqSetup boards draw it.
		 *
		 * @return {string} The title.
		 * @spec openspec/changes/archive/2026-11-28-first-time-setup/tasks.md#6-live-check
		 */
		heading() {
			const titles = {
				welcome: () => t(APP_ID, 'Welcome to Thematiq'),
				'house-style': () => t(APP_ID, 'Choose the house style'),
				'nextcloud-theme': () => t(APP_ID, 'Update the Nextcloud theme'),
				'login-page': () => t(APP_ID, 'The login page'),
				'apps-menu': () => t(APP_ID, 'The apps menu'),
				done: () =>
					t(
						APP_ID,
						'Done, {set} is set',
						{ set: this.setName },
						undefined,
						{ escape: false },
					),
			}
			const title = titles[this.state.stepId]
			return title ? title() : t(APP_ID, 'Set up Thematiq')
		},
		/**
		 * Whether the done step offers the walkthrough as its finishing button.
		 *
		 * @return {boolean} True with the apps menu on.
		 */
		offersWalkthrough() {
			return this.state.choices.menu.enabled === true
		},
		nextLabel() {
			if (this.state.stepId === 'welcome') {
				return t(APP_ID, 'Start')
			}
			return this.state.stepId === 'apps-menu'
				? t(APP_ID, 'Apply')
				: t(APP_ID, 'Next')
		},
	},
	methods: {
		t,

		/**
		 * Close without storing anything (Later), or after Done.
		 *
		 * @return {void}
		 */
		close() {
			this.onClosed()
		},

		/**
		 * "Skip, keep Nextcloud as it is": record the skip, change nothing else.
		 *
		 * @return {Promise<void>}
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-later-closes-the-wizard-for-this-page-skip-ends-it-req-tqfs-004
		 */
		async skip() {
			await request('POST', '/api/setup/action/skip', {})
			this.close()
		},

		/**
		 * Guard Next: the licence statement on the house style step, Apply on the apps menu step.
		 *
		 * @param {string} stepId The step being left.
		 * @return {Promise<true|string>} True to move on, or the reason it cannot.
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-apps-menu-step-is-one-switch-req-tqfs-010
		 */
		async validate(stepId) {
			if (
				stepId === 'house-style'
				&& !houseStyleReady(this.state.choices, this.state.licences)
			) {
				return t(APP_ID, 'Confirm that you may use this house style first.')
			}
			return stepId === 'apps-menu' ? this.apply() : true
		},

		/**
		 * Apply: send every choice once. A refusal, or a part that failed, keeps step 5 open with why.
		 *
		 * @return {Promise<true|string>} True when every part was applied, else the reason.
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-nothing-changes-until-apply-req-tqfs-003
		 */
		async apply() {
			const answer = await request(
				'POST',
				'/api/setup/action/apply',
				applyRequest(this.state.choices, this.state.licences),
			)
			// A write that failed half-way answers with the parts (applied, failed) and an error status.
			if (!answer.ok && !Array.isArray(answer.data.failed)) {
				return reasonOf(
					answer,
					t(APP_ID, 'Apply did not work: {status}', {
						status: answer.status,
					}),
				)
			}
			this.state.result = answer.data
			if (answer.data.completed === true) {
				return true
			}
			const failed = partsOf(answer.data)
				.filter((part) => !part.applied)
				.map((part) => RAIL[part.id]())
				.join(', ')
			return t(APP_ID, 'Not applied: {parts}. Press Apply to try again.', {
				parts: failed,
			})
		},

		/**
		 * Store an immediate start of the apps menu walkthrough and reload in the new house style.
		 *
		 * @return {Promise<void>}
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-done-step-sums-up-and-offers-the-apps-menu-walkthrough-req-tqfs-011
		 */
		async startWalkthrough() {
			await request('PUT', '/api/preferences/' + WALKTHROUGH.key, {
				value: immediateWalkthrough(),
			})
			window.location.reload()
		},

		/**
		 * "Upload your own set": store it among the own sets, then choose it.
		 *
		 * @param {File} file The set file.
		 * @return {Promise<void>}
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-house-style-step-chooses-a-token-set-and-its-licence-confirmation-req-tqfs-007
		 */
		async upload(file) {
			if (!file) {
				return
			}
			const form = new FormData()
			form.append('file', file)
			const answer = await request('POST', '/settings/tokensets/upload', form)
			if (!answer.ok) {
				this.state.uploadMessage = reasonOf(
					answer,
					t(APP_ID, 'The set could not be uploaded.'),
				)
				return
			}
			await this.loadSets()
			this.state.choices.tokenSet =
				answer.data.id || this.state.choices.tokenSet
			this.state.uploadMessage = t(
				APP_ID,
				'Uploaded. It is applied when you click Apply.',
			)
		},

		/**
		 * Read the selectable sets again.
		 *
		 * @return {Promise<void>}
		 */
		async loadSets() {
			const sets = await request('GET', '/settings/tokensets')
			if (Array.isArray(sets.data.tokenSets)) {
				this.state.sets = sets.data.tokenSets
			}
		},

		welcome() {
			const point = (d, title, text) =>
				h('div', { class: 'tq-setup__point' }, [
					h('span', { class: 'tq-setup__point-icon' }, [svgIcon(d)]),
					h('strong', title),
					h('span', { class: 'tq-setup__hint' }, text),
				])
			return h('div', { class: 'tq-setup__step' }, [
				h(
					'p',
					t(
						APP_ID,
						"Thematiq gives Nextcloud your organisation's house style: colours, fonts, logo and the apps menu, on every screen. You set it up in a few short steps. You can change every choice later in Administration settings, Theming.",
					),
				),
				h('div', { class: 'tq-setup__points' }, [
					point(
						mdiPaletteOutline,
						t(APP_ID, 'Choose a house style'),
						t(
							APP_ID,
							'A token set of a Dutch government, or your own set.',
						),
					),
					point(
						mdiImageSyncOutline,
						t(APP_ID, 'Nextcloud follows'),
						t(
							APP_ID,
							'Logo, colours, favicon and the login page take on the house style.',
						),
					),
					point(
						mdiDotsGrid,
						t(APP_ID, 'An apps menu made to measure'),
						t(
							APP_ID,
							'Apps with a payoff, pinning to the top bar and Create.',
						),
					),
				]),
				h('p', { class: 'tq-setup__info' }, [
					svgIcon(mdiInformationOutline),
					h(
						'span',
						t(
							APP_ID,
							'Only administrators see this screen. Later closes it; it comes back on the next page you open, until you finish or skip. A Nextcloud that Thematiq already set up does not see this.',
						),
					),
				]),
			])
		},

		licenceLine(set) {
			if (set.id === NEXTCLOUD_DEFAULT) {
				return t(APP_ID, 'No house style, only the apps menu')
			}
			const entry =
				this.state.licences.find((item) => item.id === set.id) || {}
			if ((entry.licence || {}).restricted !== true) {
				return t(APP_ID, 'Free to use')
			}
			return entry.confirmation
				? t(APP_ID, 'Restricted licence, confirmed')
				: t(APP_ID, 'Restricted licence, confirmation needed')
		},

		/**
		 * Read the selectable sets and their licences once, and mark the step as loaded either way.
		 * On a fresh install the set catalogue is audited cold, which can take seconds; until then
		 * the house style step says it is loading instead of offering no cards and "All 0 sets".
		 *
		 * @return {Promise<void>}
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-house-style-step-chooses-a-token-set-and-its-licence-confirmation-req-tqfs-007
		 */
		async loadCatalogue() {
			try {
				const [sets, licences] = await Promise.all([
					request('GET', '/settings/tokensets'),
					request('GET', '/settings/tokensets/licences'),
				])
				this.state.sets = Array.isArray(sets.data.tokenSets)
					? sets.data.tokenSets
					: []
				this.state.licences = Array.isArray(licences.data.sets)
					? licences.data.sets
					: []
			} finally {
				this.state.setsLoaded = true
			}
		},

		/**
		 * The sets the house style step shows: the stored set and Nextcloud default first, then four
		 * more (and the chosen set when it is not among them) or all.
		 *
		 * @return {Array<object>} The sets, in order.
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-house-style-step-chooses-a-token-set-and-its-licence-confirmation-req-tqfs-007
		 */
		shownSets() {
			// TqSetupHouseStyle: the stored set, the featured sets and Nextcloud default, five cards
			// and then the upload card. The order follows the stored set, not the pick, so it stays
			// put while the administrator picks; a set picked from the full list stays in view.
			const byId = (id) => this.state.sets.find((set) => set.id === id)
			const leadIds = []
			for (const id of [this.state.storedSet, ...FEATURED_SETS]) {
				if (
					id !== NEXTCLOUD_DEFAULT
					&& !leadIds.includes(id)
					&& byId(id) !== undefined
					&& leadIds.length < 4
				) {
					leadIds.push(id)
				}
			}
			if (byId(NEXTCLOUD_DEFAULT) !== undefined) {
				leadIds.push(NEXTCLOUD_DEFAULT)
			}
			const shown = leadIds.map(byId)
			const rest = this.state.sets.filter((set) => !leadIds.includes(set.id))
			if (this.state.showAll) {
				return shown.concat(rest)
			}
			const tokenSet = this.state.choices.tokenSet
			if (leadIds.includes(tokenSet)) {
				return shown
			}
			return shown.concat(rest.filter((set) => set.id === tokenSet))
		},

		/**
		 * Pick a set on the house style step.
		 *
		 * @param {string} id The set.
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-house-style-step-chooses-a-token-set-and-its-licence-confirmation-req-tqfs-007
		 */
		pickSet(id) {
			const choices = this.state.choices
			choices.tokenSet = id
			choices.confirmRestricted = false
			if (this.state.showAll) {
				nextTick(() => this.revealLicence())
			}
		},

		/**
		 * One set's card: its name, its licence line and two colour swatches.
		 *
		 * @param {object} set The set.
		 * @return {object} The vnode.
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-house-style-step-chooses-a-token-set-and-its-licence-confirmation-req-tqfs-007
		 */
		setCard(set) {
			const theming = set.theming || {}
			const colours = [
				theming.primary_color || 'var(--color-primary-element)',
				theming.background_color || 'var(--color-main-background)',
			]
			return radioCard({
				name: 'tq-setup-set',
				value: set.id,
				checked: set.id === this.state.choices.tokenSet,
				onPick: (id) => this.pickSet(id),
				children: [
					h(
						'strong',
						set.id === NEXTCLOUD_DEFAULT
							? t(APP_ID, 'Nextcloud default')
							: set.name,
					),
					h('span', { class: 'tq-setup__hint' }, this.licenceLine(set)),
					h(
						'span',
						{ class: 'tq-setup__swatches', 'aria-hidden': 'true' },
						colours.map((colour) =>
							h('span', {
								class: 'tq-setup__swatch',
								style: { background: colour },
							}),
						),
					),
				],
			})
		},

		/**
		 * The upload card after the set cards: an action, not a choice.
		 *
		 * @return {object} The vnode.
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-house-style-step-chooses-a-token-set-and-its-licence-confirmation-req-tqfs-007
		 */
		uploadCard() {
			return h(
				'label',
				{
					key: 'tq-setup-upload',
					class: 'tq-setup__card tq-setup__card--upload',
				},
				[
					h('input', {
						type: 'file',
						class: 'tq-setup__upload-input',
						accept: '.json,application/json',
						onChange: (event) =>
							this.upload(event.target.files && event.target.files[0]),
					}),
					// An action, not a choice: an upload icon where the set cards have their radio, no swatches.
					h('span', { class: 'tq-setup__card-mark' }, [
						svgIcon(mdiTrayArrowUp),
					]),
					h('span', { class: 'tq-setup__card-body' }, [
						h('strong', t(APP_ID, 'Upload your own set')),
						h(
							'span',
							{ class: 'tq-setup__hint' },
							t(APP_ID, 'A token file from your designer.'),
						),
					]),
				],
			)
		},

		/**
		 * The house style cards: the shown sets, then the upload card.
		 *
		 * @return {object} The vnode.
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-house-style-step-chooses-a-token-set-and-its-licence-confirmation-req-tqfs-007
		 */
		setCards() {
			const choices = this.state.choices
			const shown = this.shownSets()
			const cards = shown.map((set) => this.setCard(set))
			cards.push(this.uploadCard())
			// In the gallery a restricted set's statement goes right after its card, across the grid,
			// instead of under all the cards out of sight; dense placement keeps the row filled.
			const needed = this.state.showAll
				? confirmationNeeded(choices.tokenSet, this.state.licences)
				: null
			const at = shown.findIndex((set) => set.id === choices.tokenSet)
			if (needed !== null && at !== -1) {
				cards.splice(at + 1, 0, this.licence(needed))
			}
			return h(
				'div',
				{
					class: [
						'tq-setup__cards',
						needed !== null ? 'tq-setup__cards--dense' : null,
					],
					role: 'radiogroup',
					'aria-label': t(APP_ID, 'House style'),
				},
				cards,
			)
		},

		/**
		 * Bring the licence statement into view after a pick in the gallery.
		 *
		 * @return {void}
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-house-style-step-chooses-a-token-set-and-its-licence-confirmation-req-tqfs-007
		 */
		revealLicence() {
			const block = document.querySelector('.tq-setup__licence')
			if (block !== null && typeof block.scrollIntoView === 'function') {
				block.scrollIntoView({ block: 'nearest' })
			}
		},

		/**
		 * The line under the cards that sums up the chosen set.
		 *
		 * @return {string} The line.
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-house-style-step-chooses-a-token-set-and-its-licence-confirmation-req-tqfs-007
		 */
		setSummary() {
			if (this.state.choices.tokenSet === NEXTCLOUD_DEFAULT) {
				return t(
					APP_ID,
					'Nextcloud keeps its own look; Thematiq adds only the apps menu. The Nextcloud theme step is skipped.',
				)
			}
			const theming = this.chosenSet.theming || {}
			return t(APP_ID, '{name}: primary {primary}, background {background}.', {
				name: this.chosenSet.name || this.state.choices.tokenSet,
				primary: theming.primary_color || '-',
				background: theming.background_color || '-',
			})
		},

		houseStyle() {
			const needed = confirmationNeeded(
				this.state.choices.tokenSet,
				this.state.licences,
			)
			const message = this.state.uploadMessage
			return h('div', { class: 'tq-setup__step' }, [
				h(
					'p',
					t(
						APP_ID,
						"A house style is a token set: colours, fonts, corners and spacing in one file. Choose your organisation's set. You use another government's set only with its permission; Thematiq asks for it here when you choose such a set.",
					),
				),
				h('strong', { class: 'tq-setup__label' }, t(APP_ID, 'Token set')),
				this.state.setsLoaded
					? this.setCards()
					: h(
							'p',
							{
								class: 'tq-setup__hint',
								role: 'status',
								'data-testid': 'tq-setup-sets-loading',
							},
							t(APP_ID, 'Loading the house styles…'),
						),
				this.summaryPanel(),
				message
					? h('p', { class: 'tq-setup__hint', role: 'status' }, message)
					: null,
				// The gallery draws the statement among the cards (setCards).
				needed && !this.state.showAll ? this.licence(needed) : null,
			])
		},

		/**
		 * The line under the set gallery that says which set is chosen, with the link to the full gallery.
		 *
		 * @return {object} The panel node.
		 */
		summaryPanel() {
			return h('div', { class: 'tq-setup__summary-panel' }, [
				h(
					'p',
					{ class: 'tq-setup__summary', 'aria-live': 'polite' },
					this.setSummary(),
				),
				this.state.showAll || !this.state.setsLoaded
					? null
					: h(
							'button',
							{
								type: 'button',
								class: 'tq-setup__link',
								onClick: () => {
									this.state.showAll = true
								},
							},
							t(APP_ID, 'All {count} sets in the gallery', {
								count: this.state.sets.length,
							}),
						),
			])
		},

		licence(entry) {
			const licence = entry.licence || {}
			return h(
				'div',
				{
					key: 'tq-setup-licence',
					class: 'tq-setup__licence',
					role: 'group',
					'aria-labelledby': 'tq-setup-licence-title',
				},
				[
					h(
						'h3',
						{ id: 'tq-setup-licence-title' },
						t(APP_ID, 'This house style belongs to {holder}', {
							holder: licence.holder || entry.name,
						}),
					),
					h(
						'p',
						t(
							APP_ID,
							'Its licence allows the logo and house style only for the holder or with its permission.',
						),
					),
					h(
						'p',
						{ class: 'tq-setup__hint' },
						[licence.package, licence.version, licence.id]
							.filter(Boolean)
							.join(' · '),
					),
					this.licenceStatement(),
					h(
						'p',
						{ class: 'tq-setup__hint' },
						t(
							APP_ID,
							'Your name and the time go into the audit log. Next works once you confirm this.',
						),
					),
				],
			)
		},

		/**
		 * The checkbox where the admin states they are the holder or have its permission.
		 *
		 * @return {object} The checkbox node.
		 */
		licenceStatement() {
			const choices = this.state.choices
			return h('div', { class: 'tq-setup__check' }, [
				h('input', {
					id: 'tq-setup-licence-statement',
					type: 'checkbox',
					class: 'checkbox',
					checked: choices.confirmRestricted,
					onChange: (event) => {
						choices.confirmRestricted = event.target.checked === true
					},
				}),
				h(
					'label',
					{ for: 'tq-setup-licence-statement' },
					t(
						APP_ID,
						'We are this organisation, or we have its permission to use this house style.',
					),
				),
			])
		},

		nextcloudTheme() {
			const choices = this.state.choices
			return h('div', { class: 'tq-setup__step' }, [
				h(
					'p',
					t(
						APP_ID,
						'Nextcloud has a theme of its own: logo, colours and favicon. Thematiq sets them to the set, so the apps on phone and computer, the emails and the login page follow the house style too.',
					),
				),
				switchCard({
					id: 'tq-setup-follows',
					label: t(
						APP_ID,
						'Keep the Nextcloud theme in line with the set',
					),
					checked: choices.nextcloudThemeFollows,
					onChange: (on) => {
						choices.nextcloudThemeFollows = on
					},
					hint: t(
						APP_ID,
						'Also on the next change of set. Off: Thematiq leaves the Nextcloud theme alone.',
					),
				}),
				h(
					'div',
					{ class: 'tq-setup__cells tq-setup__cells--four' },
					themeCells(
						this.chosenSet.theming || {},
						this.state.nextcloudNow,
					),
				),
				h('p', { class: 'tq-setup__info' }, [
					svgIcon(mdiInformationOutline),
					h(
						'span',
						t(
							APP_ID,
							'What Nextcloud has now is kept as a version in the log.',
						),
					),
				]),
			])
		},

		loginPage() {
			return h('div', { class: 'tq-setup__step' }, [
				h(
					'p',
					t(
						APP_ID,
						'The login page is the first thing everyone sees. Choose whether it follows the house style or stays as Nextcloud draws it.',
					),
				),
				h('div', { class: 'tq-setup__login' }, [
					h('div', { class: 'tq-setup__login-choices' }, [
						h(
							'strong',
							{ id: 'tq-setup-login-label', class: 'tq-setup__label' },
							t(APP_ID, 'Login page style'),
						),
						this.loginStyleCards(),
						this.sloganCheck(),
					]),
					this.loginPreview(),
				]),
			])
		},

		/**
		 * The two radio cards that pick the login page style.
		 *
		 * @return {object} The radio group node.
		 */
		loginStyleCards() {
			const choices = this.state.choices
			const styles = [
				[
					'house-style',
					t(APP_ID, 'Follow the house style'),
					t(
						APP_ID,
						'A plain background in the colour of the set, the logo above it, the login card with the primary button.',
					),
				],
				[
					'nextcloud',
					t(APP_ID, 'Nextcloud default'),
					t(
						APP_ID,
						"Nextcloud's own background image and layout. Only the logo changes.",
					),
				],
			]
			return h(
				'div',
				{
					class: 'tq-setup__cards tq-setup__cards--stack',
					role: 'radiogroup',
					'aria-labelledby': 'tq-setup-login-label',
				},
				styles.map(([value, label, text]) =>
					radioCard({
						name: 'tq-setup-login',
						value,
						checked: choices.loginStyle === value,
						onPick: (picked) => {
							choices.loginStyle = picked
						},
						children: [
							h('strong', label),
							h('span', { class: 'tq-setup__hint' }, text),
						],
					}),
				),
			)
		},

		/**
		 * The checkbox that hides the Nextcloud slogan on the login page.
		 *
		 * @return {object} The checkbox node.
		 */
		sloganCheck() {
			const choices = this.state.choices
			return h('div', { class: 'tq-setup__check' }, [
				h('input', {
					id: 'tq-setup-slogan',
					type: 'checkbox',
					class: 'checkbox',
					checked: choices.hideSlogan,
					'aria-describedby': 'tq-setup-slogan-hint',
					onChange: (event) => {
						choices.hideSlogan = event.target.checked === true
					},
				}),
				h(
					'label',
					{ for: 'tq-setup-slogan' },
					t(APP_ID, 'Hide the Nextcloud slogan'),
				),
				h(
					'p',
					{ id: 'tq-setup-slogan-hint', class: 'tq-setup__hint' },
					t(
						APP_ID,
						'The slogan stays in the theme, but not under the logo.',
					),
				),
			])
		},

		/**
		 * A small login page in the chosen style (TqSetupLoginPage).
		 *
		 * @return {object} The vnode.
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-login-page-step-sets-the-login-page-style-req-tqfs-009
		 */
		loginPreview() {
			const choices = this.state.choices
			const theming = this.chosenSet.theming || {}
			const house = choices.loginStyle === 'house-style'
			// Follow the house style: a plain ground in the set's colour. Nextcloud default keeps the
			// stylesheet's ground (Nextcloud's own background).
			const ground = house
				? theming.background_color || theming.primary_color
				: null
			const name = house ? this.chosenSet.name : 'Nextcloud'
			return h(
				'div',
				{
					class: [
						'tq-setup__login-preview',
						house ? null : 'tq-setup__login-preview--nextcloud',
					],
					style: ground ? { background: ground } : null,
					'aria-hidden': 'true',
				},
				[
					this.loginLogo(ground),
					loginCard(house ? theming.primary_color : null),
					loginFooter(
						ground,
						choices.hideSlogan
							? name
							: name
									+ ' · '
									+ t(APP_ID, 'a safe home for all your data'),
					),
				],
			)
		},

		/**
		 * The logo the login page will show above the card: the set's when the house style themes the
		 * login page or Nextcloud's theme follows the set, else Nextcloud's current logo. On a dark
		 * ground the set's dark version, when it has one.
		 *
		 * @param {string|null} ground The preview's ground colour, when it is the set's.
		 * @return {object} The vnode.
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-login-page-step-sets-the-login-page-style-req-tqfs-009
		 */
		loginLogo(ground) {
			const choices = this.state.choices
			const theming = this.chosenSet.theming || {}
			const setsLogo =
				theming.logo
				&& (choices.loginStyle === 'house-style'
					|| choices.nextcloudThemeFollows === true)
			if (!setsLogo) {
				return h('span', {
					class: 'tq-setup__login-logo tq-setup__login-logo--nextcloud',
				})
			}
			const dark = ground ? readableOn(ground) === '#ffffff' : pageIsDark()
			return h('img', {
				class: 'tq-setup__login-logo',
				src: appFile(
					dark && theming.logo_dark ? theming.logo_dark : theming.logo,
				),
				alt: '',
			})
		},

		stepper(id, label, key) {
			const menu = this.state.choices.menu
			const range = MENU_RANGES[key]
			const options = []
			for (let value = range[0]; value <= range[1]; value++) {
				options.push(
					h(
						'option',
						{ value, selected: menu[key] === value },
						String(value),
					),
				)
			}
			return h('div', { class: 'tq-setup__stepper' }, [
				h('label', { for: id }, label),
				h(
					'select',
					{
						id,
						value: menu[key],
						onChange: (event) => {
							menu[key] = Number(event.target.value)
						},
					},
					options,
				),
			])
		},

		appsMenu() {
			const menu = this.state.choices.menu
			return h('div', { class: 'tq-setup__step' }, [
				h(
					'p',
					t(
						APP_ID,
						'The Thematiq apps menu replaces the standard menu: apps with a title and payoff, pinning to the top bar, Create and an order of their own for each person. This is the default for everyone; afterwards everyone changes their own order and pinned apps.',
					),
				),
				switchCard({
					id: 'tq-setup-menu',
					label: t(APP_ID, 'Use the Thematiq apps menu'),
					checked: menu.enabled,
					onChange: (on) => {
						menu.enabled = on
					},
					hint: t(
						APP_ID,
						'On: the Thematiq apps menu, with the settings below. Off: Nextcloud keeps its own menu, the rest of the house style stays.',
					),
				}),
				menu.enabled ? this.menuSettings(menu) : null,
			])
		},

		/**
		 * The apps menu settings shown while the menu is on: grid, display and top bar.
		 *
		 * @param {object} menu The menu choices.
		 * @return {object} The settings block.
		 */
		menuSettings(menu) {
			const card = (key, label, hint, extra = {}) =>
				switchCard({
					id: 'tq-setup-' + key,
					label,
					hint,
					checked: menu[key],
					onChange: (on) => {
						menu[key] = on
					},
					...extra,
				})
			return h('div', { class: 'tq-setup__menu' }, [
				h('div', { class: 'tq-setup__cells' }, [
					this.stepper(
						'tq-setup-columns',
						t(APP_ID, 'Columns'),
						'columns',
					),
					this.stepper(
						'tq-setup-rows',
						t(APP_ID, 'Rows above More apps'),
						'rowsAboveFold',
					),
				]),
				menuSectionHeading(t(APP_ID, 'Display')),
				h(
					'div',
					{ class: 'tq-setup__cells' },
					this.displayCards(menu, card),
				),
				menuSectionHeading(t(APP_ID, 'Top bar')),
				h('div', { class: 'tq-setup__cells' }, this.topBarCards(card)),
				h(
					'p',
					{ class: 'tq-setup__note' },
					t(
						APP_ID,
						'Change later: in the menu itself, under Menu settings, tab Configuration.',
					),
				),
			])
		},

		/**
		 * The switches under Display. apps-menu-show-titles REQ-TQMT-004: Show titles before Show payoff;
		 * the payoff switch is disabled while titles are off and keeps its value.
		 *
		 * @param {object} menu The menu choices.
		 * @param {Function} card Builds one switch card from key, label, hint and extras.
		 * @return {Array} The cards.
		 */
		displayCards(menu, card) {
			const titlesOff = menu.titles === false
			return [
				card(
					'titles',
					t(APP_ID, 'Show titles'),
					t(
						APP_ID,
						'The name of the app under or next to the icon. Off: icons only, the name appears as a tooltip.',
					),
				),
				card(
					'payoff',
					t(APP_ID, 'Show payoff'),
					titlesOff
						? t(APP_ID, 'Only with Show titles.')
						: t(APP_ID, 'One line under each app on what it does.'),
					{ disabled: titlesOff },
				),
				card(
					'showCreateRow',
					t(APP_ID, 'Create row in the apps menu'),
					t(APP_ID, 'Document, spreadsheet, presentation, whiteboard.'),
				),
				card(
					'showExternalApps',
					t(APP_ID, 'Show external apps'),
					t(APP_ID, 'OpenProject, XWiki and what you add yourself.'),
				),
			]
		},

		/**
		 * The switches under Top bar.
		 *
		 * @param {Function} card Builds one switch card from key, label and hint.
		 * @return {Array} The cards.
		 */
		topBarCards(card) {
			return [
				card(
					'showCreateButton',
					t(APP_ID, 'Create button in the top bar'),
					t(
						APP_ID,
						'The plus button before the notifications, on every page.',
					),
				),
				card(
					'showContactsMenu',
					t(APP_ID, 'Contacts button in the top bar'),
					t(
						APP_ID,
						'The address book next to the notifications. Off: the button disappears, the Contacts app stays in the menu.',
					),
				),
			]
		},

		/**
		 * The done step's lines for Nextcloud's theme, from what Apply reports: kept as it is with the
		 * switch off, else the parts that follow the set and those that were not applied.
		 *
		 * @return {Array} The title, the line under it, and false when the line is not a success.
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-done-step-sums-up-and-offers-the-apps-menu-walkthrough-req-tqfs-011
		 */
		themeLines() {
			const outcome = themeOutcome(this.state.result)
			if (!outcome.follows) {
				return [
					t(APP_ID, 'Nextcloud keeps its own theme'),
					t(
						APP_ID,
						'Thematiq leaves its logo, colours and favicon alone.',
					),
				]
			}
			const names = {
				logo: () => t(APP_ID, 'logo'),
				logoheader: () => t(APP_ID, 'header logo'),
				primary_color: () => t(APP_ID, 'primary colour'),
				background_color: () => t(APP_ID, 'background colour'),
				background: () => t(APP_ID, 'background image'),
				favicon: () => t(APP_ID, 'favicon'),
			}
			const list = (slots) => slots.map((slot) => names[slot]()).join(', ')
			const plain = { escape: false }
			if (outcome.applied.length === 0 && outcome.missing.length === 0) {
				return [
					t(APP_ID, 'Nextcloud theme in line with the set'),
					t(
						APP_ID,
						'The set brings no logo, colours or favicon of its own.',
					),
				]
			}
			if (outcome.applied.length === 0) {
				// Nothing of the set reached Nextcloud: no check, and no claim that the theme was updated.
				return [
					t(APP_ID, 'Nextcloud theme not updated'),
					t(
						APP_ID,
						'Not applied: {parts}.',
						{ parts: list(outcome.missing) },
						undefined,
						plain,
					),
					false,
				]
			}
			const lines = [
				t(
					APP_ID,
					'Follows the set: {parts}.',
					{ parts: list(outcome.applied) },
					undefined,
					plain,
				),
			]
			if (outcome.missing.length > 0) {
				lines.push(
					t(
						APP_ID,
						'Not applied: {parts}.',
						{ parts: list(outcome.missing) },
						undefined,
						plain,
					),
				)
			}
			return [t(APP_ID, 'Nextcloud theme updated'), lines.join(' ')]
		},

		done() {
			const choices = this.state.choices
			const details = this.partDetails()
			return h('div', { class: 'tq-setup__step' }, [
				h('p', { class: 'tq-setup__applied', role: 'status' }, [
					svgIcon(mdiCheckCircle),
					h('span', [
						h('strong', t(APP_ID, 'Applied.')),
						' ',
						t(
							APP_ID,
							'Everyone sees the house style on the next page they open.',
						),
					]),
				]),
				h(
					'ul',
					{ class: 'tq-setup__parts' },
					partsOf(this.state.result).map((item) =>
						donePart(item, details),
					),
				),
				choices.menu.enabled ? doneTour() : null,
				h(
					'p',
					{ class: 'tq-setup__note' },
					t(
						APP_ID,
						'You can always set up again from the version card in Administration settings, Theming.',
					),
				),
			])
		},

		/**
		 * The title and line of each part on the done step, from the choices made.
		 *
		 * @return {object} The [title, line, ok] of each part, by part id.
		 */
		partDetails() {
			const choices = this.state.choices
			const name = this.setName
			const theming = this.chosenSet.theming || {}
			const plain = { escape: false }
			return {
				'house-style': [
					t(APP_ID, 'House style: {set}', { set: name }, undefined, plain),
					theming.primary_color
						? t(
								APP_ID,
								'Primary {colour}',
								{ colour: theming.primary_color },
								undefined,
								plain,
							)
						: '',
				],
				'nextcloud-theme': this.themeLines(),
				'login-page': [
					choices.loginStyle === 'house-style'
						? t(APP_ID, 'Login page follows the house style')
						: t(APP_ID, "Login page stays Nextcloud's own"),
					choices.hideSlogan ? t(APP_ID, 'Slogan hidden') : '',
				],
				'apps-menu': [
					choices.menu.enabled
						? t(APP_ID, 'Apps menu on')
						: t(APP_ID, "Nextcloud's own apps menu"),
					choices.menu.enabled
						? t(
								APP_ID,
								'{columns} columns, {rows} rows above More apps',
								{
									columns: choices.menu.columns,
									rows: choices.menu.rowsAboveFold,
								},
								undefined,
								plain,
							)
						: '',
				],
			}
		},

		/**
		 * The footer's start: Skip as a link on every step but done; on done, Close
		 * beside the walkthrough as the primary button (TqSetupDone).
		 *
		 * @param {object} scope The wizard's actions-start scope.
		 * @return {Array} The buttons.
		 * @spec openspec/changes/archive/2026-11-28-first-time-setup/tasks.md#6-live-check
		 */
		footer(scope) {
			if (scope.currentStep && scope.currentStep.id === 'done') {
				return this.offersWalkthrough
					? [
							h(
								'button',
								{
									type: 'button',
									class: 'tq-setup__close',
									'data-testid': 'tq-setup-close',
									onClick: () => this.close(),
								},
								t(APP_ID, 'Close'),
							),
						]
					: []
			}
			return [
				h(
					'button',
					{
						type: 'button',
						class: 'tq-setup__skip',
						'data-testid': 'tq-setup-skip',
						disabled: scope.loading,
						onClick: () => this.skip(),
					},
					t(APP_ID, 'Skip, keep Nextcloud as it is'),
				),
			]
		},

		/**
		 * The finishing button of the done step: the walkthrough with the apps menu on, else Close.
		 *
		 * @return {Promise<void>|void}
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-wizard-opens-for-an-administrator-on-the-first-nextcloud-page-while-setup-is-due-req-tqfs-001
		 */
		finish() {
			return this.offersWalkthrough ? this.startWalkthrough() : this.close()
		},

		/**
		 * Follow the wizard to a step, and pass over the Nextcloud theme step for Nextcloud default:
		 * it stays in the rail, so the count does not change, but there is nothing to set on it.
		 *
		 * @param {{stepId: string, direction: string}} payload The wizard's step-change.
		 * @return {void}
		 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-nextcloud-theme-step-keeps-nextclouds-theme-in-line-with-the-set-req-tqfs-008
		 */
		stepChanged(payload) {
			this.state.stepId = payload.stepId
			const target = passOver(
				this.state.choices,
				payload.stepId,
				payload.direction,
			)
			if (target !== null && this.$refs.dialog) {
				this.$refs.dialog.jumpTo(target)
			}
		},
	},
	render() {
		const bodies = {
			welcome: this.welcome,
			'house-style': this.houseStyle,
			'nextcloud-theme': this.nextcloudTheme,
			'login-page': this.loginPage,
			'apps-menu': this.appsMenu,
			done: this.done,
		}
		const slots = { 'actions-start': (scope) => this.footer(scope) }
		// The step bodies say when the theme step is passed over, so the stylesheet can draw it as
		// skipped in the rail (src/setupWizard.css).
		const marks = themeStepSkipped(this.state.choices)
			? { 'data-tq-theme-skipped': '' }
			: {}
		this.steps.forEach((step) => {
			slots['step-' + step.id] = () => cloneVNode(bodies[step.id](), marks)
		})
		return h(
			CnWizardDialog,
			{
				ref: 'dialog',
				look: 'board',
				width: 'wizard',
				dialogTitle: this.heading,
				eyebrowContext: t(APP_ID, 'Set up Thematiq'),
				stepEyebrow: t(APP_ID, '{context}, step {step} of {total}'),
				submitIcon: this.offersWalkthrough ? ChevronRight : null,
				steps: this.steps,
				initialStep: 'welcome',
				nextLabel: this.nextLabel,
				backLabel: t(APP_ID, 'Back'),
				cancelLabel: t(APP_ID, 'Later'),
				submitLabel: t(APP_ID, 'Close'),
				cancellable: this.state.stepId !== 'done',
				nextDisabled:
					this.state.stepId === 'house-style'
					&& !houseStyleReady(this.state.choices, this.state.licences),
				validate: (stepId) => this.validate(stepId),
				onStepChange: (payload) => this.stepChanged(payload),
				onSubmit: () => this.finish(),
				onClose: () => this.close(),
			},
			slots,
		)
	},
}

/**
 * Open the wizard in its own container on `body`; once at a time.
 *
 * @param {object|null} [status] The setup status; the page's `setup_status` when left out.
 * @return {object|null} The app, or null when it is open already.
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-wizard-opens-for-an-administrator-on-the-first-nextcloud-page-while-setup-is-due-req-tqfs-001
 */
export function open(status) {
	if (document.getElementById(CONTAINER_ID) !== null) {
		return null
	}
	const container = document.createElement('div')
	container.id = CONTAINER_ID
	container.setAttribute('data-thematiq-setup-wizard', '')
	document.body.appendChild(container)
	let app = null
	app = createApp(SetupWizard, {
		status: status === undefined ? preloadedStatus() : status,
		onClosed: () => {
			app.unmount()
			container.remove()
		},
	})
	app.mount(container)
	return app
}

window.thematiqSetupWizard = { open }
if (!window.thematiqSetupWizardManual) {
	open()
}
