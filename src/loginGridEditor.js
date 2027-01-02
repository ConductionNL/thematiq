/**
 * The login page's widget grid editor (change login-widget-grid, 9c), in thematiq's admin settings.
 *
 * Per token set: place and size the public login widgets on nextcloud-vue's CnWidgetGrid in its
 * editable mode (GridStack, as launchpad edits its dashboards), add, configure and remove them,
 * choose the form's side, then save the administrator's grid (`PUT
 * /apps/thematiq/settings/login-grid/{set}`) or reset to the set's own (`DELETE`). The server runs
 * the page's checks and names every field it refuses; the editor shows those next to the widget.
 * Every text is written in Dutch and English (a language map), as the sets write their login copy.
 *
 * templates/settings/admin.php mounts it on `#thematiq-login-grid-editor` when the bundle is built.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

import { translate as t } from '@nextcloud/l10n'
import { createApp, h, reactive } from 'vue'
import CnWidgetGrid from '@conduction/nextcloud-vue/dist/esm/components/CnWidgetGrid/CnWidgetGrid.vue.js'
import 'gridstack/dist/gridstack.min.css'
import './loginGridEditor.css'
import { LOGIN_WIDGETS } from './loginGrid/widgets.js'

export const APP_ID = 'thematiq'
export const LANGUAGES = ['nl', 'en']

/**
 * The fields of each widget type: `i18n` texts are written per language, `list` holds rows.
 *
 * @return {object} The fields, by type.
 */
export function fieldsByType() {
	return {
		'login-text': textFields(),
		'login-notice': noticeFields(),
		'login-links': linksFields(),
		'login-image': imageFields(),
		'login-contact': contactFields(),
		'login-figures': figuresFields(),
		'login-feature': featureFields(),
	}
}

function textFields() {
	return [
		{ key: 'title', label: t(APP_ID, 'Title'), i18n: true },
		{
			key: 'markdown',
			label: t(APP_ID, 'Text (markdown)'),
			i18n: true,
			multiline: true,
		},
		{ key: 'expires', label: t(APP_ID, 'Shown until'), input: 'date' },
	]
}

function noticeLevelField() {
	return {
		key: 'level',
		label: t(APP_ID, 'Kind'),
		options: [
			['info', t(APP_ID, 'Information')],
			['warning', t(APP_ID, 'Warning')],
			['error', t(APP_ID, 'Outage')],
		],
	}
}

function noticeFields() {
	return [
		noticeLevelField(),
		{ key: 'title', label: t(APP_ID, 'Title'), i18n: true },
		{ key: 'text', label: t(APP_ID, 'Text'), i18n: true, multiline: true },
		{ key: 'from', label: t(APP_ID, 'Shown from'), input: 'date' },
		{ key: 'until', label: t(APP_ID, 'Shown until'), input: 'date' },
	]
}

function linksFields() {
	return [
		{ key: 'title', label: t(APP_ID, 'Title'), i18n: true },
		{
			key: 'links',
			label: t(APP_ID, 'Links'),
			list: [
				{ key: 'label', label: t(APP_ID, 'Label'), i18n: true },
				{ key: 'url', label: t(APP_ID, 'Web address') },
			],
		},
	]
}

function imageFields() {
	return [
		{ key: 'src', label: t(APP_ID, 'Image address') },
		{ key: 'alt', label: t(APP_ID, 'Alternative text'), i18n: true },
		{ key: 'link', label: t(APP_ID, 'Link address') },
	]
}

function hoursField() {
	return {
		key: 'hours',
		label: t(APP_ID, 'Opening hours'),
		list: [
			{ key: 'days', label: t(APP_ID, 'Days'), i18n: true },
			{ key: 'time', label: t(APP_ID, 'Hours') },
		],
	}
}

function contactFields() {
	return [
		{ key: 'title', label: t(APP_ID, 'Title'), i18n: true },
		hoursField(),
		{ key: 'phone', label: t(APP_ID, 'Phone') },
		{ key: 'email', label: t(APP_ID, 'Email') },
		{ key: 'address', label: t(APP_ID, 'Address'), i18n: true },
	]
}

