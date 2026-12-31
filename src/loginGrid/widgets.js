/**
 * The public login widgets (change login-widget-grid). Each takes every value as a prop that
 * thematiq's server already resolved to text in the page's language (lib/Service/LoginGrid.php),
 * reads nothing else and writes text only. They are registered `public: true` in nextcloud-vue's
 * widget catalogue, so CnWidgetGrid mounts them under `host="public"`.
 *
 * The markup is the aside's of change login-aside (`thematiq-login-aside__*`), so a set that drew
 * an aside draws the same pixels as a grid.
 *
 * A widget without content must render `null`: the editor's preview shows its placeholder then.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

import { h } from 'vue'
import { isLink, linkAttrs, renderMarkdown } from './markdown.js'

const ASIDE = 'thematiq-login-aside'
const WIDGET = 'thematiq-login-widget'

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
		const figures = this.figures.filter(
			(figure) => figure && textOf(figure.value) !== '',
		)
		if (figures.length === 0) {
			return null
		}
		return h(
			'div',
			{ class: ASIDE + '__figures' },
			figures.map((figure) =>
				h('div', { class: ASIDE + '__figure' }, [
					textNode('span', ASIDE + '__label', figure.label),
					textNode('strong', ASIDE + '__value', figure.value),
					textNode('span', ASIDE + '__caption', figure.caption),
				]),
			),
		)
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
 * A widget's card: a section with its type's class, an optional title, and its body.
 *
 * @param {string} type The type, without `login-`.
 * @param {string} title The title.
 * @param {Array<object>} body The children.
 * @param {object} [attrs] More attributes.
 * @return {object} The vnode.
 */
function card(type, title, body, attrs = {}) {
	const heading = textNode('h3', WIDGET + '__title', title)
	return h('section', { class: [WIDGET, WIDGET + '--' + type], ...attrs }, [
		heading,
		...body,
	])
}

/**
 * Text or news: `markdown` (rendered to vnodes, never as HTML) and an optional `title`.
 */
export const LoginText = {
	name: 'LoginText',
	inheritAttrs: false,
	props: {
		title: { type: String, default: '' },
		markdown: { type: String, default: '' },
	},
	render() {
		const blocks = renderMarkdown(this.markdown)
		return blocks.length === 0
			? null
			: card('text', this.title, [
					h('div', { class: WIDGET + '__prose' }, blocks),
				])
	},
}

/**
 * The level of a notice: an unknown level is `info`.
 *
 * @param {string} level The level as set.
 * @return {string} `info`, `warning` or `error`.
 */
function noticeLevel(level) {
	return ['info', 'warning', 'error'].includes(level) ? level : 'info'
}

/**
 * The banner of a notice.
 *
 * @param {string} level The level.
 * @param {string} title The title.
 * @param {string} text The text.
 * @return {object} The vnode.
 */
function noticeNode(level, title, text) {
	return h(
		'section',
		{
			class: [WIDGET, WIDGET + '--notice', WIDGET + '--' + level],
			role: level === 'error' ? 'alert' : 'status',
		},
		[
			textNode('strong', WIDGET + '__title', title),
			textNode('p', WIDGET + '__text', text),
		],
	)
}

/**
 * A notice or outage banner: `level` (`info`, `warning`, `error`), `text` and an optional `title`.
 */
export const LoginNotice = {
	name: 'LoginNotice',
	inheritAttrs: false,
	props: {
		level: { type: String, default: 'info' },
		title: { type: String, default: '' },
		text: { type: String, default: '' },
	},
	render() {
		if (textOf(this.text) === '') {
			return null
		}
		return noticeNode(noticeLevel(this.level), this.title, this.text)
	},
}

/**
 * The links that have a label and an address that may be linked.
 *
 * @param {Array<object>} links The links as set.
 * @return {Array<object>} The usable links.
 */
function usableLinks(links) {
	return links.filter(
		(link) => link && textOf(link.label) !== '' && isLink(link.url),
	)
}

/**
 * The list of links.
 *
 * @param {Array<object>} links The usable links.
 * @return {object} The vnode.
 */
function linksList(links) {
	return h(
		'ul',
		{ class: WIDGET + '__links' },
		links.map((link) =>
			h('li', [h('a', linkAttrs(link.url), textOf(link.label))]),
		),
	)
}

