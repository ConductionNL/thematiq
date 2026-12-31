/**
 * Talk bot avatars: the avatar an administrator set for a Talk bot, drawn
 * instead of Talk's `>_` icon.
 *
 * TalkBotAvatarListener hands Talk pages the name and avatar address of each
 * bot that has one, as initial state (`thematiq`/`talk-bot-avatars`). Talk
 * does not write a bot's id into the page, so a bot is recognised by the
 * author line of its message group: its name alone, or followed by a suffix
 * in parentheses (`Weather Bot (Bot)`). Talk's own nodes stay in place; the
 * image goes on its `div.avatar.bot` as inline styles, so Vue keeps patching
 * them. Groups Talk draws later get their avatar too. Without avatars this
 * script does nothing and watches nothing.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-talk-conversations-show-the-avatar-of-a-bot
 */
;(function thematiqTalkBotAvatarsInit() {
	var STATE_KEY = 'talk-bot-avatars'
	var ICON = '.avatar.bot'
	var GROUP = 'li.wrapper'
	var AUTHOR = '.messages__author'
	var MARK = 'data-thematiq-bot-avatar'
	var STYLES = {
		'background-image': null,
		'background-size': 'cover',
		'background-position': 'center',
		'background-color': 'transparent',
		color: 'transparent',
		'padding-inline-start': '0',
	}

	var avatars = readAvatars()
	if (avatars.length === 0) {
		return
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqTalkBotAvatarsMain)
	} else {
		thematiqTalkBotAvatarsMain()
	}

	/**
	 * Draws once and again whenever Talk adds or changes messages.
	 */
	function thematiqTalkBotAvatarsMain() {
		draw()
		if (typeof MutationObserver === 'undefined' || !document.body) {
			return
		}
		var observer = new MutationObserver(draw)
		observer.observe(document.body, {
			childList: true,
			subtree: true,
			characterData: true,
		})
		window.thematiqTalkBotAvatarsObserver = observer
	}

	/**
	 * The avatars from the initial state, longest name first; [] when there are none.
	 *
	 * @return {Array<{name: string, url: string}>} The avatars.
	 */
	function readAvatars() {
		try {
			var state =
				window.OCP && window.OCP.InitialState
					? window.OCP.InitialState.loadState('thematiq', STATE_KEY, [])
					: []
			if (!Array.isArray(state)) {
				return []
			}
			return state
				.filter(function (avatar) {
					return (
						avatar !== null
						&& typeof avatar === 'object'
						&& typeof avatar.name === 'string'
						&& avatar.name !== ''
						&& typeof avatar.url === 'string'
						&& avatar.url !== ''
					)
				})
				.sort(function (a, b) {
					return b.name.length - a.name.length
				})
		} catch (e) {
			return []
		}
	}

	/**
	 * Brings every bot icon in line with its author. Changes nothing when an
	 * icon already shows the right image, so the observer does not wake itself.
	 */
	function draw() {
		document.querySelectorAll(ICON).forEach(drawIcon)
	}

	/**
	 * Puts the author's avatar on one bot icon, or Talk's own icon back.
	 *
	 * @param {HTMLElement} icon Talk's `div.avatar.bot`.
	 */
	function drawIcon(icon) {
		var url = urlFor(authorOf(icon))
		if (url === null) {
			if (icon.hasAttribute(MARK)) {
				icon.removeAttribute(MARK)
				Object.keys(STYLES).forEach(function (property) {
					icon.style.removeProperty(property)
				})
			}
			return
		}
		if (icon.getAttribute(MARK) === url) {
			return
		}
		icon.setAttribute(MARK, url)
		Object.keys(STYLES).forEach(function (property) {
			var value =
				property === 'background-image'
					? 'url("' + url.replace(/["\\\n\r]/g, '') + '")'
					: STYLES[property]
			icon.style.setProperty(property, value, 'important')
		})
	}

	/**
	 * The author line of the icon's message group, as Talk writes it.
	 *
	 * @param {HTMLElement} icon Talk's `div.avatar.bot`.
	 * @return {string} The author, or '' outside a message group.
	 */
	function authorOf(icon) {
		var group = icon.closest(GROUP)
		var author = group ? group.querySelector(AUTHOR) : null
		return author ? author.textContent.trim() : ''
	}

	/**
	 * The avatar address for an author line: the bot whose name is the whole
	 * line, or the longest name followed by a suffix in parentheses.
	 *
	 * @param {string} author The author line.
	 * @return {string|null} The address, or null for no bot with an avatar.
	 */
	function urlFor(author) {
		if (author === '') {
			return null
		}
		var exact = avatars.filter(function (avatar) {
			return avatar.name === author
		})[0]
		if (exact) {
			return exact.url
		}
		var suffixed = avatars.filter(function (avatar) {
			return author.indexOf(avatar.name + ' (') === 0
		})[0]
		return suffixed ? suffixed.url : null
	}
})()