function figuresFields() {
	return [
		{
			key: 'figures',
			label: t(APP_ID, 'Figures'),
			list: [
				{ key: 'label', label: t(APP_ID, 'Label'), i18n: true },
				{ key: 'value', label: t(APP_ID, 'Figure'), i18n: true },
				{ key: 'caption', label: t(APP_ID, 'Caption'), i18n: true },
			],
		},
	]
}

function featureFields() {
	return [
		{ key: 'eyebrow', label: t(APP_ID, 'Eyebrow'), i18n: true },
		{ key: 'title', label: t(APP_ID, 'Title'), i18n: true },
		{ key: 'text', label: t(APP_ID, 'Text'), i18n: true, multiline: true },
	]
}

/**
 * The names of the widget types, for the add menu.
 *
 * @return {object} The names, by type.
 */
export function typeNames() {
	return {
		'login-text': t(APP_ID, 'Text or news'),
		'login-notice': t(APP_ID, 'Notice or outage'),
		'login-links': t(APP_ID, 'Links'),
		'login-image': t(APP_ID, 'Image'),
		'login-contact': t(APP_ID, 'Opening hours and contact'),
		'login-figures': t(APP_ID, 'Figures'),
		'login-feature': t(APP_ID, 'Feature block'),
	}
}

/**
 * A value in one language: a plain string is every language's.
 *
 * @param {*} value A string or a language map.
 * @param {string} language The language.
 * @return {string} The text.
 */
export function inLanguage(value, language) {
	if (typeof value === 'string') {
		return value
	}
	return value && typeof value === 'object' && typeof value[language] === 'string'
		? value[language]
		: ''
}

/**
 * A copy of a language map with one language set.
 *
 * @param {*} value The current value.
 * @param {string} language The language.
 * @param {string} text The text.
 * @return {object} The map.
 */
export function withLanguage(value, language, text) {
	const map = {}
	for (const code of LANGUAGES) {
		map[code] = inLanguage(value, code)
	}
	map[language] = text
	return map
}

/**
 * The props a widget's preview gets: every text in one language.
 *
 * @param {object} props The stored props.
 * @param {string} language The language.
 * @return {object} The props.
 */
export function previewProps(props, language) {
	const out = {}
	for (const [key, value] of Object.entries(props || {})) {
		if (Array.isArray(value)) {
			out[key] = value.map((row) => previewProps(row, language))
		} else {
			out[key] =
				typeof value === 'string' || (value && typeof value === 'object')
					? inLanguage(value, language)
					: value
		}
	}
	return out
}

/**
 * The first id of a type that no widget has: the type's name, a dash and a number.
 *
 * @param {string} type The type.
 * @param {Array<object>} widgets The widgets so far.
 * @return {string} The id.
 */
function freeId(type, widgets) {
	const name = type.replace(/^login-/, '')
	let n = 1
	while (widgets.some((w) => w.id === name + '-' + n)) {
		n++
	}
	return name + '-' + n
}

/**
 * A new widget of a type, on the first free row.
 *
 * @param {string} type The type.
 * @param {Array<object>} widgets The widgets so far.
 * @return {object} The widget.
 */
export function newWidget(type, widgets) {
	const row = widgets.reduce(
		(max, w) => Math.max(max, (w.gridY || 0) + (w.gridHeight || 1)),
		0,
	)
	return {
		id: freeId(type, widgets),
		widgetKey: type,
		gridX: 0,
		gridY: row,
		gridWidth: 12,
		gridHeight: 1,
		props: {},
	}
}

/**
 * The address of one of this app's routes.
 *
 * @param {string} path The path under /apps/thematiq.
 * @return {string} The URL.
 */
function url(path) {
	return window.OC && typeof window.OC.generateUrl === 'function'
		? window.OC.generateUrl('/apps/thematiq' + path)
		: '/index.php/apps/thematiq' + path
}

