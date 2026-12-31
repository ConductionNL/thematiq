/**
 * @vitest-environment jsdom
 *
 * js/header-search.js, the Ask tab: suggestions ask, a question is scheduled
 * as a Context Chat task and polled, the answer is text (never markup) with
 * numbered source chips, closing cancels, and a 429 or a failed task says so.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const PAGE =
	'<header id="header"><div class="header-end">'
	+ '<div class="unified-search-menu"><button>Unified search</button></div>'
	+ '</div></header>'

let STATE = {
	enabled: true,
	askAvailable: true,
	assistantEnabled: true,
	suggestions: ['Which of my documents mention the budget?', 'Summarise the latest meeting notes'],
}

const BASE_STATE = { ...STATE }
let calls
let scheduleStatus
let taskReplies
let added

/**
 * A fetch that serves scheduling, polling and cancelling.
 *
 * @param {string} url The URL.
 * @param {object} [options] The fetch options.
 * @return {Promise<object>} A response.
 */
function fakeFetch(url, options = {}) {
	calls.push({ url, method: options.method || 'GET', body: options.body ? JSON.parse(options.body) : null })
	const answer = (status, data) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve({ ocs: { data } }) })
	if (url.includes('/apps/assistant/chat/sessions')) {
		return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ session: { id: 42 } }) })
	}
	if (url.includes('/apps/assistant/chat/new_message')) {
		return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) })
	}
	if (url.includes('/taskprocessing/schedule')) {
		return scheduleStatus === 200 ? answer(200, { task: { id: 7 } }) : answer(scheduleStatus, null)
	}
	if (url.includes('/taskprocessing/tasks/7/cancel')) {
		return answer(200, {})
	}
	if (url.includes('/taskprocessing/task/7')) {
		return answer(200, { task: taskReplies.shift() })
	}
	return answer(200, [])
}

const flush = async () => {
	for (let i = 0; i < 12; i++) {
		await Promise.resolve()
	}
}

/**
 * Mount the panel, open it and switch to the Ask tab.
 */
async function openAsk() {
	global.OCP = { InitialState: { loadState: () => STATE } }
	vi.resetModules()
	await import('../../js/header-search.js?t=' + Math.random())
	document.querySelector('.thematiq-header-search__field').focus()
	await flush()
	document.querySelector('.thematiq-header-search__tab--ask').click()
}

const ask = async (question) => {
	const input = document.querySelector('.thematiq-header-search__field')
	input.value = question
	input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
	await flush()
}

const successful = (output, sources) => ({ status: 'STATUS_SUCCESSFUL', output: { output, sources } })

