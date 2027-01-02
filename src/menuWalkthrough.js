/**
 * The apps menu walkthrough.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * The tour is nextcloud-vue's walkthrough engine (CnWalkthrough and
 * useWalkthrough, ADR-043), the mechanism and look the other Conduction apps
 * use, over the tour data in ./walkthrough/apps-menu.json. js/app-menu.js adds
 * this script to a page only when a tour is due or asked for, and starts it
 * with the menu open through the one global this file registers:
 *
 *   window.thematiqMenuWalkthrough.start({ mode: 'auto' | 'replay', state })
 *
 * `state` is the `walkthrough` part of the menu's initial state: the person's
 * seen version, their progress and the installed version core. The seen
 * version and the progress are written back through the preference routes the
 * engine already speaks (`/apps/thematiq/api/preferences/{key}`).
 *
 * Done, the close button and Escape all end the tour and record the installed
 * version as seen; moving to a step records the progress, so leaving the page
 * resumes at that step on the next open of the menu.
 *
 * `npm run build:menu-walkthrough` bundles this file into
 * js/vendor/menuWalkthrough.js.
 *
 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-apps-menu-has-a-walkthrough-with-one-step-per-feature-req-tqwt-001
 */

import { register, translate as t } from '@nextcloud/l10n'
import { createApp, h } from 'vue'
import CnWalkthrough from '@conduction/nextcloud-vue/dist/esm/components/CnWalkthrough/CnWalkthrough.vue.js'
import {
	compareSemver,
	persistWalkthroughProgress,
	persistWalkthroughSeenVersion,
	useWalkthrough,
} from '@conduction/nextcloud-vue/dist/esm/composables/useWalkthrough.js'
import '@conduction/nextcloud-vue/dist/nextcloud-vue.css'
import data from './walkthrough/apps-menu.json'

export const APP_ID = 'thematiq'
export const TOUR_ID = 'apps-menu'
export const SEEN_KEY = data.walkthrough.completionConfigKey
export const HOST_CLASS = 'thematiq-menu-walkthrough'
export const REDUCED_MOTION_CLASS = 'thematiq-menu-walkthrough--reduced-motion'

// Runs on this page: the engine keeps one machine per app id, so each run
// takes its own id.
let runs = 0

/** The class prefix that names the running step on the tour's root, for a card width per step. */
export const STEP_CLASS = 'thematiq-menu-walkthrough--step-'

/**
 * The card as TqMenuTour draws it: 340 px wide (320 px on the Apps
 * step, as TqMenuTourApps draws it), the title at line
 * height 1.25 with 8 px to the text, a round 36 px close button, and Back and
 * Next 36 px high in 14 px semibold, Back outlined in the border colour with
 * ink text and no icon, Next filled without a border. The tour's buttons are Nextcloud buttons, and a
 * token set restyles every Nextcloud button on the page (Zuiddrecht: 54 px,
 * 15 px bold); the bundle leaves out the library's board-look sheet, so these
 * rules put the drawn size back inside the tour only. The outline
 * colour and text of Back are important because the set's secondary-button
 * scope sets them important for every Nextcloud button.
 */
export const ACTIONS_CSS =
	'.'
	+ HOST_CLASS
	+ ' .cn-walkthrough__actions .button-vue{min-height:36px;height:36px;padding:0 12px;border-radius:var(--border-radius-element,8px);font-size:14px;font-weight:600}'
	+ '.'
	+ HOST_CLASS
	+ ' .cn-walkthrough__actions .button-vue .button-vue__wrapper{min-height:0;height:100%}'
	+ '.'
	+ HOST_CLASS
	+ ' .cn-walkthrough__actions .button-vue .button-vue__text{font-size:14px;font-weight:600}'
	+ '.'
	+ HOST_CLASS
	+ ' .cn-walkthrough__actions .button-vue--secondary{border:1px solid var(--color-border-maxcontrast)!important;background:var(--color-main-background);color:var(--color-main-text)!important}'
	+ '.'
	+ HOST_CLASS
	+ ' .cn-walkthrough__actions .button-vue--secondary .button-vue__icon{display:none}'
	+ '.'
	+ HOST_CLASS
	+ ' .cn-walkthrough__actions .button-vue--primary{border:0;padding:0 14px}'
	+ '.'
	+ HOST_CLASS
	+ ' .cn-walkthrough .cn-walkthrough__card{box-sizing:border-box;width:340px}'
	+ '.'
	+ HOST_CLASS
	+ ' .cn-walkthrough.'
	+ STEP_CLASS
	+ 'apps .cn-walkthrough__card{width:320px}'
	+ '.'
	+ HOST_CLASS
	+ ' .cn-walkthrough .cn-walkthrough__counter{line-height:1.2}'
	+ '.'
	+ HOST_CLASS
	+ ' .cn-walkthrough .cn-walkthrough__title{font-size:18px;line-height:1.25;margin-bottom:8px}'
	+ '.'
	+ HOST_CLASS
	+ ' .cn-walkthrough .cn-walkthrough__close{width:36px;min-width:36px;height:36px;min-height:36px;padding:0;border:0!important;border-radius:18px}'
	+ '.'
	+ HOST_CLASS
	+ ' .cn-walkthrough .cn-walkthrough__task{align-items:flex-start;font-weight:600;line-height:1.4;color:color-mix(in srgb,var(--color-primary-element) 70%,#000)}'
	+ '.'
	+ HOST_CLASS
	+ ' .cn-walkthrough .cn-walkthrough__task-icon{flex:none;margin-top:2px}'