/**
 * A JSON request to this app.
 *
 * @param {string} method The method.
 * @param {string} path The path.
 * @param {object} [body] The body.
 * @return {Promise<{status: number, data: object}>} The answer.
 */
async function request(method, path, body) {
	const response = await fetch(url(path), {
		method,
		headers: {
			'Content-Type': 'application/json',
			requesttoken: (window.OC && window.OC.requestToken) || '',
		},
		body: body === undefined ? undefined : JSON.stringify(body),
	})
	return { status: response.status, data: await jsonBody(response) }
}

/**
 * The JSON body of an answer, or an empty object when it has none.
 *
 * @param {Response} response The answer.
 * @return {Promise<object>} The body.
 */
async function jsonBody(response) {
	try {
		return await response.json()
	} catch (e) {
		return {}
	}
}

/**
 * The settings path of one set's login grid.
 *
 * @param {string} id The set id.
 * @return {string} The path.
 */
function gridPath(id) {
	return '/settings/login-grid/' + encodeURIComponent(id)
}

/**
 * The grid a load answered: the override, else the default, else an empty grid.
 *
 * @param {number} status The answer's status.
 * @param {object} data The answer's body.
 * @return {object} The grid.
 */
function loadedGrid(status, data) {
	if (status !== 200) {
		return { widgets: [] }
	}
	return data.override || data.default || { widgets: [] }
}

/**
 * The message after a save.
 *
 * @param {number} status The answer's status.
 * @return {string} The message.
 */
function saveMessage(status) {
	return status === 200
		? t(APP_ID, 'Saved. The login page shows it from the next visit.')
		: t(APP_ID, 'Not saved. Check the marked fields.')
}

/**
 * The editor's state before anything is loaded.
 *
 * @param {string} activeSet The set to open with.
 * @return {object} The state.
 */
function initialState(activeSet) {
	return {
		sets: [],
		tokenSet: activeSet,
		formSide: 'start',
		widgets: [],
		hasOverride: false,
		errors: [],
		message: '',
		busy: false,
		language: 'nl',
		revision: 0,
	}
}

/**
 * The editor's state and actions.
 *
 * @param {string} activeSet The set to open with.
 * @return {object} The state.
 */
export function createEditor(activeSet) {
	const state = reactive(initialState(activeSet))

	state.load = async (id) => {
		state.tokenSet = id
		state.errors = []
		state.message = ''
		const { status, data } = await request('GET', gridPath(id))
		const grid = loadedGrid(status, data)
		state.hasOverride = status === 200 && data.override !== null
		state.formSide = grid.formSide === 'end' ? 'end' : 'start'
		state.widgets = JSON.parse(JSON.stringify(grid.widgets || []))
		state.revision++
	}

	state.save = async () => {
		state.busy = true
		const { status, data } = await request('PUT', gridPath(state.tokenSet), {
			grid: { formSide: state.formSide, widgets: state.widgets },
		})
		state.busy = false
		state.errors =
			status === 400 && Array.isArray(data.errors) ? data.errors : []
		state.hasOverride = status === 200 || state.hasOverride
		state.message = saveMessage(status)
	}

	state.reset = async () => {
		state.busy = true
		await request('DELETE', gridPath(state.tokenSet))
		state.busy = false
		await state.load(state.tokenSet)
		state.message = t(APP_ID, "The set's own login page is back.")
	}

	state.add = (type) => {
		state.widgets.push(newWidget(type, state.widgets))
		state.revision++
	}

	state.remove = (index) => {
		state.widgets.splice(index, 1)
		state.revision++
	}

	state.onLayout = (placed) => {
		for (const entry of placed) {
			const widget = state.widgets.find((w) => w.id === entry.id)
			if (widget) {
				Object.assign(widget, {
					gridX: entry.gridX,
					gridY: entry.gridY,
					gridWidth: entry.gridWidth,
					gridHeight: entry.gridHeight,
				})
			}
		}
	}

	state.errorsFor = (index) =>
		state.errors.filter(
			(e) =>
				e.path === 'widgets[' + index + ']'
				|| e.path.startsWith('widgets[' + index + '].'),
		)

	return state
}

