/**
 * The public login widgets (change login-widget-grid). Each takes every value as a prop that
 * thematiq's server already resolved to text in the page's language (lib/Service/LoginGrid.php),
 * reads nothing else and writes text only. They are registered `public: true` in nextcloud-vue's
 * widget catalogue, so CnWidgetGrid mounts them under `host="public"`.
 *
 * The markup is the aside's of change login-aside (`thematiq-login-aside__*`), so a set that drew
 * an aside draws the same pixels as a grid.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

import { h } from 'vue'

const ASIDE = 'thematiq-login-aside'

/**
 * A trimmed string, or the empty string.
 *
 * @param {*} value A value.
 * @return {string} The text.
 */
export function textOf(value) {
	return typeof value === 'string' ? value.trim() : ''
}

/**
 * A child with this tag, class and text, or nothing without text.
 *
 * @param {string} tag The tag.
 * @param {string} className The class.
 * @param {*} value The text.
 * @return {object|null} The vnode.
 */
function textNode(tag, className, value) {
	const text = textOf(value)
	return text === '' ? null : h(tag, { class: className }, text)
}

/**
 * Figure cards in a row: `figures`, a list of `{label, value, caption}`.
 */
export const LoginFigures = {
	name: 'LoginFigures',
	inheritAttrs: false,
	props: {
		figures: { type: Array, default: () => [] },
	},
	render() {
		const figures = this.figures.filter((figure) => figure && textOf(figure.value) !== '')
		if (figures.length === 0) {
			return null
		}
		return h('div', { class: ASIDE + '__figures' },
			figures.map((figure) => h('div', { class: ASIDE + '__figure' }, [
				textNode('span', ASIDE + '__label', figure.label),
				textNode('strong', ASIDE + '__value', figure.value),
				textNode('span', ASIDE + '__caption', figure.caption),
			])))
	},
}

/**
 * A feature block: `eyebrow`, `title` and `text`.
 */
export const LoginFeature = {
	name: 'LoginFeature',
	inheritAttrs: false,
	props: {
		eyebrow: { type: String, default: '' },
		title: { type: String, default: '' },
		text: { type: String, default: '' },
	},
	render() {
		if (textOf(this.title) === '') {
			return null
		}
		return h('div', { class: ASIDE + '__feature' }, [
			textNode('span', ASIDE + '__eyebrow', this.eyebrow),
			textNode('strong', ASIDE + '__title', this.title),
			textNode('span', ASIDE + '__text', this.text),
		])
	},
}

/**
 * The public login widget types, by key.
 */
export const LOGIN_WIDGETS = Object.freeze({
	'login-figures': { component: LoginFigures, displayName: 'Figures', icon: 'Numeric' },
	'login-feature': { component: LoginFeature, displayName: 'Feature', icon: 'TextBoxOutline' },
})
