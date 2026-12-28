/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The three checks the core-apps spec runs on every page, each returning a
 * list of findings (empty = pass). They run in the page, so a finding names
 * the element by a short selector path.
 */
import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/** The axe rules that must be clean. WCAG 2.1 A and AA tags are always on; these are the ones we name. */
export const REQUIRED_AXE_RULES = [
	'color-contrast',
	'button-name',
	'link-name',
	'label',
	'region',
	'aria-allowed-attr',
	'aria-required-attr',
	'aria-valid-attr-value',
	'image-alt',
	'tabindex',
	'scrollable-region-focusable',
]

export interface Finding {
	check: string
	target: string
	detail: string
}

/** Axe, WCAG 2.1 A + AA. Every violation is a finding; the named rules are listed first. */
export async function axeFindings(page: Page): Promise<Finding[]> {
	const results = await new AxeBuilder({ page })
		.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
		.analyze()
	return results.violations
		.sort(
			(a, b) =>
				Number(REQUIRED_AXE_RULES.includes(b.id))
				- Number(REQUIRED_AXE_RULES.includes(a.id)),
		)
		.flatMap((v) =>
			v.nodes.slice(0, 8).map((n) => ({
				check: `axe:${v.id}`,
				target: n.target.join(' '),
				detail: `${v.impact ?? ''} ${v.help}`.trim(),
			})),
		)
}

/**
 * Every visible button, link and tab in the chrome and the app has an
 * accessible name, is not clipped by an ancestor that hides overflow, and is
 * not covered at its centre by something that is neither it nor its child
 * (a control scrolled under a sticky header is brought into view first).
 */
