/**
 * The login page of the light workplace, as the NcLogin boards draw it.
 *
 * Loaded only on the login page while the workplace layout resolves to
 * `light` (LoginCopyService), with the copy of the page's token set as
 * initial state (`thematiq/login-copy`): brandName, brandTagline, title, subtitle, ssoLabel, ssoHint, ssoIcon (one SVG path),
 * usernameLabel, passwordLabel, passwordToggleLabel, passwordToggleHideLabel, rememberLabel, submitLabel, resetLabel,
 * deviceLabel, divider, footer, footerHint, footerLinkLabel, footerLinkUrl,
 * rememberDefault (`on` or `off`), partsLabel and parts (a list of
 * `{label, icon}`).
 * Every key is optional.
 *
 * - A brand caption (`brandName` and `brandTagline`, two lines) stands
 *   beside the guest logo, the organisation's name next to its mark, and
 *   the header is marked `data-thematiq-login-brand`
 *   (openspec/changes/login-brand-caption).
 * - An intro block (title and subtitle) becomes the first child of the
 *   login card. Nextcloud's own headline is hidden by css/workplace-layout.css
 *   while the intro is there; without a configured title the intro repeats
 *   Nextcloud's headline, so the words never disappear.
 * - The alternative logins (the SSO button an app such as user_oidc registers
 *   through IAlternativeLogin) move above the form, in the DOM and not only
 *   on screen, so the focus order matches what is drawn. A divider ("of")
 *   follows them. With exactly one alternative login the SSO label replaces
 *   its name. The card is marked `data-thematiq-sso`, and the stylesheet then
 *   draws the password button as the secondary action.
 *   A helper line (`ssoHint`, "via Keycloak") follows the button.
 * - The username and password labels, Remember me, the words of the submit
 *   button, of the lost password link and of the device login, the footer
 *   line and an optional footer hint with a link are written as text.
 *   Nextcloud's legal links in the footer stay. A footer link without a
 *   hint closes the footer line, after a middle dot.
 * - `rememberDefault: off` unticks Remember me once, when the form first
 *   shows it ticked; the reader's own tick after that stays.
 * - The device login gets a twin link at the top of the footer
 *   (`.thematiq-login-device`) that presses it. The stylesheet shows the
 *   twin, and hides the card's button, only on the two-column page.
 * - The parts of the workplace (`parts`) are listed under the card, each an
 *   icon (one SVG path) and a label, in a list named by `partsLabel`.
 * - An aside (`aside`: `figures`, a list of `{label, value, caption}`, and
 *   `feature`, one `{eyebrow, title, text}`) is drawn as a panel beside the
 *   form, and the page is marked `data-thematiq-login-aside`: the stylesheet
 *   then draws the login page in two columns (openspec/changes/login-aside).
 *
 * Text only, never markup. Nextcloud re-renders parts of the card (the reset
 * password form and back); every step is idempotent and runs again then.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
;(function thematiqLoginCopyInit() {
	var INTRO = 'thematiq-login-intro'
	var DIVIDER = 'thematiq-login-divider'
	var HINT = 'thematiq-login-footer-hint'
	var SSO_HINT = 'thematiq-login-sso-hint'
	var SSO_ICON = 'thematiq-login-sso-icon'
	var PARTS = 'thematiq-login-parts'
	var ASIDE = 'thematiq-login-aside'
	var DEVICE = 'thematiq-login-device'
	var RESET = 'thematiq-login-reset'
	var ERROR = 'thematiq-login-error'
	var DEVICE_BUTTON =
		'.login-box__wrapper:not(.login-additional) > .button-vue:not(#lost-password)'
	var BRAND = 'thematiq-login-brand'
	var SVG = 'http://www.w3.org/2000/svg'
	var PATH = /^\s*[Mm][MmLlHhVvCcSsQqTtAaZz0-9.,\s+-]*$/

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqLoginCopyMain)
	} else {
		thematiqLoginCopyMain()
	}

	/**
	 * Read the copy from the initial state.
	 *
	 * @return {object|null} The copy, or null when there is none to read.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function readCopy() {
		if (
			typeof OCP === 'undefined'
			|| !OCP.InitialState
			|| typeof OCP.InitialState.loadState !== 'function'
		) {
			return null
		}
		try {
			var copy = OCP.InitialState.loadState('thematiq', 'login-copy', null)
			return copy && typeof copy === 'object' ? copy : null
		} catch (e) {
			return null
		}
	}

	/**
	 * A non-empty string from the copy, or the empty string.
	 *
	 * @param {object} copy The copy.
	 * @param {string} key The key.
	 * @return {string} The text.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function text(copy, key) {
		return typeof copy[key] === 'string' ? copy[key].trim() : ''
	}

	/**
	 * Write text into an element only when it differs, so the observer that
	 * calls this does not wake itself.
	 *
	 * @param {Element} el The element.
	 * @param {string} value The text.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function setText(el, value) {
		if (el.textContent !== value) {
			el.textContent = value
		}
	}

	/**
	 * Whether the copy draws a panel beside the form (an aside or a grid).
	 *
	 * @param {object} copy The copy.
	 * @return {boolean} True with a panel.
	 */
	function hasAside(copy) {
		return Boolean(
			(copy.aside && typeof copy.aside === 'object')
			|| (copy.grid && typeof copy.grid === 'object'),
		)
	}

	/**
	 * The brand caption beside the guest logo: the organisation's name and
	 * a tagline, each on its own line. Drawn once; without a name and a
	 * tagline nothing is drawn.
	 *
	 * @param {object} copy The copy.
	 * @return {Element|null} The caption, or null when there is none.
	 * @spec openspec/changes/login-brand-caption/specs/workplace-layout/spec.md
	 */
	function placeBrand(copy) {
		var name = text(copy, 'brandName')
		var tagline = text(copy, 'brandTagline')
		var header = document.querySelector('#header.header-guest')
		if ((name === '' && tagline === '') || header === null) {
			return null
		}
		var caption = header.querySelector(':scope > .' + BRAND)
		if (caption === null) {
			caption = document.createElement('div')
			caption.className = BRAND
			if (name !== '') {
				appendText(caption, 'strong', BRAND + '__name', name)
			}
			if (tagline !== '') {
				appendText(caption, 'span', BRAND + '__tagline', tagline)
			}
			header.appendChild(caption)
		}
		header.setAttribute('data-thematiq-login-brand', '')
		return caption
	}

	/**
	 * The intro: title and subtitle as the first child of the card.
	 *
	 * @param {Element} box The login card.
	 * @param {object} copy The copy.
	 * @return {Element|null} The intro, or null while the card shows no login form.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function placeIntro(box, copy) {
		var intro = box.querySelector(':scope > .' + INTRO)
		var headline = box.querySelector('.login-form__headline')
		var title =
			text(copy, 'title') || (headline ? headline.textContent.trim() : '')
		if (title === '') {
			return intro
		}
		if (intro === null) {
			intro = document.createElement('div')
			intro.className = INTRO
			// The two-column page has no other visible heading: its title is the page's h1.
			var heading = document.createElement(hasAside(copy) ? 'h1' : 'h2')
			heading.className = INTRO + '__title'
			intro.appendChild(heading)
			box.insertBefore(intro, box.firstChild)
		} else if (box.firstElementChild !== intro) {
			box.insertBefore(intro, box.firstChild)
		}
		setText(intro.querySelector('.' + INTRO + '__title'), title)

		var subtitle = text(copy, 'subtitle')
		var sub = intro.querySelector('.' + INTRO + '__subtitle')
		if (subtitle !== '' && sub === null) {
			sub = document.createElement('p')
			sub.className = INTRO + '__subtitle'
			intro.appendChild(sub)
		}
		if (sub !== null) {
			setText(sub, subtitle)
		}
		box.setAttribute('data-thematiq-login-intro', '')
		return intro
	}

	/**
	 * The alternative logins that are a single sign-on: every one except the
	 * registration app's button, which is a sign-up and keeps its own label.
	 *
	 * @param {Element} alt The alternative logins.
	 * @return {Element[]} The single sign-on buttons.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function ssoLogins(alt) {
		return Array.prototype.filter.call(
			alt.querySelectorAll('a, button'),
			function (el) {
				var href = el.getAttribute('href') || ''
				return (
					!el.classList.contains('register-button')
					&& href.indexOf('/apps/registration') === -1
				)
			},
		)
	}

	/**
	 * The alternative logins above the form, then the divider.
	 *
	 * @param {Element} box The login card.
	 * @param {Element|null} intro The intro, after which they go.
	 * @param {object} copy The copy.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function placeAlternatives(box, intro, copy) {
		var alt = box.querySelector(':scope > #alternative-logins')
		var buttons = alt ? ssoLogins(alt) : []
		if (alt === null || buttons.length === 0) {
			box.removeAttribute('data-thematiq-sso')
			return
		}

		var anchor = intro ? intro.nextSibling : box.firstChild
		if (anchor !== alt) {
			box.insertBefore(alt, anchor)
		}

		placeDivider(box, placeSsoHint(box, alt, copy), copy)
		if (buttons.length === 1) {
			labelSsoButton(buttons[0], copy)
		}
		box.setAttribute('data-thematiq-sso', '')
	}

	/**
	 * The divider between the alternative logins and the form, after `after`.
	 *
	 * @param {Element} box The login card.
	 * @param {Element} after The element the divider follows.
	 * @param {object} copy The copy.
	 * @return {void}
	 */
	function placeDivider(box, after, copy) {
		var divider = box.querySelector(':scope > .' + DIVIDER)
		if (divider === null) {
			divider = document.createElement('div')
			divider.className = DIVIDER
			divider.appendChild(document.createElement('span'))
		}
		if (after.nextSibling !== divider) {
			box.insertBefore(divider, after.nextSibling)
		}
		setText(divider.firstChild, text(copy, 'divider'))
	}

	/**
	 * The words and icon of the only SSO button.
	 *
	 * @param {Element} button The SSO button.
	 * @param {object} copy The copy.
	 * @return {void}
	 */
	function labelSsoButton(button, copy) {
		var label = text(copy, 'ssoLabel')
		if (label !== '') {
			setText(button.querySelector('.button-vue__text') || button, label)
		}
		placeSsoIcon(button, text(copy, 'ssoIcon'))
	}

	/**
	 * The icon before the SSO button's words (`ssoIcon`, one SVG path in a
	 * 24px box), when the copy has one. Drawn once; gone again when the copy
	 * has none.
	 *
	 * @param {Element} button The one alternative login.
	 * @param {string} icon The SVG path, or ''.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function placeSsoIcon(button, icon) {
		var existing = button.querySelector('.' + SSO_ICON)
		if (icon === '' || !PATH.test(icon)) {
			if (existing !== null) {
				existing.parentNode.removeChild(existing)
			}
			return
		}
		if (existing !== null) {
			return
		}
		var holder = document.createElement('span')
		holder.className = SSO_ICON
		holder.setAttribute('aria-hidden', 'true')
		var svg = document.createElementNS(SVG, 'svg')
		svg.setAttribute('viewBox', '0 0 24 24')
		svg.setAttribute('width', '18')
		svg.setAttribute('height', '18')
		svg.setAttribute('aria-hidden', 'true')
		var path = document.createElementNS(SVG, 'path')
		path.setAttribute('d', icon.trim())
		path.setAttribute('fill', 'currentColor')
		svg.appendChild(path)
		holder.appendChild(svg)
		var words = button.querySelector('.button-vue__text')
		if (words !== null) {
			words.parentNode.insertBefore(holder, words)
		} else {
			button.insertBefore(holder, button.firstChild)
		}
	}

	/**
	 * The helper line under the SSO button ("via Keycloak"), when the copy has one.
	 *
	 * @param {Element} box The login card.
	 * @param {Element} alt The alternative logins.
	 * @param {object} copy The copy.
	 * @return {Element} The element the divider follows: the hint, or the alternative logins.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function placeSsoHint(box, alt, copy) {
		var hint = box.querySelector(':scope > .' + SSO_HINT)
		var value = text(copy, 'ssoHint')
		if (value === '') {
			if (hint !== null) {
				hint.parentNode.removeChild(hint)
			}
			return alt
		}
		if (hint === null) {
			hint = document.createElement('p')
			hint.className = SSO_HINT
		}
		if (alt.nextSibling !== hint) {
			box.insertBefore(hint, alt.nextSibling)
		}
		setText(hint, value)
		return hint
	}

	/**
	 * The label of the username field.
	 *
	 * @param {Element} box The login card.
	 * @param {object} copy The copy.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function labelUsername(box, copy) {
		var label = text(copy, 'usernameLabel')
		var el = label ? box.querySelector('label[for="user"]') : null
		if (el !== null) {
			setText(el, label)
		}
	}

	/**
	 * The words Nextcloud draws on the card itself: the password label,
	 * Remember me and the device login.
	 *
	 * @param {Element} box The login card.
	 * @param {object} copy The copy.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function labelCard(box, copy) {
		var targets = [
			['passwordLabel', '.login-form label[for="password"]'],
			[
				'rememberLabel',
				'.login-form [data-login-form-input-rememberme] .checkbox-content__text',
			],
			['deviceLabel', DEVICE_BUTTON],
		]
		targets.forEach(function (target) {
			var label = text(copy, target[0])
			var el = label ? box.querySelector(target[1]) : null
			if (el !== null) {
				setText(el.querySelector('.button-vue__text') || el, label)
			}
		})
	}

	/**
	 * The accessible name of the password field's show/hide button: the
	 * board's words instead of Nextcloud's. NcPasswordField rewrites the
	 * name on every toggle, so a watcher on the button restores ours.
	 *
	 * @param {Element} box The login card.
	 * @param {object} copy The copy.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function labelPasswordToggle(box, copy) {
		var show = text(copy, 'passwordToggleLabel')
		var hide = text(copy, 'passwordToggleHideLabel') || show
		var button = show
			? box.querySelector('.login-form .input-field__trailing-button')
			: null
		var input = button ? box.querySelector('.login-form input#password') : null
		if (button === null || input === null) {
			return
		}
		var name = function () {
			var wanted = input.type === 'text' ? hide : show
			if (button.getAttribute('aria-label') !== wanted) {
				button.setAttribute('aria-label', wanted)
			}
		}
		name()
		if (button.getAttribute('data-thematiq-toggle') === null) {
			button.setAttribute('data-thematiq-toggle', '1')
			if (typeof MutationObserver === 'function') {
				new MutationObserver(name).observe(button, {
					attributes: true,
					attributeFilter: ['aria-label'],
				})
			}
			button.addEventListener('click', function () {
				setTimeout(name, 0)
			})
		}
	}

	/**
	 * The panel beside the form: figures and one feature block, written as
	 * text. Drawn once, as the last child of the page; the page is marked so
	 * the stylesheet can draw two columns.
	 *
	 * @param {object} copy The copy.
	 * @spec openspec/changes/login-aside/specs/workplace-layout/spec.md
	 */
	function placeAside(copy) {
		var aside = copy.aside && typeof copy.aside === 'object' ? copy.aside : null
		var figures = asideFigures(aside)
		var feature = asideFeature(aside)
		if (
			(figures.length === 0 && feature === null)
			|| document.body === null
			|| document.querySelector('.' + ASIDE) !== null
		) {
			return
		}

		var panel = document.createElement('aside')
		panel.className = ASIDE
		var inner = document.createElement('div')
		inner.className = ASIDE + '__inner'
		panel.appendChild(inner)

		if (figures.length > 0) {
			inner.appendChild(figureList(figures))
		}
		if (feature !== null) {
			inner.appendChild(featureBlock(feature))
		}

		document.body.appendChild(panel)
		document.body.setAttribute('data-thematiq-login-aside', '')
	}

	/**
	 * The aside's figures that have a value.
	 *
	 * @param {object|null} aside The aside copy.
	 * @return {Array<object>} The figures.
	 */
	function asideFigures(aside) {
		if (!aside || !Array.isArray(aside.figures)) {
			return []
		}
		return aside.figures.filter(function (figure) {
			return figure && text(figure, 'value') !== ''
		})
	}

	/**
	 * The aside's feature block, when it has a title.
	 *
	 * @param {object|null} aside The aside copy.
	 * @return {object|null} The feature, or null.
	 */
	function asideFeature(aside) {
		if (aside && aside.feature && text(aside.feature, 'title') !== '') {
			return aside.feature
		}
		return null
	}

	/**
	 * The list of figure cards.
	 *
	 * @param {Array<object>} figures The figures.
	 * @return {HTMLElement} The list.
	 */
	function figureList(figures) {
		var list = document.createElement('div')
		list.className = ASIDE + '__figures'
		figures.forEach(function (figure) {
			var card = document.createElement('div')
			card.className = ASIDE + '__figure'
			appendText(card, 'span', ASIDE + '__label', text(figure, 'label'))
			appendText(card, 'strong', ASIDE + '__value', text(figure, 'value'))
			appendText(card, 'span', ASIDE + '__caption', text(figure, 'caption'))
			list.appendChild(card)
		})
		return list
	}

	/**
	 * The feature block.
	 *
	 * @param {object} feature The feature.
	 * @return {HTMLElement} The block.
	 */
	function featureBlock(feature) {
		var block = document.createElement('div')
		block.className = ASIDE + '__feature'
		appendText(block, 'span', ASIDE + '__eyebrow', text(feature, 'eyebrow'))
		appendText(block, 'strong', ASIDE + '__title', text(feature, 'title'))
		appendText(block, 'span', ASIDE + '__text', text(feature, 'text'))
		return block
	}

	/**
	 * Append a child with this class and text, when there is text.
	 *
	 * @param {Element} parent The parent.
	 * @param {string} tag The child's tag.
	 * @param {string} className The child's class.
	 * @param {string} value The text.
	 */
	function appendText(parent, tag, className, value) {
		if (value === '') {
			return
		}
		var el = document.createElement(tag)
		el.className = className
		el.textContent = value
		parent.appendChild(el)
	}

	/**
	 * The parts of the workplace under the card: an icon and a label each.
	 *
	 * @param {Element} box The login card.
	 * @param {object} copy The copy.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function placeParts(box, copy) {
		var parts = Array.isArray(copy.parts)
			? copy.parts.filter(function (part) {
					return (
						part
						&& typeof part.label === 'string'
						&& part.label.trim() !== ''
						&& typeof part.icon === 'string'
						&& PATH.test(part.icon)
					)
				})
			: []
		var parent = box.parentNode
		if (parts.length === 0 || parent === null) {
			return
		}
		var nav = parent.querySelector(':scope > .' + PARTS)
		if (nav === null) {
			nav = document.createElement('nav')
			nav.className = PARTS
			var list = document.createElement('ul')
			list.className = PARTS + '__list'
			parts.forEach(function (part) {
				var item = document.createElement('li')
				item.className = PARTS + '__part'
				var tile = document.createElement('span')
				tile.className = PARTS + '__icon'
				var svg = document.createElementNS(SVG, 'svg')
				svg.setAttribute('viewBox', '0 0 24 24')
				svg.setAttribute('width', '20')
				svg.setAttribute('height', '20')
				svg.setAttribute('aria-hidden', 'true')
				var path = document.createElementNS(SVG, 'path')
				path.setAttribute('d', part.icon.trim())
				path.setAttribute('fill', 'currentColor')
				svg.appendChild(path)
				tile.appendChild(svg)
				var label = document.createElement('span')
				label.className = PARTS + '__label'
				label.textContent = part.label.trim()
				item.appendChild(tile)
				item.appendChild(label)
				list.appendChild(item)
			})
			nav.appendChild(list)
		}
		var name = text(copy, 'partsLabel')
		if (name !== '') {
			nav.setAttribute('aria-label', name)
		}
		if (box.nextSibling !== nav) {
			parent.insertBefore(nav, box.nextSibling)
		}
	}

	/**
	 * The words of the submit button and of the lost password link.
	 *
	 * @param {Element} box The login card.
	 * @param {object} copy The copy.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function labelActions(box, copy) {
		var targets = [
			['submitLabel', '[data-login-form-submit]'],
			['resetLabel', '#lost-password'],
		]
		targets.forEach(function (target) {
			var label = text(copy, target[0])
			var button = label ? box.querySelector(target[1]) : null
			if (button !== null) {
				setText(button.querySelector('.button-vue__text') || button, label)
			}
		})
	}

	/**
	 * The footer line, keeping Nextcloud's legal links, and the hint.
	 *
	 * @param {object} copy The copy.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function writeFooter(copy) {
		var footer = document.querySelector('body > footer.guest-box')
		var info = footer ? footer.querySelector('p.info') : null
		if (info === null) {
			return
		}
		var line = text(copy, 'footer')
		if (line !== '') {
			replaceFooterLine(info, line)
			footer.classList.remove('hidden')
		}

		var hint = text(copy, 'footerHint')
		var linkLabel = text(copy, 'footerLinkLabel')
		var linkUrl = text(copy, 'footerLinkUrl')
		var hasLink = linkLabel !== '' && /^(https?:\/\/|\/(?!\/))/i.test(linkUrl)
		if ((hint === '' && !hasLink) || footer.querySelector('.' + HINT) !== null) {
			return
		}
		if (hint === '' && line !== '') {
			closeFooterLine(info, linkUrl, linkLabel)
			footer.classList.remove('hidden')
			return
		}
		var p = document.createElement('p')
		p.className = 'info ' + HINT
		if (hint !== '') {
			p.appendChild(document.createTextNode(hint + (hasLink ? ' ' : '')))
		}
		if (hasLink) {
			var a = document.createElement('a')
			a.href = linkUrl
			a.textContent = linkLabel
			p.appendChild(a)
		}
		footer.appendChild(p)
		footer.classList.remove('hidden')
	}

	/**
	 * Replace Nextcloud's name and slogan before the legal links with the
	 * set's footer line.
	 *
	 * @param {Element} info The footer's info paragraph.
	 * @param {string} line The footer line.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function replaceFooterLine(info, line) {
		// Everything before the legal links is Nextcloud's name and slogan.
		var legal = info.querySelector('.footer__legal-links')
		var stop = legal ? legal.previousSibling : null
		while (
			info.firstChild
			&& info.firstChild !== stop
			&& info.firstChild !== legal
		) {
			info.removeChild(info.firstChild)
		}
		if (stop && stop.nodeName === 'BR') {
			info.insertBefore(document.createTextNode(line), stop)
		} else {
			info.insertBefore(document.createTextNode(line), info.firstChild)
		}
	}

	/**
	 * A link without a hint closes the footer line: "… · Storing en onderhoud".
	 *
	 * @param {Element} info The footer's info paragraph.
	 * @param {string} linkUrl The link target.
	 * @param {string} linkLabel The link text.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function closeFooterLine(info, linkUrl, linkLabel) {
		var closing = document.createElement('a')
		closing.className = HINT
		closing.href = linkUrl
		closing.textContent = linkLabel
		var after = info.querySelector('.footer__legal-links')
		var before =
			after && after.previousSibling && after.previousSibling.nodeName === 'BR'
				? after.previousSibling
				: after
		info.insertBefore(document.createTextNode(' · '), before)
		info.insertBefore(closing, before)
	}

	/**
	 * Untick Remember me once, when the set says its default is off and the
	 * form first shows it ticked. Pressing the box keeps Nextcloud's form
	 * state in step with what is drawn.
	 *
	 * @param {Element} box The login card.
	 * @param {object} copy The copy.
	 * @spec openspec/changes/login-aside-board-details/specs/workplace-layout/spec.md
	 */
	function rememberDefault(box, copy) {
		if (
			text(copy, 'rememberDefault') !== 'off'
			|| box.hasAttribute('data-thematiq-remember-default')
		) {
			return
		}
		var input = box.querySelector(
			'.login-form [data-login-form-input-rememberme] input[type="checkbox"]',
		)
		if (input === null) {
			return
		}
		box.setAttribute('data-thematiq-remember-default', '')
		if (input.checked) {
			input.click()
		}
	}

	/**
	 * The device login's twin at the top of the footer: a link with a phone
	 * icon that presses the card's button. Drawn once; gone again when the
	 * card has no device login.
	 *
	 * @param {Element} box The login card.
	 * @spec openspec/changes/login-aside-board-details/specs/workplace-layout/spec.md
	 */
	function placeDeviceLink(box) {
		var footer = document.querySelector('body > footer.guest-box')
		if (footer === null) {
			return
		}
		var button = box.querySelector(DEVICE_BUTTON)
		var link = footer.querySelector(':scope > .' + DEVICE)
		if (button === null) {
			if (link !== null) {
				link.parentNode.removeChild(link)
			}
			return
		}
		if (link === null) {
			link = document.createElement('a')
			link.className = DEVICE
			link.href = '#'
			link.addEventListener('click', function (event) {
				event.preventDefault()
				var current = document.querySelector(
					'.guest-content .guest-box.login-box ' + DEVICE_BUTTON,
				)
				if (current !== null) {
					current.click()
				}
			})
			footer.insertBefore(link, footer.firstChild)
		}
		var words = button.querySelector('.button-vue__text') || button
		var value = (words.textContent || '').trim()
		if (link.textContent !== value) {
			link.textContent = value
		}
	}

	/**
	 * With `resetPlace: beside_password`, the lost password link beside the
	 * password label, as the board draws it: a link of our own on the label's
	 * row that clicks Nextcloud's button, which the stylesheet then hides.
	 * Nextcloud keeps owning the button and the reset form behind it.
	 *
	 * @param {Element} box The login card.
	 * @param {object} copy The copy.
	 * @spec openspec/changes/login-hex-wave/specs/login-hex-wave/spec.md
	 */
	function placeResetLink(box, copy) {
		var beside = text(copy, 'resetPlace') === 'beside_password'
		var button = beside ? box.querySelector('#lost-password') : null
		var password = box.querySelector('.login-form #password')
		var field = password ? password.closest('.input-field') : null
		var link = box.querySelector('.' + RESET)
		if (button === null || field === null) {
			if (link !== null) {
				link.parentNode.removeChild(link)
			}
			box.removeAttribute('data-thematiq-login-reset')
			return
		}
		if (link !== null && link.parentNode !== field) {
			link.parentNode.removeChild(link)
			link = null
		}
		if (link === null) {
			link = document.createElement('a')
			link.className = RESET
			link.href = '#'
			link.addEventListener('click', function (event) {
				event.preventDefault()
				var current = document.querySelector(
					'.guest-content .guest-box.login-box #lost-password',
				)
				if (current !== null) {
					current.click()
				}
			})
			field.appendChild(link)
		}
		var words = button.querySelector('.button-vue__text') || button
		setText(link, (words.textContent || '').trim())
		if (box.getAttribute('data-thematiq-login-reset') !== 'beside') {
			box.setAttribute('data-thematiq-login-reset', 'beside')
		}
	}

	/**
	 * A failed sign-in: Nextcloud writes its message under the password field,
	 * and the copy's `errorTitle` / `errorBody` draw the banner the board puts
	 * at the top of the form, right under the headline. The banner goes again
	 * once Nextcloud clears its error.
	 *
	 * @param {Element} box The login card.
	 * @param {object} copy The copy.
	 * @spec openspec/changes/conduction-new-signin/specs/workplace-layout/spec.md
	 */
	function placeErrorBanner(box, copy) {
		var title = text(copy, 'errorTitle')
		var body = text(copy, 'errorBody')
		var failed = box.querySelector(
			'.login-form .input-field__helper-text-message--error',
		)
		var banner = box.querySelector('.' + ERROR)
		var fieldset = box.querySelector('.login-form fieldset')
		if (failed === null || fieldset === null || (title === '' && body === '')) {
			if (banner !== null) {
				banner.parentNode.removeChild(banner)
			}
			return
		}
		if (banner === null) {
			banner = buildErrorBanner(title, body)
		}
		var headline = fieldset.querySelector('.login-form__headline')
		var anchor = headline ? headline.nextSibling : fieldset.firstChild
		if (banner.parentNode !== fieldset || banner.previousSibling !== headline) {
			fieldset.insertBefore(banner, anchor)
		}
	}

	/**
	 * The alert that replaces Nextcloud's bare failure line.
	 *
	 * @param {string} title The bold headline.
	 * @param {string} body The explanation.
	 * @return {Element} The banner, not yet placed.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function buildErrorBanner(title, body) {
		var banner = document.createElement('div')
		banner.className = ERROR
		banner.setAttribute('role', 'alert')
		appendText(banner, 'strong', ERROR + '__title', title)
		appendText(banner, 'span', ERROR + '__body', body)
		return banner
	}

	/**
	 * Apply the copy now and whenever the card re-renders.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function thematiqLoginCopyMain() {
		var copy = readCopy()
		if (copy === null) {
			return
		}
		writeFooter(copy)
		placeBrand(copy)
		placeAside(copy)

		var apply = function () {
			var box = document.querySelector('.guest-content .guest-box.login-box')
			if (box === null) {
				return
			}
			var intro = placeIntro(box, copy)
			placeAlternatives(box, intro, copy)
			labelUsername(box, copy)
			labelCard(box, copy)
			labelPasswordToggle(box, copy)
			labelActions(box, copy)
			placeParts(box, copy)
			rememberDefault(box, copy)
			placeDeviceLink(box)
			placeResetLink(box, copy)
			placeErrorBanner(box, copy)
		}

		apply()
		var root = document.querySelector('.guest-content') || document.body
		if (typeof MutationObserver === 'function') {
			new MutationObserver(apply).observe(root, {
				childList: true,
				subtree: true,
			})
		}
	}
})()