/**
 * One text field, per language when it is translatable.
 *
 * @param {object} field The field.
 * @param {object} holder The object that holds the value.
 * @param {string} id A unique id prefix.
 * @return {object} The vnode.
 */
function optionSelect(field, slot) {
	const { holder, id } = slot
	return h(
		'select',
		{
			id,
			value: holder[field.key] || field.options[0][0],
			onChange: (e) => {
				holder[field.key] = e.target.value
			},
		},
		field.options.map(([value, label]) => h('option', { value }, label)),
	)
}

function languageInput(field, slot) {
	const { holder, id, tag, language } = slot
	return h('label', { class: 'thematiq-login-editor__language' }, [
		h('span', language.toUpperCase()),
		h(tag, {
			id: id + '-' + language,
			lang: language,
			value: inLanguage(holder[field.key], language),
			onInput: (e) => {
				holder[field.key] = withLanguage(
					holder[field.key],
					language,
					e.target.value,
				)
			},
		}),
	])
}

function languageInputs(field, slot) {
	return h(
		'div',
		{ class: 'thematiq-login-editor__languages' },
		LANGUAGES.map((language) => languageInput(field, { ...slot, language })),
	)
}

function fieldInput(field, holder, id) {
	const tag = field.multiline ? 'textarea' : 'input'
	if (field.options) {
		return optionSelect(field, { holder, id })
	}
	if (field.i18n) {
		return languageInputs(field, { holder, id, tag })
	}
	return h(tag, {
		id,
		type: field.input || 'text',
		value: holder[field.key] || '',
		onInput: (e) => {
			holder[field.key] = e.target.value
		},
	})
}

/**
 * A translated field: a group that spans both columns of the form.
 *
 * @param {object} field The field.
 * @param {object} slot Where the value lives.
 * @param {object} slot.holder The object that holds the value.
 * @param {string} slot.id A unique id prefix.
 * @return {object} The vnode.
 */
function translatedField(field, { holder, id }) {
	return h(
		'div',
		{
			class: 'thematiq-login-editor__field thematiq-login-editor__wide',
			role: 'group',
			'aria-labelledby': id + '-label',
		},
		[
			h('span', { id: id + '-label' }, field.label),
			fieldInput(field, holder, id),
		],
	)
}

/**
 * The rows a list field holds, started as an empty list when it has none.
 *
 * @param {object} props The widget's props.
 * @param {string} key The field's key.
 * @return {Array<object>} The rows.
 */
function rowsOf(props, key) {
	if (!Array.isArray(props[key])) {
		props[key] = []
	}
	return props[key]
}

/**
 * A field with its name. A translated field is a group of one labelled field per language, which
 * spans both columns of the form.
 *
 * @param {object} field The field.
 * @param {object} holder The object that holds the value.
 * @param {string} id A unique id prefix.
 * @return {object} The vnode.
 */
function labelledField(field, holder, id) {
	if (field.i18n) {
		return translatedField(field, { holder, id })
	}
	return h('label', { class: 'thematiq-login-editor__field', for: id }, [
		h('span', field.label),
		fieldInput(field, holder, id),
	])
}

/**
 * The form of one widget.
 *
 * @param {object} state The editor.
 * @param {object} widget The widget.
 * @param {number} index Its position.
 * @return {object} The vnode.
 */
function listField(field, ctx) {
	const { props, base } = ctx
	const rows = rowsOf(props, field.key)
	return h(
		'div',
		{ class: 'thematiq-login-editor__list thematiq-login-editor__wide' },
		[
			h('span', { class: 'thematiq-login-editor__label' }, field.label),
			...rows.map((row, r) => listRow(field, { rows, base, r })),
			plainButton(t(APP_ID, 'Add row'), () => rows.push({})),
		],
	)
}