export async function controlFindings(page: Page): Promise<Finding[]> {
	return page.evaluate(() => {
		const out: { check: string; target: string; detail: string }[] = []
		const path = (el: Element): string => {
			const parts: string[] = []
			let n: Element | null = el
			while (n && parts.length < 4) {
				const id = n.id ? '#' + n.id : ''
				const cls =
					typeof n.className === 'string' && n.className
						? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.')
						: ''
				parts.unshift(n.tagName.toLowerCase() + id + cls)
				n = n.parentElement
			}
			return parts.join(' > ')
		}
		const nameOf = (el: Element): string => {
			const aria = el.getAttribute('aria-label')?.trim()
			if (aria) return aria
			const by = el.getAttribute('aria-labelledby')
			if (by) {
				const t = by
					.split(/\s+/)
					.map((i) => document.getElementById(i)?.textContent ?? '')
					.join(' ')
					.trim()
				if (t) return t
			}
			const text =
				(el as HTMLElement).innerText?.trim() || el.textContent?.trim()
			if (text) return text
			const img = el.querySelector(
				'img[alt]:not([alt=""]), svg[aria-label], svg title',
			)
			if (img) return 'img'
			return (el.getAttribute('title') ?? '').trim()
		}
		const visible = (el: Element): boolean => {
			const r = el.getBoundingClientRect()
			const cs = getComputedStyle(el)
			return (
				r.width > 0
				&& r.height > 0
				&& cs.visibility !== 'hidden'
				&& cs.display !== 'none'
				&& cs.opacity !== '0'
			)
		}
		const clipper = (el: Element): Element | null => {
			let p = el.parentElement
			while (p && p !== document.body) {
				const o = getComputedStyle(p)
				if (
					[o.overflow, o.overflowX, o.overflowY].some(
						(v) => v === 'hidden' || v === 'clip',
					)
				)
					return p
				p = p.parentElement
			}
			return null
		}
		// the nearest scroll container (overflow auto or scroll) below any hiding ancestor: content partly
		// scrolled out of it is reached by scrolling, like a control off screen, so it is not clipped
		const scroller = (el: Element): Element | null => {
			let p = el.parentElement
			while (p && p !== document.body) {
				const o = getComputedStyle(p)
				const v = [o.overflow, o.overflowX, o.overflowY]
				if (v.some((x) => x === 'hidden' || x === 'clip')) return null
				if (v.some((x) => x === 'auto' || x === 'scroll')) return p
				p = p.parentElement
			}
			return null
		}
		const sel = [
			'#header button',
			'#header a[href]',
			'#content button',
			'#content a[href]',
			'#content [role="tab"]',
			'#content [role="button"]',
			'#content-vue button',
			'#content-vue a[href]',
			'#content-vue [role="tab"]',
			'#content-vue [role="button"]',
			'aside button',
			'aside [role="tab"]',
			'[role="dialog"] button',
			'[role="menu"] [role="menuitem"]',
		].join(',')
		const seen = new Set<Element>()
		for (const el of Array.from(document.querySelectorAll(sel))) {
			if (
				seen.has(el)
				|| !visible(el)
				|| (el as HTMLElement).closest('[aria-hidden="true"], [inert]')
			)
				continue
			seen.add(el)
			const r = el.getBoundingClientRect()
			if (
				r.bottom < 0
				|| r.top > innerHeight
				|| r.right < 0
				|| r.left > innerWidth
			)
				continue
			if (!nameOf(el))
				out.push({
					check: 'name',
					target: path(el),
					detail: 'no accessible name',
				})
			const sc = scroller(el)
			const sr = sc?.getBoundingClientRect()
			const scrolled =
				!!sr
				&& (r.top < sr.top - 1.5
					|| r.bottom > sr.bottom + 1.5
					|| r.left < sr.left - 1.5
					|| r.right > sr.right + 1.5)
			const c = scrolled ? null : clipper(el)
			if (c) {
				const cr = c.getBoundingClientRect()
				const t = 1.5
				if (
					r.top < cr.top - t
					|| r.bottom > cr.bottom + t
					|| r.left < cr.left - t
					|| r.right > cr.right + t
				) {
					out.push({
						check: 'clipped',
						target: path(el),
						detail: `box ${Math.round(r.width)}x${Math.round(r.height)} outside ${path(c)} (${Math.round(cr.width)}x${Math.round(cr.height)})`,
					})
				}
			}
			// an open modal, popover, menu or toast is meant to cover the page behind it
			const OVERLAY =
				'.modal-mask, .modal-wrapper, [role="dialog"], .v-popper__popper, .v-popper__wrapper, .toastify, .app-menu__popover'
			const coveredBy = (): Element | null => {
				const b = el.getBoundingClientRect()
				const x = b.left + b.width / 2
				const y = b.top + b.height / 2
				// a centre off screen is out of view, which the clipped check reports; there is nothing to cover it
				if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight)
					return null
				const top = document.elementFromPoint(x, y)
				if (
					!top
					|| top.closest(OVERLAY)
					|| top === el
					|| el.contains(top)
					|| top.contains(el)
				)
					return null
				return top
			}
			const sticky = (n: Element | null): boolean => {
				for (; n && n !== document.body; n = n.parentElement) {
					const pos = getComputedStyle(n).position
					if (pos === 'sticky' || pos === 'fixed') return true
				}
				return false
			}
			let top = coveredBy()
			// A row or cell scrolled under a sticky table head, column or toolbar is out of view, not covered:
			// bring it into view in its own scroller and look again, then put the scroll back.
			if (top && sticky(top)) {
				const scrollers: [Element, number, number][] = []
				for (let p = el.parentElement; p; p = p.parentElement)
					scrollers.push([p, p.scrollTop, p.scrollLeft])
				const [wx, wy] = [scrollX, scrollY]
				// centre, not nearest: nearest parks a cell's right edge under a sticky last column
				el.scrollIntoView({ block: 'center', inline: 'center' })
				top = coveredBy()
				for (const [p, st, sl] of scrollers) {
					p.scrollTop = st
					p.scrollLeft = sl
				}
				scrollTo(wx, wy)
			}
			// A control straddling the edge of its scroll container, under a sticky column that moves with the
			// scroll, is reached by scrolling the container: the stock set has the same overflow, so it is no finding.
			if (top && scrolled && sticky(top)) top = null
			if (top) {
				out.push({
					check: 'covered',
					target: path(el),
					detail: `covered by ${path(top)}`,
				})
			}
		}
		return out
	})
}

/**
 * The hex mask belongs on avatars only. An element with a polygon clip-path or
 * a mask that sits in an avatar, status bubble, typing or reading indicator
 * must lie inside the avatar's own box, and a masked absolutely positioned
 * element that is no avatar is a finding.
 */
