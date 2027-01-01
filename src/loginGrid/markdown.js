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
 * The nodes of a link match: the link, or only its label when the address may not be linked.
 *
 * @param {Array<string>} match The match of INLINE.
 * @return {Array<object|string>} The nodes.
 */
function linkNodes(match) {
	if (isLink(match[9])) {
		return [h('a', linkAttrs(match[9]), inline(match[8]))]
	}
	return inline(match[8])
}

/**
 * The nodes one inline match stands for.
 *
 * @param {Array<string>} match The match of INLINE.
 * @return {Array<object|string>} The nodes.
 */
function inlineNodes(match) {
	if (match[1]) {
		return [h('strong', inline(match[2]))]
	}
	if (match[3] || match[5]) {
		return [h('em', inline(match[4] || match[6]))]
	}
	return linkNodes(match)
}

/**
 * One line of inline markdown as vnodes and strings.
 *
 * @param {string} source The line.
 * @return {Array<object|string>} The children.
 */
export function inline(source) {
	const match = INLINE.exec(source)
	if (match === null) {
		return source === '' ? [] : [source]
	}
	const before = source.slice(0, match.index)
	return [
		...(before === '' ? [] : [before]),
		...inlineNodes(match),
		...inline(source.slice(match.index + match[0].length)),
	]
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
 * The list block of collected items.
 *
 * @param {{tag: string, items: Array<string>}} list The list.
 * @return {object} The block.
 */
function listBlock(list) {
	return h(
		list.tag,
		list.items.map((item) => h('li', inline(item))),
	)
}

/**
 * Close the open paragraph and list into blocks.
 *
 * @param {object} state The state of the render.
 * @return {void}
 */
function flush(state) {
	if (state.paragraph.length > 0) {
		state.blocks.push(h('p', lines(state.paragraph)))
		state.paragraph = []
	}
	if (state.list !== null) {
		state.blocks.push(listBlock(state.list))
		state.list = null
	}
}

/**
 * What a heading line is, or null.
 *
 * @param {string} line The line.
 * @return {object|null} The heading block.
 */
function headingBlock(line) {
	const heading = /^(#{3,4})\s+(.+)$/.exec(line.trim())
	if (heading === null) {
		return null
	}
	return {
		kind: 'heading',
		tag: heading[1].length === 3 ? 'h3' : 'h4',
		text: heading[2].trim(),
	}
}

/**
 * What a list item line is, or null.
 *
 * @param {string} line The line.
 * @return {object|null} The item block.
 */
function itemBlock(line) {
	const bullet = /^\s*[-*]\s+(.+)$/.exec(line)
	const numbered = /^\s*\d+[.)]\s+(.+)$/.exec(line)
	if (!bullet && !numbered) {
		return null
	}
	return {
		kind: 'item',
		tag: bullet ? 'ul' : 'ol',
		text: (bullet || numbered)[1].trim(),
	}
}

/**
 * What a line is: blank, heading, list item or paragraph text.
 *
 * @param {string} raw The line as written.
 * @return {object} The block, with its kind.
 */
function lineBlock(raw) {
	const line = raw.replace(/\s+$/, (spaces) => (spaces.length >= 2 ? '  ' : ''))
	if (line.trim() === '') {
		return { kind: 'blank' }
	}
	return headingBlock(line) || itemBlock(line) || { kind: 'text', text: line }
}

const HANDLERS = {
	blank: (state) => flush(state),
	heading: (state, block) => {
		flush(state)
		state.blocks.push(h(block.tag, inline(block.text)))
	},
	item: (state, block) => {
		if (
			state.paragraph.length > 0
			|| (state.list !== null && state.list.tag !== block.tag)
		) {
			flush(state)
		}
		state.list = state.list || { tag: block.tag, items: [] }
		state.list.items.push(block.text)
	},
	text: (state, block) => {
		if (state.list !== null) {
			flush(state)
		}
		state.paragraph.push(block.text)
	},
}

/**
 * Markdown as a list of block vnodes.
 *
 * @param {string} source The markdown.
 * @return {Array<object>} The blocks.
 */
export function renderMarkdown(source) {
	const text = typeof source === 'string' ? source.replace(/\r\n?/g, '\n') : ''
	const state = { blocks: [], paragraph: [], list: null }
	for (const raw of text.split('\n')) {
		const block = lineBlock(raw)
		HANDLERS[block.kind](state, block)
	}
	flush(state)
	return state.blocks
}