/**
 * A plain button.
 *
 * @param {string} label The label.
 * @param {Function} onClick Called on a click.
 * @return {object} The vnode.
 */
function plainButton(label, onClick) {
	return h('button', { type: 'button', class: 'button', onClick }, label)
}

function listRow(field, ctx) {
	const { rows, base, r } = ctx
	const prefix = base + '-' + field.key + '-' + r + '-'
	return h('div', { class: 'thematiq-login-editor__row' }, [
		...field.list.map((sub) => labelledField(sub, rows[r], prefix + sub.key)),
		plainButton(t(APP_ID, 'Remove row'), () => rows.splice(r, 1)),
	])
}

function widgetErrors(errors) {
	if (errors.length === 0) {
		return null
	}
	return h(
		'ul',
		{
			class: 'thematiq-login-editor__errors thematiq-login-editor__wide',
			role: 'alert',
		},
		errors.map((e) => h('li', e.path + ': ' + e.reason)),
	)
}

function widgetForm(state, widget, index) {
	widget.props = widget.props || {}
	const errors = state.errorsFor(index)
	return h('fieldset', { class: widgetClass(errors) }, [
		h('legend', typeNames()[widget.widgetKey] || widget.widgetKey),
		...widgetFields(widget, 'thematiq-login-editor-' + index),
		widgetErrors(errors),
		removeButton(() => state.remove(index)),
	])
}

/**
 * The class of a widget's form: marked when the widget has errors.
 *
 * @param {Array<object>} errors The widget's errors.
 * @return {Array} The class list.
 */
function widgetClass(errors) {
	return [
		'thematiq-login-editor__widget',
		{ 'thematiq-login-editor__widget--error': errors.length > 0 },
	]
}

/**
 * The fields of a widget's form, by its type.
 *
 * @param {object} widget The widget.
 * @param {string} base The id prefix of the widget's form.
 * @return {Array<object>} The vnodes.
 */
function widgetFields(widget, base) {
	const fields = fieldsByType()[widget.widgetKey] || []
	return fields.map((field) => formField(field, { props: widget.props, base }))
}

/**
 * One field of a widget form: a list of rows or a single labelled field.
 *
 * @param {object} field The field.
 * @param {object} form The widget's form.
 * @param {object} form.props The widget's props.
 * @param {string} form.base The id prefix of the widget's form.
 * @return {object} The vnode.
 */
function formField(field, { props, base }) {
	if (field.list) {
		return listField(field, { props, base })
	}
	return labelledField(field, props, base + '-' + field.key)
}

/**
 * The button that removes a widget.
 *
 * @param {Function} onRemove Called on a click.
 * @return {object} The vnode.
 */
function removeButton(onRemove) {
	return h(
		'button',
		{
			type: 'button',
			class: 'button thematiq-login-editor__remove',
			onClick: onRemove,
		},
		t(APP_ID, 'Remove widget'),
	)
}

/**
 * A widget in the preview, with a placeholder after it. A widget without content renders nothing,
 * so the placeholder is then the first element and the stylesheet shows it; otherwise it is hidden.
 *
 * @param {object} component The widget's component.
 * @param {string} name The widget type's name.
 * @return {object} The component.
 */
export function previewComponent(component, name) {
	return {
		name: 'ThematiqLoginWidgetPreview',
		inheritAttrs: false,
		render() {
			return h('div', { class: 'thematiq-login-editor__preview' }, [
				h(component, this.$attrs),
				h('p', { class: 'thematiq-login-editor__placeholder' }, [
					h('strong', name),
					h(
						'span',
						t(APP_ID, 'Nothing to show yet. Fill in its fields below.'),
					),
				]),
			])
		},
	}
}

/**
 * The widgets as the preview grid draws them, in the preview language.
 *
 * @param {object} state The editor.
 * @return {Array<object>} The widgets.
 */
