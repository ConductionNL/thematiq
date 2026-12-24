/**
 * Talk bot avatars: one row per bot installed in Nextcloud Talk, with its
 * avatar, an upload button and a remove button. The rows look like the
 * workspace images above them.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
 */
;(function thematiqTalkBotAvatarsAdminInit() {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqWhenVisible)
	} else {
		thematiqWhenVisible()
	}

	/**
	 * Load the block now when it is on screen, else once its panel opens: a closed
	 * panel asks the server for nothing (PERF-HANDOFF thematiq Theming settings).
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 * @return {Promise|undefined} The request when it started at once.
	 */
	function thematiqWhenVisible() {
		var block = document.getElementById('nldesign-talk-bot-avatars-list')
		if (typeof window.ThematiqWhenShown !== 'function') {
			return thematiqTalkBotAvatarsAdminMain()
		}
		return window.ThematiqWhenShown(block, thematiqTalkBotAvatarsAdminMain)
	}

	/**
	 * Load the block and wire it.
	 *
	 * @return {Promise|undefined} The request.
	 */
	function thematiqTalkBotAvatarsAdminMain() {
		var list = document.getElementById('nldesign-talk-bot-avatars-list')
		var feedback = document.getElementById('nldesign-talk-bot-avatars-feedback')
		if (!list || !feedback || typeof OC === 'undefined') {
			return undefined
		}
		var base = OC.generateUrl('/apps/thematiq/settings/talk-bot-avatars')

		function request(url, options) {
			options = options || {}
			options.headers = Object.assign(
				{ requesttoken: OC.requestToken },
				options.headers || {},
			)
			// An answer that is not JSON (Nextcloud's 404 page) counts as a failure with an empty body.
			return fetch(url, options).then(function (res) {
				return res
					.json()
					.catch(function () {
						return {}
					})
					.then(function (body) {
						return { ok: res.ok, body: body }
					})
			})
		}

		function hintText(bot) {
			var actor = t('thematiq', 'Actor id: {id}', {
				id: 'bot-' + bot.urlHash,
			})
			return bot.description ? bot.description + ' · ' + actor : actor
		}

		function row(bot) {
			var id = 'nldesign-talk-bot-avatars-' + bot.urlHash
			var wrap = document.createElement('div')
			wrap.className = 'nldesign-workspace-icons__row'
			wrap.dataset.bot = bot.urlHash
			var label = document.createElement('label')
			label.id = id + '-label'
			label.setAttribute('for', id)
			label.textContent = bot.name
			var hint = document.createElement('span')
			hint.className = 'settings-hint'
			hint.id = id + '-hint'
			hint.textContent = hintText(bot)
			var preview = document.createElement('span')
			preview.className = 'nldesign-workspace-icons__preview'
			if (bot.avatar) {
				var img = document.createElement('img')
				img.src = bot.avatar
				img.alt = ''
				preview.appendChild(img)
			} else {
				preview.textContent = t(
					'thematiq',
					"Not set: Talk's own icon is used.",
				)
			}
			var input = document.createElement('input')
			input.type = 'file'
			input.id = id
			input.hidden = true
			input.accept = 'image/png,image/jpeg,image/webp,image/svg+xml'
			var pick = document.createElement('button')
			pick.type = 'button'
			pick.className = 'button'
			pick.id = id + '-btn'
			pick.dataset.thematiqIcon = 'image'
			pick.setAttribute('aria-labelledby', label.id + ' ' + pick.id)
			pick.setAttribute('aria-describedby', hint.id)
			pick.textContent = t('thematiq', 'Choose image')
			pick.addEventListener('click', function () {
				input.click()
			})
			input.addEventListener('change', function () {
				if (!input.files || input.files.length === 0) {
					return
				}
				var form = new FormData()
				form.append('file', input.files[0])
				request(base + '/' + encodeURIComponent(bot.urlHash), {
					method: 'POST',
					body: form,
				}).then(function (result) {
					feedback.textContent = result.ok
						? t('thematiq', 'Avatar saved.')
						: result.body.error
					load()
				})
			})
			wrap.appendChild(label)
			if (bot.avatar && bot.fileName) {
				var file = document.createElement('span')
				file.className =
					'nldesign-app-brand-logo nldesign-workspace-icons__file'
				file.textContent = bot.fileName
				wrap.appendChild(file)
			}
			wrap.appendChild(preview)
			wrap.appendChild(input)
			wrap.appendChild(pick)
			if (bot.avatar) {
				var remove = document.createElement('button')
				remove.type = 'button'
				remove.className = 'button'
				remove.id = id + '-remove'
				remove.setAttribute('aria-labelledby', remove.id + ' ' + label.id)
				remove.textContent = t('thematiq', 'Remove')
				remove.addEventListener('click', function () {
					request(base + '/' + encodeURIComponent(bot.urlHash), {
						method: 'DELETE',
					}).then(function (result) {
						feedback.textContent = result.ok
							? t('thematiq', 'Avatar removed.')
							: result.body.error
						load()
					})
				})
				wrap.appendChild(remove)
			}
			wrap.appendChild(hint)
			return wrap
		}

		function message(text) {
			var hint = document.createElement('p')
			hint.className = 'settings-hint'
			hint.textContent = text
			return hint
		}

		function load() {
			return request(base)
				.catch(function () {
					return { ok: false, body: {} }
				})
				.then(render)
		}

		function render(result) {
			var status = result.body
			list.textContent = ''
			if (!result.ok) {
				list.appendChild(
					message(
						t(
							'thematiq',
							'The Talk bots could not be loaded. Reload the page in a while; a new Nextcloud route can take up to an hour to be known.',
						),
					),
				)
				return
			}
			if (!status.talk) {
				list.appendChild(
					message(t('thematiq', 'Nextcloud Talk is not installed.')),
				)
				return
			}
			if (!Array.isArray(status.bots) || status.bots.length === 0) {
				list.appendChild(
					message(t('thematiq', 'No bots are installed in Talk.')),
				)
				return
			}
			status.bots.forEach(function (bot) {
				list.appendChild(row(bot))
			})
		}

		return load()
	}
})()