/** The frame's corner radius: the library's ring radius, the set's large radius. */
export const SPOTLIGHT_RADIUS = 'var(--border-radius-large,8px)'

/** The dimming colour, as the library's dimmer resolves it. */
export const SPOTLIGHT_DIM =
	'var(--cn-dialog-backdrop,var(--color-modal-background,rgba(0,0,0,.45)))'

/**
 * The spotlight: one rounded shape for both the cut-out and the frame. The
 * engine dims a step with four rectangular strips round the target and draws a
 * rounded ring over the same rect, so the strips' square cut-out showed
 * outside the ring at all four corners. Here the strips stay (they still take
 * the clicks that end the tour) but paint nothing; the ring draws the frame
 * (a uniform 2 px border in the primary colour) and the dimming as a second
 * spread shadow, so the cut-out has the ring's own rect and radius and
 * nothing of it shows beyond the frame. A centred step (no target) keeps its
 * full-page dim. Positions come from the engine in physical pixels, so RTL
 * draws the same shape.
 *
 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-apps-menu-has-a-walkthrough-with-one-step-per-feature-req-tqwt-001
 */
export const SPOTLIGHT_CSS =
	'.'
	+ HOST_CLASS
	+ ' .cn-walkthrough__dim:not(.cn-walkthrough__dim--full){background:transparent!important}'
	+ '.'
	+ HOST_CLASS
	+ ' .cn-walkthrough__ring{border:0;border-radius:'
	+ SPOTLIGHT_RADIUS
	+ ';box-shadow:0 0 0 2px var(--color-primary-element,#0082c9),0 0 0 200vmax '
	+ SPOTLIGHT_DIM
	+ '}'

/**
 * The host's own rules. Inside the menu's popover, which is moved with a
 * transform, a fixed overlay is placed against the popover, not the window:
 * the host shifts it back by the popover's offset (`--thematiq-wt-top`,
 * `--thematiq-wt-left`), sizes it to the window and makes it the frame its
 * own fixed parts (dimmer, ring, card) are placed in. With reduced motion the
 * tour draws without transitions.
 */
export const HOST_CSS =
	'.'
	+ HOST_CLASS
	+ '>.cn-walkthrough{inset:auto;top:var(--thematiq-wt-top,0);left:var(--thematiq-wt-left,0);width:100vw;height:100vh;transform:translateZ(0)}'
	+ '.'
	+ REDUCED_MOTION_CLASS
	+ ',.'
	+ REDUCED_MOTION_CLASS
	+ ' *{transition:none!important;animation:none!important}'
	+ '@media (prefers-reduced-motion:reduce){.'
	+ HOST_CLASS
	+ ' *{transition:none!important;animation:none!important}}'
	+ SPOTLIGHT_CSS
	+ ACTIONS_CSS

/**
 * The tour's steps as the data holds them.
 *
 * @return {Array<object>} The steps.
 */
export function tourSteps() {
	const tour = data.walkthrough.tours.find((candidate) => candidate.id === TOUR_ID)
	return tour ? tour.steps : []
}

/**
 * The version core: `major.minor.patch` without a pre-release or build
 * suffix, so a nightly and its release compare equal. Anything that is not a
 * version reads as ''.
 *
 * @param {string} version Such as `1.3.0-unstable.20261201`.
 * @return {string} Such as `1.3.0`, or ''.
 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-a-new-menu-feature-gets-its-own-step-after-an-upgrade-req-tqwt-005
 */