function previewWidgets(state) {
	return state.widgets.map((w) => ({
		id: w.id,
		widgetKey: w.widgetKey,
		gridX: w.gridX,
		gridY: w.gridY,
		gridWidth: w.gridWidth,
		gridHeight: w.gridHeight,
		props: previewProps(w.props, state.language),
	}))
}

/**
 * The bar above the preview: theme, login form side and preview language.
 *
 * @param {object} state The editor.
 * @return {object} The vnode.
 */
function barSelect(label, select) {
	return h('label', [h('span', label), select])
}

function editorBar(state) {
	return h('div', { class: 'thematiq-login-editor__bar' }, [
		barSelect(t(APP_ID, 'Theme'), themeSelect(state)),
		barSelect(t(APP_ID, 'Login form'), formSideSelect(state)),
		barSelect(t(APP_ID, 'Preview language'), languageSelect(state)),
	])
}

/**
 * The select that loads another theme's grid.
 *
 * @param {object} state The editor.
 * @return {object} The vnode.
 */
function themeSelect(state) {
	return h(
		'select',
		{ value: state.tokenSet, onChange: (e) => state.load(e.target.value) },
		state.sets.map((set) => h('option', { value: set.id }, set.name)),
	)
}

/**
 * The select that puts the login form on the left or the right.
 *
 * @param {object} state The editor.
 * @return {object} The vnode.
 */
function formSideSelect(state) {
	return h(
		'select',
		{
			value: state.formSide,
			onChange: (e) => {
				state.formSide = e.target.value
			},
		},
		[
			h('option', { value: 'start' }, t(APP_ID, 'Left side')),
			h('option', { value: 'end' }, t(APP_ID, 'Right side')),
		],
	)
}

/**
 * The select for the language the preview is shown in.
 *
 * @param {object} state The editor.
 * @return {object} The vnode.
 */
function languageSelect(state) {
	return h(
		'select',
		{
			value: state.language,
			onChange: (e) => {
				state.language = e.target.value
			},
		},
		LANGUAGES.map((code) => h('option', { value: code }, code.toUpperCase())),
	)
}

/**
 * The preview grid the widgets are dragged and resized on.
 *
 * @param {object} state The editor.
 * @param {object} registry The preview component per widget type.
 * @return {object} The vnode.
 */
function editorStage(state, registry) {
	return h('div', { class: 'thematiq-login-editor__stage thematiq-login-grid' }, [
		h(CnWidgetGrid, {
			key: state.tokenSet + '-' + state.revision,
			widgets: previewWidgets(state),
			slotName: 'body',
			columns: 12,
			editable: true,
			registry,
			onLayoutChange: state.onLayout,
		}),
	])
}

/**
 * The row that adds a widget of the picked type.
 *
 * @param {object} state The editor.
 * @param {object} picked Holds the picked type.
 * @return {object} The vnode.
 */
function editorAddRow(state, picked) {
	return h('div', { class: 'thematiq-login-editor__add' }, [
		widgetTypeSelect(picked),
		plainButton(t(APP_ID, 'Add widget'), () => state.add(picked.type)),
	])
}

/**
 * The select that picks the type of the widget to add.
 *
 * @param {object} picked Holds the picked type.
 * @return {object} The vnode.
 */
function widgetTypeSelect(picked) {
	return h(
		'select',
		{
			'aria-label': t(APP_ID, 'Widget to add'),
			onChange: (e) => {
				picked.type = e.target.value
			},
		},
		Object.entries(typeNames()).map(([key, name]) =>
			h('option', { value: key }, name),
		),
	)
}

/**
 * Save, reset and the status message.
 *
 * @param {object} state The editor.
 * @return {object} The vnode.
 */
function actionButton(label, props) {
	const { extraClass = '', ...rest } = props
	return h(
		'button',
		{ type: 'button', class: ('button ' + extraClass).trim(), ...rest },
		label,
	)
}

