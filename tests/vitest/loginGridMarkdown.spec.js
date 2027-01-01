/**
 * The login grid's markdown: blocks, inline marks and links that may not be linked.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

import { describe, expect, it } from 'vitest'
import { inline, renderMarkdown } from '../../src/loginGrid/markdown.js'

/**
 * A vnode as plain data, so a test reads the structure.
 *
 * @param {object|string} node The vnode or text.
 * @return {object|string} The plain form.
 */
function plain(node) {
	if (typeof node === 'string') {
		return node
	}
	const children = Array.isArray(node.children)
		? node.children.map(plain)
		: node.children
	return { tag: node.type, props: node.props, children }
}

describe('login grid markdown', () => {
	it('draws a paragraph, a heading and a list as separate blocks', () => {
		const blocks = renderMarkdown(
			'### Title\nfirst\nsecond\n\n- a\n- b\n1. c',
		).map(plain)
		expect(blocks.map((block) => block.tag)).toEqual(['h3', 'p', 'ul', 'ol'])
		expect(blocks[1].children).toEqual(['first', ' ', 'second'])
		expect(blocks[2].children.map((item) => item.children)).toEqual([
			['a'],
			['b'],
		])
	})

	it('uses h4 for four hashes and breaks a line that ends in two spaces or a backslash', () => {
		const blocks = renderMarkdown('#### Small\nx  \ny\\\nz').map(plain)
		expect(blocks[0].tag).toBe('h4')
		expect(
			blocks[1].children.map((child) =>
				typeof child === 'string' ? child : child.tag,
			),
		).toEqual(['x', 'br', 'y', 'br', 'z'])
	})

	it('closes the open list when paragraph text follows it', () => {
		const blocks = renderMarkdown('- a\ntext\n- b').map(plain)
		expect(blocks.map((block) => block.tag)).toEqual(['ul', 'p', 'ul'])
	})

	it('shows markup in the source as text and tolerates a source that is no string', () => {
		expect(plain(renderMarkdown('<b>x</b>')[0]).children).toEqual(['<b>x</b>'])
		expect(renderMarkdown(null)).toEqual([])
	})

	it('marks bold and italic, and bold around underscore italic', () => {
		const nodes = inline('a **b** *c* **x _d_ y**').map(plain)
		expect(
			nodes.map((node) => (typeof node === 'string' ? node : node.tag)),
		).toEqual(['a ', 'strong', ' ', 'em', ' ', 'strong'])
		expect(
			nodes[5].children.map((node) =>
				typeof node === 'string' ? node : node.tag,
			),
		).toEqual(['x ', 'em', ' y'])
	})

	it('links a web address in a new tab and draws an unsafe address as its label', () => {
		const [safe, sep, unsafe] = inline(
			'[x](https://example.com) [y](javascript:alert(1))',
		).map(plain)
		expect(safe.tag).toBe('a')
		expect(safe.props).toEqual({
			href: 'https://example.com',
			target: '_blank',
			rel: 'noopener noreferrer',
		})
		expect(sep).toBe(' ')
		expect(unsafe).toBe('y')
	})

	it('links a path on this server without a new tab', () => {
		expect(plain(inline('[p](/page)')[0]).props).toEqual({ href: '/page' })
	})
})