describe('the search panel, Ask AI', () => {
	beforeEach(() => {
		vi.useFakeTimers()
		document.body.innerHTML = PAGE
		STATE = { ...BASE_STATE }
		calls = []
		scheduleStatus = 200
		taskReplies = []
		global.t = (app, text) => text
		global.fetch = vi.fn(fakeFetch)
		added = []
		const original = document.addEventListener.bind(document)
		vi.spyOn(document, 'addEventListener').mockImplementation((type, listener, options) => {
			if (type !== 'DOMContentLoaded') {
				added.push([type, listener])
			}
			original(type, listener, options)
		})
	})

	afterEach(() => {
		added.forEach(([type, listener]) => document.removeEventListener(type, listener))
		vi.restoreAllMocks()
		vi.useRealTimers()
		document.body.innerHTML = ''
		delete global.OCP
		delete global.t
		delete global.fetch
	})

	it('shows the suggestions on the Ask tab and a suggestion asks', async () => {
		await openAsk()
		const buttons = [...document.querySelectorAll('.thematiq-header-search__suggestion')]
		expect(buttons.map((b) => b.textContent)).toEqual(STATE.suggestions)

		buttons[1].click()
		await flush()

		expect(document.querySelector('.thematiq-header-search__field').value).toBe('Summarise the latest meeting notes')
		const schedule = calls.find((c) => c.url.includes('/taskprocessing/schedule'))
		expect(schedule.method).toBe('POST')
		expect(schedule.body.type).toBe('context_chat:context_chat')
		expect(schedule.body.appId).toBe('thematiq')
		expect(schedule.body.customId).toMatch(/^thematiq-search-ask:/)
		expect(schedule.body.input).toEqual({ prompt: 'Summarise the latest meeting notes', scopeType: 'none', scopeList: [], scopeListMeta: '' })
		expect(document.querySelector('.thematiq-header-search__ask').textContent).toBe('Thinking…')
	})

	it('shows the answer with numbered source chips that link to their url', async () => {
		taskReplies = [
			{ status: 'STATUS_RUNNING' },
			successful('Two documents mention the budget.', [
				JSON.stringify({ id: '1', label: 'Budget 2026', icon: '', url: '/f/1' }),
				JSON.stringify({ id: '2', label: 'Minutes', icon: '', url: '/f/2' }),
				'not json',
			]),
		]
		await openAsk()
		await ask('Which of my documents mention the budget?')
		await vi.advanceTimersByTimeAsync(1000)
		await vi.advanceTimersByTimeAsync(2000)

		const view = document.querySelector('.thematiq-header-search__ask')
		expect(view.querySelector('.thematiq-header-search__answer-text').textContent).toBe('Two documents mention the budget.')
		const chips = [...view.querySelectorAll('.thematiq-header-search__source')]
		expect(chips.map((c) => c.textContent)).toEqual(['1 Budget 2026', '2 Minutes'])
		expect(chips.map((c) => c.getAttribute('href'))).toEqual(['/f/1', '/f/2'])
	})

	it('shows an answer without sources and no Sources row', async () => {
		taskReplies = [successful('Nothing found.', [])]
		await openAsk()
		await ask('Anything?')
		await vi.advanceTimersByTimeAsync(1000)

		expect(document.querySelector('.thematiq-header-search__answer-text').textContent).toBe('Nothing found.')
		expect(document.querySelector('.thematiq-header-search__sources')).toBeNull()
	})

	it('shows markup in an answer as text and keeps bold and paragraphs', async () => {
		taskReplies = [successful('**Yes** <img src=x onerror=alert(1)>\n\nSecond paragraph', [])]
		await openAsk()
		await ask('Markup?')
		await vi.advanceTimersByTimeAsync(1000)

		const view = document.querySelector('.thematiq-header-search__answer')
		expect(view.querySelector('img')).toBeNull()
		expect(view.textContent).toContain('<img src=x onerror=alert(1)>')
		expect(view.querySelectorAll('p')).toHaveLength(2)
		expect(view.querySelector('strong').textContent).toBe('Yes')
	})

	it('cancels a running question when Escape closes the panel', async () => {
		taskReplies = [{ status: 'STATUS_RUNNING' }]
		await openAsk()
		await ask('Slow question')
		document.querySelector('.thematiq-header-search').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
		await flush()

		expect(calls.some((c) => c.method === 'POST' && c.url.includes('/taskprocessing/tasks/7/cancel'))).toBe(true)
	})

	it('says so when the rate limit is reached', async () => {
		scheduleStatus = 429
		await openAsk()
		await ask('Again')

		expect(document.querySelector('.thematiq-header-search__ask').textContent)
			.toBe('You asked many questions in a short time. Try again in a minute.')
	})

	it('says it could not answer when the task fails, with its message', async () => {
		taskReplies = [{ status: 'STATUS_FAILED', userFacingErrorMessage: 'The model is busy.' }]
		await openAsk()
		await ask('Fails')
		await vi.advanceTimersByTimeAsync(1000)

		expect(document.querySelector('.thematiq-header-search__ask').textContent)
			.toBe('Ask AI could not answer this time. The model is busy.')
	})

	it('stops after three minutes and links to the Assistant task', async () => {
		taskReplies = Array.from({ length: 80 }, () => ({ status: 'STATUS_RUNNING' }))
		await openAsk()
		await ask('Very slow')
		await vi.advanceTimersByTimeAsync(185000)

		const view = document.querySelector('.thematiq-header-search__ask')
		expect(view.textContent).toContain('This takes longer than usual. You will find the answer in the Assistant.')
		expect(view.querySelector('a').getAttribute('href')).toBe('/apps/assistant/task/view/7')
	})

	it('asks a follow-up with the last exchange in the prompt and keeps both answers', async () => {
		taskReplies = [
			successful('Two documents.', [JSON.stringify({ id: '1', label: 'Budget', icon: '', url: '/f/1' })]),
			successful('The second one.', [JSON.stringify({ id: '2', label: 'Minutes', icon: '', url: '/f/2' })]),
		]
		await openAsk()
		await ask('Which of my documents mention the budget?')
		await vi.advanceTimersByTimeAsync(1000)
		const follow = document.querySelector('.thematiq-header-search__follow-up')
		follow.value = 'And which of them is the newest?'
		follow.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
		await flush()
		await vi.advanceTimersByTimeAsync(1000)

		const prompts = calls.filter((c) => c.url.includes('/taskprocessing/schedule')).map((c) => c.body.input.prompt)
		expect(prompts[1]).toContain('Which of my documents mention the budget?')
		expect(prompts[1]).toContain('Two documents.')
		expect(prompts[1]).toContain('And which of them is the newest?')
		const view = document.querySelector('.thematiq-header-search__ask')
		expect(view.querySelectorAll('.thematiq-header-search__answer')).toHaveLength(2)
		expect([...view.querySelectorAll('.thematiq-header-search__source')].map((c) => c.textContent)).toEqual(['1 Budget', '1 Minutes'])
	})

	it('cuts the earlier exchange to 2,000 characters in a follow-up prompt', async () => {
		taskReplies = [successful('x'.repeat(5000), []), successful('ok', [])]
		await openAsk()
		await ask('Long')
		await vi.advanceTimersByTimeAsync(1000)
		const follow = document.querySelector('.thematiq-header-search__follow-up')
		follow.value = 'More'
		follow.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
		await flush()

		const prompt = calls.filter((c) => c.url.includes('/taskprocessing/schedule'))[1].body.input.prompt
		expect(prompt.length).toBeLessThan(2100)
		expect(prompt).toContain('Follow-up question: More')
	})

	it('shows no Continue in Assistant without the Assistant app', async () => {
		STATE = { ...STATE, assistantEnabled: false }
		taskReplies = [successful('Answer.', [])]
		await openAsk()
		await ask('Q')
		await vi.advanceTimersByTimeAsync(1000)

		expect(document.body.textContent).not.toContain('Continue in Assistant')
	})

	it('continues in the Assistant chat with every question and answer, then opens its session', async () => {
		STATE = { ...STATE, chatAvailable: true }
		global.OC = { webroot: '', redirect: vi.fn() }
		taskReplies = [successful('Two documents.', [JSON.stringify({ id: '1', label: 'Budget', icon: '', url: '/f/1' })])]
		await openAsk()
		await ask('Which of my documents mention the budget?')
		await vi.advanceTimersByTimeAsync(1000)
		;[...document.querySelectorAll('.thematiq-header-search__action')].find((b) => b.textContent === 'Continue in Assistant').click()
		for (let i = 0; i < 6; i++) {
			await flush()
		}

		const sessions = calls.filter((c) => c.url.includes('/chat/sessions'))
		expect(sessions[0].body).toEqual({ title: 'Which of my documents mention the budget?' })
		const messages = calls.filter((c) => c.url.includes('/chat/new_message')).map((c) => [c.method, c.body.role, c.body.content])
		expect(messages).toEqual([
			['PUT', 'human', 'Which of my documents mention the budget?'],
			['PUT', 'assistant', 'Two documents.\n\n- [Budget](/f/1)'],
		])
		expect(OC.redirect).toHaveBeenCalledWith('/apps/assistant/?sessionId=42')
		delete global.OC
	})

	it('opens the Assistant form with the last question when its chat is not available', async () => {
		global.OCA = { Assistant: { openAssistantForm: vi.fn() } }
		taskReplies = [successful('Answer.', [])]
		await openAsk()
		await ask('The question')
		await vi.advanceTimersByTimeAsync(1000)
		;[...document.querySelectorAll('.thematiq-header-search__action')].find((b) => b.textContent === 'Continue in Assistant').click()

		expect(global.OCA.Assistant.openAssistantForm).toHaveBeenCalledWith({
			appId: 'thematiq',
			taskType: 'context_chat:context_chat',
			inputs: { prompt: 'The question' },
		})
		delete global.OCA
	})

	it('says the Assistant could not be opened and keeps the conversation', async () => {
		taskReplies = [successful('Answer.', [])]
		await openAsk()
		await ask('The question')
		await vi.advanceTimersByTimeAsync(1000)
		;[...document.querySelectorAll('.thematiq-header-search__action')].find((b) => b.textContent === 'Continue in Assistant').click()

		expect(document.querySelector('.thematiq-header-search__assistant-error').textContent).toBe('The Assistant could not be opened.')
		expect(document.querySelector('.thematiq-header-search__answer-text').textContent).toBe('Answer.')
	})

	it('counts Helpful and replaces the buttons with a thank-you', async () => {
		taskReplies = [successful('Answer.', [])]
		await openAsk()
		await ask('The question')
		await vi.advanceTimersByTimeAsync(1000)
		;[...document.querySelectorAll('.thematiq-header-search__action')].find((b) => b.textContent === 'Not helpful').click()
		await flush()

		const sent = calls.find((c) => c.url.includes('/search/feedback'))
		expect(sent.method).toBe('POST')
		expect(sent.body).toEqual({ helpful: false })
		expect(document.querySelector('.thematiq-header-search__feedback').textContent).toBe('Thanks, this helps improve the answers.')
	})
})