export function versionCore(version) {
	const match = /^\s*v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(String(version || ''))
	if (!match) {
		return ''
	}
	return [match[1], match[2] || '0', match[3] || '0'].join('.')
}

/**
 * The steps a person gets, as the engine composes them: every step up to the
 * installed version, and with a seen version only the steps newer than it,
 * unless the tour is replayed.
 *
 * @param {Array<object>} steps The tour's steps.
 * @param {object} options `{ seen, appVersion, replay }`.
 * @return {Array<object>} The steps to show.
 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-a-new-menu-feature-gets-its-own-step-after-an-upgrade-req-tqwt-005
 */
export function stepsFor(steps, options) {
	const seen = versionCore(options.seen)
	const appVersion = versionCore(options.appVersion) || '0.0.0'
	return steps.filter((step) => {
		const since = versionCore(step.sinceVersion) || '0.0.0'
		if (compareSemver(since, appVersion) > 0) {
			return false
		}
		return (
			options.replay === true || seen === '' || compareSemver(since, seen) > 0
		)
	})
}

/**
 * The stored progress, or null: `{ tourId, stepId, index, immediate? }`.
 *
 * @param {string|object|null} value The stored value.
 * @return {object|null} The progress of this tour.
 */
export function progressOf(value) {
	const progress = parsed(value)
	return progress && progress.tourId === TOUR_ID ? progress : null
}

/**
 * A stored value as an object: JSON text parsed, '' and broken text as null.
 *
 * @param {string|object|null} value The stored value.
 * @return {object|null}
 */
function parsed(value) {
	if (typeof value !== 'string') {
		return value
	}
	try {
		return JSON.parse(value || 'null')
	} catch {
		return null
	}
}

/**
 * Whether a tour is due: never seen, a step newer than the seen version, or
 * progress left part-way.
 *
 * @param {object} state `{ seen, progress, appVersion }`.
 * @return {boolean}
 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-starts-on-the-first-open-of-the-apps-menu-req-tqwt-002
 */
export function isDue(state) {
	const s = state || {}
	if (progressOf(s.progress) !== null) {
		return true
	}
	return (
		stepsFor(tourSteps(), { seen: s.seen, appVersion: s.appVersion }).length > 0
	)
}

/**
 * Translate a step text or label in thematiq's catalogue.
 *
 * @param {string} text The English source.
 * @return {string}
 */
export function translate(text) {
	return t(APP_ID, text)
}

/**
 * The card's labels.
 *
 * @return {object} `nextLabel`, `backLabel`, `finishLabel`, `closeLabel`, `skipLabel`.
 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-apps-menu-has-a-walkthrough-with-one-step-per-feature-req-tqwt-001
 */
export function labels() {
	return {
		nextLabel: t(APP_ID, 'Next'),
		backLabel: t(APP_ID, 'Back'),
		finishLabel: t(APP_ID, 'Done'),
		closeLabel: t(APP_ID, 'Close walkthrough'),
		skipLabel: t(APP_ID, 'Close walkthrough'),
	}
}

/**
 * The engine's own strings (its counter and live region speak in the
 * `nextcloud-vue` catalogue, which a Nextcloud page does not carry), filled
 * from thematiq's catalogue: "Step 1 of 7" reads "Stap 1 van 7" in Dutch.
 *
 * @return {void}
 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-is-accessible-req-tqwt-007
 */
export function registerEngineStrings() {
	const strings = Object.fromEntries(
		['Step {current} of {total}', 'Step {n} of {total}', 'Walkthrough']
			.map((key) => [key, t(APP_ID, key)])
			.filter(([key, value]) => value !== key),
	)
	if (Object.keys(strings).length === 0) {
		return
	}
	try {
		register('nextcloud-vue', strings)
	} catch {
		/* the English source stays */
	}
}

/**
 * Whether the person asked for less motion.
 *
 * @return {boolean}
 */
function reducedMotion() {
	try {
		return (
			typeof window.matchMedia === 'function'
			&& window.matchMedia('(prefers-reduced-motion: reduce)').matches
		)
	} catch {
		return false
	}
}

/**
 * Whether a part is drawn: as the start request says, else whether it is in the page.
 *
 * @param {object} parts The drawn state per part ref, from the start request.
 * @param {string} ref The part's ref.
 * @return {boolean} Whether it is drawn.
 */