function editorActions(state) {
	return h('div', { class: 'thematiq-login-editor__actions' }, [
		actionButton(t(APP_ID, 'Save'), {
			disabled: state.busy,
			onClick: () => state.save(),
			extraClass: 'primary',
		}),
		state.hasOverride ? resetButton(state) : null,
		h(
			'span',
			{ class: 'thematiq-login-editor__message', role: 'status' },
			state.message,
		),
	])
}

/**
 * The button that drops the edited grid and goes back to the theme's own.
 *
 * @param {object} state The editor.
 * @return {object} The vnode.
 */
function resetButton(state) {
	return actionButton(t(APP_ID, "Reset to the theme's own"), {
		disabled: state.busy,
		onClick: () => state.reset(),
	})
}

/**
 * The hint above the preview.
 *
 * @return {object} The vnode.
 */
function editorHint() {
	return h(
		'p',
		{ class: 'settings-hint' },
		t(
			APP_ID,
			'The login form always stays on the page. Drag and resize the widgets in the panel beside it.',
		),
	)
}

/**
 * The editor component.
 *
 * @param {object} state The editor.
 * @return {object} The component.
 */
export function editorComponent(state) {
	const names = typeNames()
	const registry = Object.fromEntries(
		Object.entries(LOGIN_WIDGETS).map(([key, entry]) => [
			key,
			previewComponent(entry.component, names[key] || key),
		]),
	)
	const picked = { type: 'login-text' }
	return {
		name: 'ThematiqLoginGridEditor',
		render() {
			return h('div', { class: 'thematiq-login-editor' }, [
				editorBar(state),
				editorHint(),
				editorStage(state, registry),
				editorAddRow(state, picked),
				...state.widgets.map((widget, index) =>
					widgetForm(state, widget, index),
				),
				editorActions(state),
			])
		},
	}
}

/**
 * The set the editor opens on. It comes over the initial-state channel (ADR-004),
 * published by the admin page as `currentTokenSet`.
 *
 * @return {string} The token set id, or '' when none is published.
 */
function currentTokenSet() {
	const initialState = window.OCP?.InitialState
	return initialState
		? initialState.loadState('thematiq', 'currentTokenSet', '')
		: ''
}

/**
 * Wait until the Layout panel that holds the editor opens; its reads wait for that.
 *
 * @param {HTMLElement} el The editor element.
 * @return {Promise<void>} Resolves once shown, or at once without the hook.
 */
async function whenShown(el) {
	if (typeof window.ThematiqWhenShown === 'function') {
		await new Promise((resolve) => window.ThematiqWhenShown(el, resolve))
	}
}

/**
 * The token sets the editor can pick from.
 *
 * @return {Promise<Array<{id: string, name: string}>>} The sets, empty on failure.
 */
async function fetchSets() {
	const { status, data } = await request('GET', '/api/token-sets')
	if (status !== 200 || !Array.isArray(data.tokenSets)) {
		return []
	}
	return data.tokenSets.map((s) => ({ id: s.id, name: s.name }))
}

/**
 * Mount the editor on its element, when the page has one.
 *
 * @return {object|null} The app.
 */
export async function mountEditor() {
	const el = document.getElementById('thematiq-login-grid-editor')
	if (el === null) {
		return null
	}
	const state = createEditor(currentTokenSet())
	const app = createApp(editorComponent(state))
	app.mount(el)
	await whenShown(el)
	await openFirstSet(state)
	return app
}

/**
 * Read the sets and open the editor's set, or the first one when it has none.
 *
 * @param {object} state The editor.
 * @return {Promise<void>}
 */
async function openFirstSet(state) {
	state.sets = await fetchSets()
	if (state.tokenSet === '' && state.sets.length > 0) {
		state.tokenSet = state.sets[0].id
	}
	if (state.tokenSet !== '') {
		await state.load(state.tokenSet)
	}
}

if (typeof window !== 'undefined' && !window.__THEMATIQ_LOGIN_GRID_EDITOR_TEST__) {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', mountEditor)
	} else {
		mountEditor()
	}
}
