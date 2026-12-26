/**
 * @vitest-environment jsdom
 *
 * Talk bot avatars: js/talk-bot-avatars.js draws a bot's avatar instead of
 * Talk's `>_` icon, recognising the bot by the author line of its group.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-talk-conversations-show-the-avatar-of-a-bot
 */

import { afterEach, describe, expect, it, vi } from 'vitest'

const WEATHER = '/apps/thematiq/api/talk-bot-avatars/a78f?v=1'
const PRO = '/apps/thematiq/api/talk-bot-avatars/c0ff?v=2'

function installState(state) {
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				app === 'thematiq'
				&& key === 'talk-bot-avatars'
				&& state !== undefined
					? state
					: fallback,
		},
	}
}

async function loadScript() {
	vi.resetModules()
	await import('../../js/talk-bot-avatars.js?t=' + Math.random())
	await tick()
}

function tick() {
	return new Promise((resolve) => setTimeout(resolve, 5))
}

// A message group as Talk draws it: the avatar, then the author line. Talk's
// author line is an `li` inside the group's `li`, which Vue can build but the
// HTML parser cannot (it closes the group first), so here it is a `div`.
function group(author, icon) {
	const avatar =
		icon === 'bot'
			? '<div class="avatar bot">&gt;_</div>'
			: '<img class="avatar" alt="">'
	return (
		'<li class="wrapper incoming"><div class="messages__avatar-wrapper">'
		+ '<div class="avatar-wrapper messages__avatar"><span class="avatardiv">'
		+ avatar
		+ '</span></div></div>'
		+ '<div class="messages__content"><div class="messages__author">'
		+ author
		+ '</div><ul class="messages"><li class="message">Hi</li></ul></div></li>'
	)
}

function chat(groups) {
	return '<ul class="messages-list">' + groups.join('') + '</ul>'
}

function icons() {
	return [...document.querySelectorAll('.avatardiv > *')]
}

describe('js/talk-bot-avatars.js', () => {
	afterEach(() => {
		if (window.thematiqTalkBotAvatarsObserver) {
			window.thematiqTalkBotAvatarsObserver.disconnect()
			delete window.thematiqTalkBotAvatarsObserver
		}
		document.body.innerHTML = ''
		delete global.OCP
	})

	it('draws the avatar of a bot that has one and leaves the other bot alone', async () => {
		document.body.innerHTML = chat([
			group('Weather Bot (Bot)', 'bot'),
			group('Deploy Bot (Bot)', 'bot'),
		])
		installState([{ name: 'Weather Bot', url: WEATHER }])
		await loadScript()

		const [weather, deploy] = icons()
		expect(weather.getAttribute('data-thematiq-bot-avatar')).toBe(WEATHER)
		expect(weather.style.getPropertyValue('background-image')).toBe(
			'url("' + WEATHER + '")',
		)
		expect(weather.style.getPropertyPriority('background-image')).toBe(
			'important',
		)
		expect(weather.textContent).toBe('>_')
		expect(deploy.hasAttribute('data-thematiq-bot-avatar')).toBe(false)
		expect(deploy.getAttribute('style')).toBeNull()
	})

	it('draws the avatar on a group Talk adds later', async () => {
		document.body.innerHTML = chat([group('Deploy Bot (Bot)', 'bot')])
		installState([{ name: 'Weather Bot', url: WEATHER }])
		await loadScript()

		document
			.querySelector('.messages-list')
			.insertAdjacentHTML('beforeend', group('Weather Bot (Bot)', 'bot'))
		await tick()

		const added = icons()[1]
		expect(added.getAttribute('data-thematiq-bot-avatar')).toBe(WEATHER)
	})

	it('matches the whole name, and the longest name before a suffix', async () => {
		document.body.innerHTML = chat([
			group('Weather Bot Pro (Bot)', 'bot'),
			group('Weather Bot (Beta) (Bot)', 'bot'),
			group('Weather Bot', 'bot'),
		])
		installState([
			{ name: 'Weather Bot', url: WEATHER },
			{ name: 'Weather Bot (Beta)', url: PRO },
		])
		await loadScript()

		const [pro, beta, plain] = icons()
		expect(pro.hasAttribute('data-thematiq-bot-avatar')).toBe(false)
		expect(beta.getAttribute('data-thematiq-bot-avatar')).toBe(PRO)
		expect(plain.getAttribute('data-thematiq-bot-avatar')).toBe(WEATHER)
	})

	it('leaves a person with the name of a bot alone', async () => {
		document.body.innerHTML = chat([group('Weather Bot', 'person')])
		installState([{ name: 'Weather Bot', url: WEATHER }])
		await loadScript()

		expect(document.querySelector('[data-thematiq-bot-avatar]')).toBeNull()
	})

	it('puts Talk’s icon back when the group gets another author', async () => {
		document.body.innerHTML = chat([group('Weather Bot (Bot)', 'bot')])
		installState([{ name: 'Weather Bot', url: WEATHER }])
		await loadScript()

		document.querySelector('.messages__author').textContent = 'Deploy Bot (Bot)'
		await tick()

		const icon = icons()[0]
		expect(icon.hasAttribute('data-thematiq-bot-avatar')).toBe(false)
		expect(icon.style.getPropertyValue('background-image')).toBe('')
	})

	it('does nothing and watches nothing without avatars', async () => {
		document.body.innerHTML = chat([group('Weather Bot (Bot)', 'bot')])
		installState([{ name: '', url: WEATHER }, null, 'x'])
		await loadScript()

		expect(window.thematiqTalkBotAvatarsObserver).toBeUndefined()
		expect(document.querySelector('[data-thematiq-bot-avatar]')).toBeNull()
	})
})