function partDrawn(parts, ref) {
	if (typeof parts[ref] === 'boolean') {
		return parts[ref]
	}
	return document.querySelector('[data-walkthrough-id="' + ref + '"]') !== null
}

/**
 * Where a tour resumes: the step left part-way, else the first.
 *
 * @param {Array<object>} steps The due steps.
 * @param {string} stepId The step left part-way, or ''.
 * @return {number} The step's index.
 */
function stepIndex(steps, stepId) {
	return Math.max(
		0,
		steps.findIndex((step) => step.id === stepId),
	)
}

/**
 * The steps due for this person, without optional steps whose part is not drawn.
 *
 * @param {object} state The walkthrough state: `{ seen, appVersion }`.
 * @param {Function} present Whether a part ref is drawn.
 * @return {Array<object>} The steps.
 */
function dueStepsOf(state, present) {
	const steps = stepsFor(tourSteps(), {
		seen: state.seen,
		appVersion: state.appVersion,
	})
	return steps.filter((step) => !step.optional || present(step.target.ref))
}

/**
 * The manifest one run takes: the tour without the optional steps whose part is not drawn.
 *
 * @param {string} appVersion The app version.
 * @param {Function} present Whether a part is drawn, by ref.
 * @return {object} The manifest.
 */
function manifestFor(appVersion, present) {
	const tours = data.walkthrough.tours.map((tour) => ({
		...tour,
		steps: tour.steps.filter(
			(step) => !step.optional || present(step.target.ref),
		),
	}))
	return {
		version: versionCore(appVersion) || '0.0.0',
		walkthrough: { ...data.walkthrough, tours },
	}
}

/**
 * Add the overlay host's stylesheet once.
 *
 * @return {void}
 */
function ensureHostStyle() {
	if (
		document.querySelector('style[data-thematiq-menu-walkthrough-host]') !== null
	) {
		return
	}
	const style = document.createElement('style')
	style.setAttribute('data-thematiq-menu-walkthrough-host', '')
	style.textContent = HOST_CSS
	document.head.appendChild(style)
}

/**
 * Create the overlay's host element in the page.
 *
 * @return {HTMLElement} The host.
 */
function createHost() {
	const element = document.createElement('div')
	element.className = HOST_CLASS + ' cn-look-board'
	document.body.appendChild(element)
	return element
}

/**
 * Keep the overlay over the window while it sits in a moved container.
 *
 * @param {object} ctx The walkthrough's shared state.
 * @param {Function} again The callback for the next animation frame.
 * @return {void}
 */
function followWindow(ctx, again) {
	const parent = ctx.host.parentElement
	const box =
		parent && parent !== document.body
			? parent.getBoundingClientRect()
			: { top: 0, left: 0 }
	ctx.host.style.setProperty('--thematiq-wt-top', -box.top + 'px')
	ctx.host.style.setProperty('--thematiq-wt-left', -box.left + 'px')
	ctx.frame = ctx.wt.running.value ? window.requestAnimationFrame(again) : null
}

/**
 * Record the seen version, clear the progress and call the run's end callback.
 *
 * @param {object} ctx The walkthrough's shared state.
 * @return {void}
 */
function finishRun(ctx) {
	const version = versionCore(ctx.state.appVersion)
	ctx.state.seen = version
	ctx.state.progress = ''
	persistWalkthroughSeenVersion(APP_ID, SEEN_KEY, version, ctx.io)
	persistWalkthroughProgress(APP_ID, SEEN_KEY, null, ctx.io)
	if (typeof ctx.onEnd === 'function') {
		const done = ctx.onEnd
		ctx.onEnd = null
		done()
	}
}

/**
 * Store where a running tour is, so a later start resumes there.
 *
 * @param {object} ctx The walkthrough's shared state.
 * @param {object} where `{ tourId, stepId, index }` from the engine.
 * @return {void}
 */
function recordProgress(ctx, where) {
	if (!ctx.wt || !ctx.wt.running.value) {
		return
	}
	const progress = {
		tourId: where.tourId,
		stepId: where.stepId,
		index: where.index,
		version: versionCore(ctx.state.appVersion),
	}
	ctx.state.progress = JSON.stringify(progress)
	persistWalkthroughProgress(APP_ID, SEEN_KEY, progress, ctx.io)
}