export async function hexMaskFindings(page: Page): Promise<Finding[]> {
	return page.evaluate(() => {
		const out: { check: string; target: string; detail: string }[] = []
		const AVATAR = /(^|[\s_-])(avatar|avatardiv)([\s_-]|$)|nc-avatar/i
		const OVERLAY = /user-status|typing|reading|indicator|presence|badge|dot/i
		const path = (el: Element): string => {
			const cls =
				typeof el.className === 'string' && el.className
					? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
					: ''
			return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls
		}
		const root = (el: Element): Element | null => {
			let n: Element | null = el
			while (n) {
				if (
					typeof n.className === 'string'
					&& /(^|\s)(avatardiv|avatar|nc-avatar)(\s|$)/.test(n.className)
				)
					return n
				n = n.parentElement
			}
			return null
		}
		for (const el of Array.from(document.querySelectorAll('body *'))) {
			const cs = getComputedStyle(el)
			const masked =
				(cs.clipPath && cs.clipPath.startsWith('polygon'))
				|| (cs.maskImage && cs.maskImage !== 'none')
				|| (cs.webkitMaskImage && cs.webkitMaskImage !== 'none')
			if (!masked) continue
			const r = el.getBoundingClientRect()
			if (r.width === 0 || r.height === 0) continue
			const cls = typeof el.className === 'string' ? el.className : ''
			const av = root(el)
			if (av) {
				if (OVERLAY.test(cls)) {
					out.push({
						check: 'hex-mask',
						target: path(el),
						detail: 'status, typing or reading overlay carries the avatar mask',
					})
					continue
				}
				const ar = av.getBoundingClientRect()
				const t = 1.5
				if (
					r.left < ar.left - t
					|| r.top < ar.top - t
					|| r.right > ar.right + t
					|| r.bottom > ar.bottom + t
				) {
					out.push({
						check: 'hex-mask',
						target: path(el),
						detail: `masked box leaves its avatar (${path(av)})`,
					})
				}
			} else if (
				(cs.position === 'absolute' || cs.position === 'fixed')
				&& AVATAR.test(cls + ' ' + (el.parentElement?.className ?? ''))
			) {
				out.push({
					check: 'hex-mask',
					target: path(el),
					detail: 'positioned avatar mask with no avatar root: floats loose',
				})
			}
		}
		return out
	})
}

/**
 * A button follows its own size prop. In a compact bar (the header, an app
 * content header or toolbar, the navigation search header, a list row's
 * actions) a normal NcButton is the compact height and an icon-only button a
 * square; only a button of the large size may reach 48px. A button taller
 * than 40px that is not large, or an icon-only button wider than it is tall,
 * is a finding.
 */
export async function buttonSizeFindings(page: Page): Promise<Finding[]> {
	return page.evaluate(() => {
		const out: { check: string; target: string; detail: string }[] = []
		const BAR =
			'#header, .app-navigation__search, .navigation-top, .top-bar, .app-content-header, .files-list__header, .list-item, .app-navigation-entry, .app-sidebar-header'
		const path = (el: Element): string => {
			const cls =
				typeof el.className === 'string' && el.className
					? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
					: ''
			return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls
		}
		for (const el of Array.from(document.querySelectorAll('.button-vue'))) {
			if (
				el.closest(
					'.cn-look-board, #body-login, .modal-wrapper, .input-field',
				)
			)
				continue
			if (!el.closest(BAR)) continue
			const r = el.getBoundingClientRect()
			if (r.width === 0 || r.height === 0) continue
			if (el.classList.contains('button-vue--size-large')) continue
			const hasText = !!el.querySelector('.button-vue__text:not(:empty)')
			if (r.height > 40) {
				out.push({
					check: 'button-size',
					target: path(el),
					detail: `${Math.round(r.width)}x${Math.round(r.height)} in a compact bar, not size large`,
				})
			} else if (!hasText && r.width > r.height + 1) {
				out.push({
					check: 'button-size',
					target: path(el),
					detail: `icon-only button is ${Math.round(r.width)}x${Math.round(r.height)}, not a square`,
				})
			}
		}
		return out
	})
}

