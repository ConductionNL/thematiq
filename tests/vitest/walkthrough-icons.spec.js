/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The walkthrough's own icons: each is an svg in the Nextcloud icon wrapper,
 * hidden from a screen reader unless it has a title, sized and coloured by its
 * props, and clickable.
 *
 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-starts-on-the-first-open-of-the-apps-menu-req-tqwt-002
 */

import { describe, expect, it } from 'vitest'
import { createApp, h } from 'vue'
import * as icons from '../../src/walkthroughIcons.js'

/**
 * Draw an icon into a fresh element.
 *
 * @param {object} component The icon component.
 * @param {object} props The props to give it.
 * @return {{root: HTMLElement, click: Array<Event>}} The drawn element and the clicks it reported.
 */
function draw(component, props = {}) {
	const root = document.createElement('div')
	const click = []
	createApp({ render: () => h(component, { ...props, onClick: (event) => click.push(event) }) }).mount(root)
	return { root, click }
}

describe('walkthrough icons', () => {
	it('draws every exported icon as one svg path', () => {
		for (const [exported, component] of Object.entries(icons)) {
			if (exported === 'icon') {
				continue
			}
			const { root } = draw(component)
			expect(root.querySelectorAll('svg path'), exported).toHaveLength(1)
			expect(root.querySelector('path').getAttribute('d'), exported).toMatch(/^M/)
		}
	})

	it('hides an icon without a title from a screen reader', () => {
		const { root } = draw(icons.Close)
		const span = root.querySelector('span')

		expect(span.getAttribute('aria-hidden')).toBe('true')
		expect(span.getAttribute('aria-label')).toBeNull()
		expect(span.getAttribute('role')).toBe('img')
		expect(root.querySelector('title')).toBeNull()
	})

	it('names an icon that has a title', () => {
		const { root } = draw(icons.Close, { title: 'Close the tour' })
		const span = root.querySelector('span')

		expect(span.getAttribute('aria-hidden')).toBeNull()
		expect(span.getAttribute('aria-label')).toBe('Close the tour')
		expect(root.querySelector('title').textContent).toBe('Close the tour')
	})

	it('draws at 24 pixels in the current colour unless told otherwise', () => {
		const svg = draw(icons.Close).root.querySelector('svg')

		expect(svg.getAttribute('width')).toBe('24')
		expect(svg.getAttribute('height')).toBe('24')
		expect(svg.getAttribute('fill')).toBe('currentColor')
		expect(svg.getAttribute('viewBox')).toBe('0 0 24 24')
	})

	it('takes its size and colour from its props', () => {
		const svg = draw(icons.ChevronLeft, { size: 16, fillColor: 'red' }).root.querySelector('svg')

		expect(svg.getAttribute('width')).toBe('16')
		expect(svg.getAttribute('fill')).toBe('red')
	})

	it('reports a click', () => {
		const { root, click } = draw(icons.ChevronRight)

		root.querySelector('span').click()

		expect(click).toHaveLength(1)
	})

	it('gives each icon its own class', () => {
		expect(draw(icons.Close).root.querySelector('span').className).toContain('close-icon')
		expect(draw(icons.ChevronLeft).root.querySelector('span').className).toContain('chevron-left-icon')
	})
})