/**
 * The engine's completion, pause and progress handlers over the shared state.
 *
 * @param {object} ctx The walkthrough's shared state.
 * @return {object} `{ onComplete, onPause, onProgress }`.
 */
function walkthroughHandlers(ctx) {
	return {
		onComplete: () => finishRun(ctx),
		onPause: () => {
			if (ctx.wt) {
				ctx.wt.dismiss()
			}
			finishRun(ctx)
		},
		onProgress: (where) => recordProgress(ctx, where),
	}
}

/**
 * The shared state of one page's walkthrough controller.
 *
 * @param {object} options `{ http, storage, present }`, as createMenuWalkthrough takes them.
 * @return {object} The state: engine, overlay app, person state, host and the drawn-part test.
 */
function walkthroughState(options) {
	const ctx = {
		io: { http: options.http, storage: options.storage },
		wt: null,
		app: null,
		state: { seen: '', progress: '', appVersion: '' },
		onEnd: null,
		host: null,
		frame: null,
		parts: {},
	}
	ctx.present = drawnTest(options, ctx)
	return ctx
}

/**
 * Whether a part is drawn: the caller's test, else a look in the page and the start request's parts.
 *
 * @param {object} options `{ present }`, as createMenuWalkthrough takes it.
 * @param {object} ctx The walkthrough's shared state.
 * @return {Function} `present(ref)`.
 */
function drawnTest(options, ctx) {
	return typeof options.present === 'function'
		? options.present
		: (ref) => partDrawn(ctx.parts, ref)
}

/**
 * Drop the previous run's overlay and name the next run's engine.
 *
 * @param {object} ctx The walkthrough's state.
 * @return {string} The engine id.
 */
function nextEngineId(ctx) {
	if (ctx.app !== null) {
		ctx.app.unmount()
		ctx.app = null
	}
	runs++
	return APP_ID + '-' + TOUR_ID + '-' + runs
}

/**
 * The overlay's classes: reduced motion and the current step.
 *
 * @param {object} ctx The walkthrough's state.
 * @return {Array<string>} The classes.
 */
function overlayClasses(ctx) {
	return [
		reducedMotion() ? REDUCED_MOTION_CLASS : '',
		ctx.wt && ctx.wt.currentStep.value
			? STEP_CLASS + ctx.wt.currentStep.value.id
			: '',
	]
}

/**
 * The overlay over one run's engine, with the page's labels and handlers.
 *
 * @param {object} ctx The walkthrough's state.
 * @param {object} handlers The engine's event handlers.
 * @param {string} engineId The engine's id.
 * @param {object} manifest The manifest the engine runs.
 * @return {object} The vnode.
 */
function overlayVnode(ctx, handlers, engineId, manifest) {
	return h(CnWalkthrough, {
		appId: engineId,
		manifest,
		seenVersion: versionCore(ctx.state.seen),
		autoStart: false,
		look: 'board',
		zIndex: 100000,
		translate,
		class: overlayClasses(ctx),
		...labels(),
		...handlers,
	})
}

/**
 * Mount a fresh engine for one run, over the steps whose part is drawn
 * now: an optional step whose part is absent is left out, so the counter
 * counts only the steps shown. The engine keeps one machine per app id for
 * the page, so every run takes its own.
 *
 * @param {object} ctx The walkthrough's state.
 * @param {object} handlers The engine's event handlers.
 * @return {void}
 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-apps-menu-has-a-walkthrough-with-one-step-per-feature-req-tqwt-001
 */
function mountEngine(ctx, handlers) {
	const engineId = nextEngineId(ctx)
	const manifest = manifestFor(ctx.state.appVersion, ctx.present)
	ctx.wt = useWalkthrough(engineId, manifest, {
		appVersion: manifest.version,
		seenVersion: versionCore(ctx.state.seen),
	})
	ensureHostStyle()
	ctx.host = ctx.host || createHost()
	ctx.app = createApp({ render: () => overlayVnode(ctx, handlers, engineId, manifest) })
	ctx.app.mount(ctx.host)
}

/**
 * Take a start request's options.
 *
 * @param {object} ctx The walkthrough's state.
 * @param {object} request The request.
 * @return {void}
 */
function takeRequest(ctx, request) {
	ctx.state = { ...ctx.state, ...(request.state || {}) }
	ctx.onEnd = typeof request.onEnd === 'function' ? request.onEnd : null
	ctx.parts = { ...(request.parts || {}) }
}