/**
 * Talk's own surfaces, asserted where they were seen to fail under a token set:
 * the sidebar tabs fit their icon and label (T1), the composer's emoji button
 * does not sit over the placeholder (T2), and the conversation settings dialog
 * is one surface with a title that fits its navigation column (T4).
 * Returns nothing on a page that has none of them.
 */
export async function talkFindings(page: Page): Promise<Finding[]> {
	return page.evaluate(() => {
		const out: { check: string; target: string; detail: string }[] = []
		for (const tab of Array.from(
			document.querySelectorAll<HTMLElement>(
				'.app-sidebar-tabs__nav [role="tab"]',
			),
		)) {
			const box = tab.getBoundingClientRect()
			if (!box.height) continue
			for (const part of Array.from(
				tab.querySelectorAll<HTMLElement>(
					'[class*="sidebarTabsButton__name"], [class*="sidebarTabsButton__icon"]',
				),
			)) {
				const r = part.getBoundingClientRect()
				if (
					r.bottom > box.bottom + 0.5
					|| part.scrollHeight > part.clientHeight + 1
				) {
					out.push({
						check: 'talk-sidebar-tab-clipped',
						target: `[role=tab] ${part.className.toString().split(' ')[0]}`,
						detail: `part ends ${Math.round(r.bottom)}px, tab ends ${Math.round(box.bottom)}px`,
					})
				}
			}
		}
		const emoji = document.querySelector<HTMLElement>(
			'.new-message-form__emoji-picker',
		)
		const input = document.querySelector<HTMLElement>(
			'.new-message-form__input .rich-contenteditable__input',
		)
		if (emoji && input) {
			// the glyph, not the 34px button around it: the button's padding may reach into the input's start padding
			const e = (emoji.querySelector('svg') ?? emoji).getBoundingClientRect()
			const i = input.getBoundingClientRect()
			const textStart =
				i.left + parseFloat(getComputedStyle(input).paddingLeft || '0')
			if (e.right > textStart + 1) {
				out.push({
					check: 'talk-emoji-over-placeholder',
					target: '.new-message-form__emoji-picker',
					detail: `emoji button ends ${Math.round(e.right)}px, text starts ${Math.round(textStart)}px`,
				})
			}
		}
		const dialog = document.querySelector<HTMLElement>(
			'.app-settings .modal-container',
		)
		const content = document.querySelector<HTMLElement>(
			'.app-settings .dialog__content',
		)
		if (dialog && content) {
			const a = getComputedStyle(dialog).backgroundColor
			const b = getComputedStyle(content).backgroundColor
			if (a !== b)
				out.push({
					check: 'dialog-two-grounds',
					target: '.app-settings .modal-container',
					detail: `box ${a}, content ${b}`,
				})
			const name = document.querySelector<HTMLElement>(
				'.app-settings .dialog__name',
			)
			if (
				name
				&& name.scrollWidth > name.clientWidth + 1
				&& getComputedStyle(name).overflowWrap === 'normal'
			) {
				out.push({
					check: 'dialog-title-clipped',
					target: '.app-settings .dialog__name',
					detail: `title ${name.scrollWidth}px in ${name.clientWidth}px`,
				})
			}
		}
		return out
	})
}

/**
 * A text field with its label inside (NcTextField, NcTextArea) draws one text
 * at a time: at rest the label, with the placeholder hidden; on focus or with
 * text the label floats onto the top edge, clear of the placeholder and the
 * typed text. A set that forces the placeholder visible at rest, or holds the
 * label on the centre line once it should float, draws two texts in one spot
 * (Tasks' add field, 20 Dec 2026). Returns nothing on a page without one.
 */
