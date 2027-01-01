/**
 * The playground's code fields as code editors.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * The editor is CnJsonViewer from @conduction/nextcloud-vue, the CodeMirror
 * editor the other Conduction apps use, mounted over a text area that stays in
 * the page: the text area keeps its id, its label and its value, and every edit
 * is written back to it with an `input` event, so js/playground.js reads and
 * listens to the text area exactly as it does without the editor.
 *
 * `npm run build:code-editor` bundles this file into js/vendor/codeEditor.js,
 * which registers `window.NldesignCodeEditor`. The playground falls back to the
 * plain text areas when that file is not there.
 *
 * A language the installed CnJsonViewer does not know, such as `css` today, is
 * shown as plain text, and highlights as soon as an update of the package adds it.
 *
 * @spec openspec/specs/own-component-preview/spec.md#requirement-the-playground-previews-a-builders-own-component
 */

import { createApp, h, ref } from 'vue'
import CnJsonViewer from '@conduction/nextcloud-vue/dist/esm/components/CnJsonViewer/CnJsonViewer.vue.js'

/**
 * Whether the installed CnJsonViewer highlights a language.
 *
 * @param {string} language The language.
 * @return {boolean}
 */
function supports(language) {
	const prop = CnJsonViewer.props && CnJsonViewer.props.language
	return prop !== undefined && typeof prop.validator === 'function'
		? prop.validator(language) === true
		: false
}

/**
 * The language to highlight: the requested one when the installed CnJsonViewer
 * knows it, plain text otherwise.
 *
 * @param {string} [language] The requested language.
 * @return {string}
 */
function editorLanguage(language) {
	return language && supports(language) ? language : 'text'
}

/**
 * The Vue app that renders CnJsonViewer for a text area and writes every edit
 * back to it with an `input` event.
 *
 * @param {HTMLTextAreaElement} textarea The field the editor stands in for.
 * @param {{language: string, height: string}} props The viewer's language and height.
 * @return {object} The Vue app, not mounted yet.
 */
function editorApp(textarea, props) {
	const value = ref(textarea.value)
	return createApp({
		render() {
			return h(CnJsonViewer, {
				value: value.value,
				language: props.language,
				height: props.height,
				'onUpdate:value': (next) => {
					value.value = next
					textarea.value = next
					textarea.dispatchEvent(new Event('input', { bubbles: true }))
				},
			})
		},
	})
}

/**
 * Name the editable region by the text area's own label. CnJsonViewer loads
 * CodeMirror on demand, so the region may appear after the mount: it is
 * labelled as soon as it is there.
 *
 * @param {HTMLElement} host The element the editor is mounted in.
 * @param {string} [labelledBy] The id of the field's visible label.
 * @return {{stop: Function, ready: Promise<HTMLElement>}} Stops waiting, and resolves with the region once it is there and labelled.
 */
function labelEditor(host, labelledBy) {
	let resolveReady
	const ready = new Promise((resolve) => {
		resolveReady = resolve
	})
	const label = () => {
		const content = host.querySelector('.cm-content')
		if (content === null) {
			return false
		}
		if (labelledBy) {
			content.setAttribute('aria-labelledby', labelledBy)
		}
		resolveReady(content)
		return true
	}
	if (label() || typeof MutationObserver !== 'function') {
		return { stop: () => {}, ready }
	}
	const observer = new MutationObserver(() => {
		if (label()) {
			observer.disconnect()
		}
	})
	observer.observe(host, { childList: true, subtree: true })
	return { stop: () => observer.disconnect(), ready }
}

/**
 * Put the editor's host element after the text area and hide the text area.
 *
 * @param {HTMLTextAreaElement} textarea The field the editor stands in for.
 * @return {HTMLElement} The host element.
 */
function placeHost(textarea) {
	const host = document.createElement('div')
	host.className = 'nldesign-code-editor'
	textarea.after(host)
	textarea.hidden = true
	return host
}

/**
 * Mount an editor over a text area.
 *
 * @param {HTMLTextAreaElement} textarea The field the editor stands in for.
 * @param {object} [options] Options.
 * @param {string} [options.language] The language of the code, such as `html` or `css`.
 * @param {string} [options.labelledBy] The id of the field's visible label.
 * @param {string} [options.height] The editor's height.
 * @return {{unmount: Function, ready: Promise<HTMLElement>}} The way to take the editor away again, and the editable region once CodeMirror has drawn it.
 */
function mount(textarea, options = {}) {
	const host = placeHost(textarea)
	const app = editorApp(textarea, {
		language: editorLanguage(options.language),
		height: options.height || '180px',
	})
	app.mount(host)
	const labelling = labelEditor(host, options.labelledBy)

	return {
		ready: labelling.ready,
		unmount() {
			labelling.stop()
			app.unmount()
			host.remove()
			textarea.hidden = false
		},
	}
}

window.NldesignCodeEditor = { mount, supports }
