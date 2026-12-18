/**
 * Markdown to Vue vnodes for the login page's text widget (change login-widget-grid, design D5).
 *
 * A small, closed set: paragraphs, `###` and `####` headings, bullet (`-`, `*`) and numbered
 * (`1.`) lists, `**bold**`, `*italic*` / `_italic_`, `[label](address)` links and line breaks
 * (two spaces or a backslash at the end of a line). Every piece of text becomes a text child, so
 * HTML in the source is shown as text and nothing is parsed as markup; a link whose address is not
 * a web address, a path on this server, `mailto:` or `tel:` is drawn as its label.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

import { h } from 'vue'

const LINK =
	/^(https?:\/\/\S+|\/(?!\/)\S*|mailto:[^\s@/]+@[^\s@/]+|tel:\+?[0-9 ()-]{3,24})$/i

/**
 * Whether an address may be linked.
 *
 * @param {string} address The address.
 * @return {boolean} True when it may.
 */
export function isLink(address) {
	return typeof address === 'string' && LINK.test(address.trim())
}

/**
 * The attributes of a link: a web address opens in a new tab.
 *
 * @param {string} address The address.
 * @return {object} The attributes.
 */
export function linkAttrs(address) {
	const href = address.trim()
	return /^https?:/i.test(href)
		? { href, target: '_blank', rel: 'noopener noreferrer' }
		: { href }
}

const INLINE =
	/(\*\*([^*]+)\*\*)|(\*([^*\s][^*]*)\*)|(_([^_\s][^_]*)_)|(\[([^\]]+)\]\(([^)\s]+)\))/

/**
 * One line of inline markdown as vnodes and strings.
 *
 * @param {string} source The line.
 * @return {Array<object|string>} The children.
 */
export function inline(source) {
	const out = []
	let rest = source
	while (rest !== '') {
		const match = INLINE.exec(rest)
		if (match === null) {
			out.push(rest)
			break
		}
		if (match.index > 0) {
			out.push(rest.slice(0, match.index))
		}
		if (match[1]) {
			out.push(h('strong', inline(match[2])))
		} else if (match[3] || match[5]) {
			out.push(h('em', inline(match[4] || match[6])))
		} else if (isLink(match[9])) {
			out.push(h('a', linkAttrs(match[9]), inline(match[8])))
		} else {
			out.push(...inline(match[8]))
		}
		rest = rest.slice(match.index + match[0].length)
	}
	return out
}

/**
 * The lines of one paragraph with their breaks.
 *
 * @param {Array<string>} lines The lines.
 * @return {Array<object|string>} The children.
 */
function lines(lines) {
	const out = []
	lines.forEach((line, index) => {
		const hard = / {2,}$|\\$/.test(line)
		out.push(...inline(line.replace(/( {2,}|\\)$/, '').trim()))
		if (index < lines.length - 1) {
			out.push(hard ? h('br') : ' ')
		}
	})
	return out
}

/**
 * Markdown as a list of block vnodes.
 *
 * @param {string} source The markdown.
 * @return {Array<object>} The blocks.
 */
export function renderMarkdown(source) {
	const blocks = []
	const text = typeof source === 'string' ? source.replace(/\r\n?/g, '\n') : ''
	let paragraph = []
	let list = null

	const flush = () => {
		if (paragraph.length > 0) {
			blocks.push(h('p', lines(paragraph)))
			paragraph = []
		}
		if (list !== null) {
			blocks.push(
				h(
					list.tag,
					list.items.map((item) => h('li', inline(item))),
				),
			)
			list = null
		}
	}

	for (const raw of text.split('\n')) {
		const line = raw.replace(/\s+$/, (spaces) =>
			spaces.length >= 2 ? '  ' : '',
		)
		const heading = /^(#{3,4})\s+(.+)$/.exec(line.trim())
		const bullet = /^\s*[-*]\s+(.+)$/.exec(line)
		const numbered = /^\s*\d+[.)]\s+(.+)$/.exec(line)
		if (line.trim() === '') {
			flush()
		} else if (heading) {
			flush()
			blocks.push(
				h(heading[1].length === 3 ? 'h3' : 'h4', inline(heading[2].trim())),
			)
		} else if (bullet || numbered) {
			const tag = bullet ? 'ul' : 'ol'
			if (paragraph.length > 0 || (list !== null && list.tag !== tag)) {
				flush()
			}
			list = list || { tag, items: [] }
			list.items.push((bullet || numbered)[1].trim())
		} else {
			if (list !== null) {
				flush()
			}
			paragraph.push(line)
		}
	}
	flush()
	return blocks
}