/**
 * Put the overlay in its container and keep it over the window.
 *
 * @param {object} ctx The walkthrough's state.
 * @param {Function} follow Keeps the overlay over the window.
 * @param {Element|undefined} container Where the overlay goes.
 * @return {void}
 */
function placeOverlay(ctx, follow, container) {
	const target = container && container.appendChild ? container : document.body
	if (ctx.host.parentElement !== target) {
		target.appendChild(ctx.host)
	}
	if (ctx.frame === null) {
		follow()
	}
}

/**
 * Run the due steps, at the step left part-way when there is one.
 *
 * @param {object} ctx The walkthrough's state.
 * @return {void}
 */
function runDueSteps(ctx) {
	const steps = dueStepsOf(ctx.state, ctx.present)
	const progress = progressOf(ctx.state.progress)
	const stepId = progress ? progress.stepId : ''
	if (steps.length === 0) {
		// Progress left over from a tour the person has seen since.
		ctx.wt.resumeAt(TOUR_ID, stepId)
		return
	}
	ctx.wt.start(TOUR_ID, stepIndex(steps, stepId))
}

/**
 * Whether a tour is running.
 *
 * @param {object} ctx The walkthrough's state.
 * @return {boolean} Whether one runs.
 */
function isRunning(ctx) {
	return !!(ctx.wt && ctx.wt.running.value)
}

/**
 * Mount the overlay and run the tour: from the start on a replay, else the due steps.
 *
 * @param {object} ctx The walkthrough's state.
 * @param {object} handlers The engine's event handlers.
 * @param {boolean} replay Whether this is a replay.
 * @return {void}
 */
function runTour(ctx, handlers, replay) {
	mountEngine(ctx, handlers)
	if (replay) {
		ctx.wt.restart(TOUR_ID)
	} else {
		runDueSteps(ctx)
	}
}

/**
 * Start the tour.
 *
 * @param {object} ctx The walkthrough's state.
 * @param {object} handlers The engine's event handlers.
 * @param {Function} follow Keeps the overlay over the window.
 * @param {object} request `{ mode: 'auto'|'replay', state, container, parts, onEnd }`:
 *                         `container` is where the overlay goes, the menu's popover;
 *                         `parts` says for a part's ref whether it is drawn, where the page
 *                         cannot tell yet.
 * @return {boolean} Whether a tour runs.
 */
function startTour(ctx, handlers, follow, request) {
	if (isRunning(ctx)) {
		return true
	}
	takeRequest(ctx, request)
	const replay = request.mode === 'replay'
	if (!replay && !isDue(ctx.state)) {
		return false
	}
	runTour(ctx, handlers, replay)
	placeOverlay(ctx, follow, request.container)
	return true
}

/**
 * Close the running tour as the close button does.
 *
 * @param {object} ctx The walkthrough's state.
 * @param {object} handlers The engine's event handlers.
 * @return {boolean} Whether a tour was running.
 */
function closeTour(ctx, handlers) {
	if (!isRunning(ctx)) {
		return false
	}
	ctx.wt.pause()
	handlers.onPause()
	return true
}

/**
 * The id of the step on show, or an empty string.
 *
 * @param {object} ctx The walkthrough's state.
 * @return {string} The step id.
 */
function currentStepId(ctx) {
	return ctx.wt && ctx.wt.currentStep.value ? ctx.wt.currentStep.value.id : ''
}

/**
 * The walkthrough controller for this page. One per page: the engine keeps
 * one machine per app id.
 *
 * @param {object} [options] `{ http, storage }`, the engine's injection points, and
 *                           `present(ref)`, whether a part is drawn (default: in the page).
 * @return {object} `{ start, close, isRunning, currentStepId }`.
 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-finishing-or-closing-records-the-seen-version-req-tqwt-004
 */
export function createMenuWalkthrough(options = {}) {
	const ctx = walkthroughState(options)
	const follow = () => followWindow(ctx, follow)
	const handlers = walkthroughHandlers(ctx)
	return {
		start: (request = {}) => startTour(ctx, handlers, follow, request),
		close: () => closeTour(ctx, handlers),
		isRunning: () => isRunning(ctx),
		currentStepId: () => currentStepId(ctx),
	}
}

if (typeof window !== 'undefined' && !window.thematiqMenuWalkthrough) {
	registerEngineStrings()
	window.thematiqMenuWalkthrough = createMenuWalkthrough()
	window.dispatchEvent(new CustomEvent('thematiq:menu-walkthrough-ready'))
}