export async function fieldLabelFindings(page: Page): Promise<Finding[]> {
	return page.evaluate(() => {
		const out: { check: string; target: string; detail: string }[] = []
		const fields = Array.from(
			document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
				'.input-field:not(.input-field--label-outside) .input-field__input, .textarea__input:not(.textarea__input--label-outside)',
			),
		)
		for (const input of fields) {
			const label = input.parentElement?.querySelector<HTMLElement>(
				'.input-field__label, .textarea__label',
			)
			if (!label) continue
			const ir = input.getBoundingClientRect()
			const lr = label.getBoundingClientRect()
			const ls = getComputedStyle(label)
			if (
				ir.width === 0
				|| ir.height === 0
				|| lr.width === 0
				|| lr.height === 0
				|| ls.visibility === 'hidden'
				|| ls.display === 'none'
				|| Number(ls.opacity) === 0
			)
				continue
			const target = `${input.tagName.toLowerCase()}[placeholder="${(input.getAttribute('placeholder') ?? '').slice(0, 40)}"]`
			const atRest = input.value === '' && document.activeElement !== input
			if (atRest) {
				const ph = getComputedStyle(input, '::placeholder')
				if (
					(input.getAttribute('placeholder') ?? '').trim() !== ''
					&& Number(ph.opacity) > 0
					&& ph.visibility !== 'hidden'
				) {
					out.push({
						check: 'field-label-twice',
						target,
						detail: `label and placeholder both drawn at rest (placeholder opacity ${ph.opacity})`,
					})
				}
			} else if (lr.bottom > ir.top + ir.height / 2) {
				// a floated label sits on the top edge; below the centre line it covers the text
				out.push({
					check: 'field-label-twice',
					target,
					detail: `label not floated with ${input.value ? 'text' : 'focus'}: its bottom ${Math.round(lr.bottom - ir.top)}px into a ${Math.round(ir.height)}px field`,
				})
			}
		}
		return out
	})
}

/**
 * A guest page that is not the sign-in form (an error page, an expired share
 * link) is a centred card on the set's ground: the sign-in hero (a panel
 * drawn on the body's pseudo-elements and its brand copy) is not drawn, the
 * card lies inside the window, and the sign-in page keeps its own.
 */