/**
 * A links list: `links`, a list of `{label, url}`, and an optional `title`.
 */
export const LoginLinks = {
	name: 'LoginLinks',
	inheritAttrs: false,
	props: {
		title: { type: String, default: '' },
		links: { type: Array, default: () => [] },
	},
	render() {
		const links = usableLinks(this.links)
		return links.length === 0
			? null
			: card('links', this.title, [linksList(links)])
	},
}

/**
 * An image or illustration: `src`, `alt` (empty for a decorative image) and an optional `link`.
 */
export const LoginImage = {
	name: 'LoginImage',
	inheritAttrs: false,
	props: {
		src: { type: String, default: '' },
		alt: { type: String, default: '' },
		link: { type: String, default: '' },
	},
	render() {
		if (!isLink(this.src) || /^(mailto|tel):/i.test(this.src.trim())) {
			return null
		}
		const img = h('img', {
			class: WIDGET + '__image',
			src: this.src.trim(),
			alt: textOf(this.alt),
			loading: 'lazy',
		})
		return h('figure', { class: [WIDGET, WIDGET + '--image'] }, [
			isLink(this.link) ? h('a', linkAttrs(this.link), [img]) : img,
		])
	},
}

/**
 * Opening hours and contact: `hours` (a list of `{days, time}`), `phone`, `email`, `address`
 * and an optional `title`.
 */
export const LoginContact = {
	name: 'LoginContact',
	inheritAttrs: false,
	props: {
		title: { type: String, default: '' },
		hours: { type: Array, default: () => [] },
		phone: { type: String, default: '' },
		email: { type: String, default: '' },
		address: { type: String, default: '' },
	},
	render() {
		const body = [
			contactHours(this.hours),
			contactPhone(textOf(this.phone)),
			contactEmail(textOf(this.email)),
			textNode('p', WIDGET + '__address', this.address),
		].filter((node) => node !== null)
		return body.length === 0 ? null : card('contact', this.title, body)
	},
}

/**
 * The opening hours list, without rows that miss a day or a time.
 *
 * @param {Array} rows The configured rows.
 * @return {object|null} The vnode, or null when no row is complete.
 */
function contactHours(rows) {
	const hours = rows.filter(
		(row) => row && textOf(row.days) !== '' && textOf(row.time) !== '',
	)
	if (hours.length === 0) {
		return null
	}
	return h(
		'dl',
		{ class: WIDGET + '__hours' },
		hours.flatMap((row) => [
			h('dt', textOf(row.days)),
			h('dd', textOf(row.time)),
		]),
	)
}

/**
 * The phone line, dialable.
 *
 * @param {string} phone The phone number as written.
 * @return {object|null} The vnode, or null without a number.
 */
function contactPhone(phone) {
	if (phone === '') {
		return null
	}
	return h('p', { class: WIDGET + '__phone' }, [
		h('a', { href: 'tel:' + phone.replace(/[^0-9+]/g, '') }, phone),
	])
}

/**
 * The e-mail line, only for an address that makes a safe mailto link.
 *
 * @param {string} email The address.
 * @return {object|null} The vnode, or null.
 */
function contactEmail(email) {
	if (email === '' || !isLink('mailto:' + email)) {
		return null
	}
	return h('p', { class: WIDGET + '__email' }, [
		h('a', { href: 'mailto:' + email }, email),
	])
}

/**
 * The public login widget types, by key.
 */
export const LOGIN_WIDGETS = Object.freeze({
	'login-figures': {
		component: LoginFigures,
		displayName: 'Figures',
		icon: 'Numeric',
	},
	'login-feature': {
		component: LoginFeature,
		displayName: 'Feature',
		icon: 'TextBoxOutline',
	},
	'login-text': { component: LoginText, displayName: 'Text', icon: 'FormatTitle' },
	'login-notice': {
		component: LoginNotice,
		displayName: 'Notice',
		icon: 'AlertCircleOutline',
	},
	'login-links': {
		component: LoginLinks,
		displayName: 'Links',
		icon: 'LinkVariant',
	},
	'login-image': {
		component: LoginImage,
		displayName: 'Image',
		icon: 'ImageOutline',
	},
	'login-contact': {
		component: LoginContact,
		displayName: 'Opening hours and contact',
		icon: 'Phone',
	},
})