export async function guestPageFindings(
	page: Page,
	isSignIn: boolean,
): Promise<Finding[]> {
	return page.evaluate((signIn) => {
		const out: { check: string; target: string; detail: string }[] = []
		// the sign-in hero is a fixed pseudo-element that paints a ground or copy;
		// a set's watermark is a fixed pseudo-element too, but transparent and empty
		const copyOf = (s: CSSStyleDeclaration) =>
			s.content.replace(/^["']|["']$/g, '').trim()
		const paints = (s: CSSStyleDeclaration) =>
			s.backgroundColor !== 'rgba(0, 0, 0, 0)'
			&& s.backgroundColor !== 'transparent'
		const hero = ['::before', '::after'].filter((pseudo) => {
			const s = getComputedStyle(document.body, pseudo)
			return (
				s.content !== 'none'
				&& s.display !== 'none'
				&& s.position === 'fixed'
				&& Number.parseFloat(s.width) > 200
				&& (paints(s) || copyOf(s) !== '')
			)
		})
		if (!signIn && hero.length > 0) {
			out.push({
				check: 'guest:hero-on-error-page',
				target: `body${hero.join(', body')}`,
				detail: 'the sign-in hero is drawn behind a page that is not the sign-in form',
			})
		}
		if (signIn) {
			// a drawn panel must be solid: the watermark's 7% opacity once faded it
			const s = getComputedStyle(document.body, '::before')
			if (
				s.content !== 'none'
				&& paints(s)
				&& Number.parseFloat(s.opacity) < 1
				&& Number.parseFloat(s.width) > 200
			) {
				out.push({
					check: 'guest:faded-hero',
					target: 'body::before',
					detail: `opacity ${s.opacity} on the sign-in panel`,
				})
			}
		}
		const card = document.querySelector(
			'.guest-box:not(footer), .body-login-container',
		)
		if (card) {
			const r = card.getBoundingClientRect()
			if (r.left < 0 || r.right > innerWidth + 1 || r.top < 0) {
				out.push({
					check: 'guest:card-off-screen',
					target: card.className.toString(),
					detail: `card at ${Math.round(r.left)},${Math.round(r.top)} width ${Math.round(r.width)} in a ${innerWidth}px window`,
				})
			}
		}
		return out
	}, isSignIn)
}

/**
 * The header search in its focused state (thematiq-search-focus-1220): the
 * check runs at rest everywhere else, which is how a set shipped that drew
 * the focused field's filter and clear buttons as empty white boxes with a
 * dark box around the field. Focuses the unified search and asserts:
 * - no empty button box in the header: a visible button wider than 8px with
 *   no text and no icon, or whose icon is drawn in its own ground colour;
 * - one visible focus indicator on the search (an outline or a box-shadow on
 *   the field or anything in it), not none and not two;
 * - the placeholder label is not clipped by the field.
 * Blurs the field again before it returns. Nothing on a page without the
 * search (a phone width folds it into a trigger button).
 */
export async function searchFocusFindings(page: Page): Promise<Finding[]> {
	const input = page.locator('#header .unified-search-input__input').first()
	if (!(await input.isVisible().catch(() => false))) return []
	// A page whose steps opened a menu (chrome-app-menu) keeps focus in that
	// menu's focus trap, so focusing the search would measure nothing: close it.
	await page.keyboard.press('Escape')
	await input.focus()
	await page.waitForTimeout(400)
	const out = await page.evaluate(() => {
		const found: { check: string; target: string; detail: string }[] = []
		const path = (el: Element): string => {
			const cls =
				typeof el.className === 'string' && el.className
					? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
					: ''
			return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls
		}
		const opaque = (c: string) =>
			c !== '' && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)
		const ground = (el: Element | null): string => {
			for (let e = el; e; e = e.parentElement) {
				const bg = getComputedStyle(e).backgroundColor
				if (opaque(bg)) return bg
			}
			return 'rgb(255, 255, 255)'
		}
		const shown = (el: Element) => {
			const r = el.getBoundingClientRect()
			const s = getComputedStyle(el)
			return (
				r.width > 0
				&& r.height > 0
				&& s.visibility !== 'hidden'
				&& s.display !== 'none'
				&& Number(s.opacity) > 0
			)
		}
		for (const btn of Array.from(
			document.querySelectorAll<HTMLElement>('#header button'),
		)) {
			if (!shown(btn) || btn.getBoundingClientRect().width <= 8) continue
			if ((btn.innerText ?? '').trim() !== '') continue
			const icons = Array.from(
				btn.querySelectorAll<Element>('svg, img, [class*="icon"]'),
			).filter((i) => {
				if (!shown(i)) return false
				const s = getComputedStyle(i)
				// a mask icon is drawn in its background colour, an svg in its text colour
				return (
					i.tagName !== 'SPAN'
					|| s.maskImage !== 'none'
					|| !!i.querySelector('svg, img')
				)
			})
			const own = ground(btn)
			const visible = icons.some((i) => {
				if (i.tagName === 'IMG') return true
				const s = getComputedStyle(i)
				const ink = s.maskImage !== 'none' ? s.backgroundColor : s.color
				return ink !== own
			})
			if (!visible) {
				found.push({
					check: 'search-focus-empty-button',
					target: path(btn),
					detail: `${icons.length ? 'icon drawn in its own ground ' + own : 'no icon and no text'} (${Math.round(btn.getBoundingClientRect().width)}px wide)`,
				})
			}
		}
		const field = document.querySelector('#header .unified-search-input__field')
		if (field) {
			// an outline and a box-shadow ring each count: an outline with a dark
			// halo around it is the two-ring 'dark box' this check exists for
			const rings: string[] = []
			for (const e of [field, ...Array.from(field.querySelectorAll('*'))]) {
				if (!shown(e)) continue
				const s = getComputedStyle(e)
				if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0)
					rings.push(`${path(e)} outline`)
				if (s.boxShadow !== 'none') rings.push(`${path(e)} box-shadow`)
			}
			if (rings.length !== 1) {
				found.push({
					check: 'search-focus-ring',
					target: path(field),
					detail: `${rings.length} focus indicators on the focused search (${rings.join(', ')}), expected one`,
				})
			}
			const label = field.querySelector<HTMLElement>(
				'.unified-search-input__label',
			)
			if (label && shown(label) && label.scrollWidth > label.clientWidth + 1) {
				found.push({
					check: 'search-focus-placeholder',
					target: path(label),
					detail: `placeholder clipped: ${label.scrollWidth}px of text in ${label.clientWidth}px`,
				})
			}
		}
		return found
	})
	await input.blur()
	await page.waitForTimeout(200)
	return out
}
