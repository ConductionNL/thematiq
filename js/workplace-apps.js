/**
 * The light layout's script: what the boards need that a stylesheet cannot
 * do alone. Acts only while css/workplace-layout.css is on the page (it sets
 * `--thematiq-light-layout: 1`), so the default layout is left alone.
 *
 * On every page with the light layout:
 * - The input in use: `data-thematiq-pointer` on the root while the person
 *   works with a pointer, so the sheets can leave out a focus ring that an
 *   app puts on a heading it focuses itself (a sidebar title, TbCard). A
 *   key press removes it again.
 * - The words mechanism: a board's word where the app's own differs, as a
 *   translated, quoted CSS variable (`cssString()`) a sheet shows in place of
 *   the app's text.
 *
 * Only on an app's own page, and only while that app's sheet is on it (the
 * sheet sets `--thematiq-app-layer: <app>`):
 * - Mail's empty reading pane reads "Select a conversation" (MlInbox).
 * - Calendar's new event button reads "New event" (ClMonth, ClWeek), and its
 *   week view names a day "Mon 12" (ClWeek), where the locale format writes
 *   "Mon 23/11/2026": the weekday the app wrote, then the day of the month
 *   from the column's own date, in a span the sheet styles.
 * - Calendar's head as ClWeek and ClMonth draw it: a title row opening the
 *   content with Calendar's own view menu, Today and arrows moved into it, and
 *   a month in the navigation to pick a day from; the open view and popover
 *   as root attributes for the sheet (no Unscheduled tasks sidebar on the
 *   week and month, the new event's popover as ClEventPopover).
 * - Deck's card faces as TbBoard draws them: the card's number next to its
 *   type label, the due date as a short date ("16 Oct") from the full date
 *   Deck keeps on the badge, and the number of open cards under the board
 *   title, each as a data attribute the Deck sheet shows. From the board's
 *   cards as Deck's API returns them (read on a Deck page only): the lines
 *   "From mail: <sender>" and "Project: <name>" a description starts with,
 *   shown under the title, and a label named "Priority high" shown as the
 *   priority mark.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
 * @spec openspec/specs/workplace-app-sheets/spec.md
 */
;(function thematiqWorkplaceAppsInit() {
	var POINTER = 'data-thematiq-pointer'
	var DAY_LINK =
		'.fc-timeGridWeek-view .fc-col-header-cell[data-date] .fc-col-header-cell-cushion'
	var DAY_NUMBER = 'thematiq-day-number'
	var PRIORITY_LABELS = ['priority high', 'high priority', 'prioriteit hoog']
	var deckCards = { board: null, at: 0, byId: {}, loading: false }
	var MONTHS = [
		'january',
		'february',
		'march',
		'april',
		'may',
		'june',
		'july',
		'august',
		'september',
		'october',
		'november',
		'december',
	]

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqWorkplaceAppsMain)
	} else {
		thematiqWorkplaceAppsMain()
	}

	/**
	 * A CSS string literal holding the text.
	 *
	 * @param {string} text The text.
	 * @return {string} The quoted text.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
	 */
	function cssString(text) {
		return (
			'"'
			+ String(text)
				.replace(/\\/g, '\\\\')
				.replace(/"/g, '\\"')
				.replace(/\n/g, ' ')
			+ '"'
		)
	}

	/**
	 * Write "Mon 12" on every day of Calendar's week view that still reads
	 * otherwise, the day of the month in a span of its own: ClWeek sets the
	 * number apart and marks today on the number alone.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
	 */
	function shortenDays() {
		document.querySelectorAll(DAY_LINK).forEach(function (link) {
			var date = link.closest('[data-date]').getAttribute('data-date')
			var day = /^\d{4}-\d{2}-(\d{2})$/.exec(date || '')
			var weekday = (link.textContent || '').trim().split(/\s+/)[0]
			if (day === null || weekday === '') {
				return
			}
			var number = String(Number(day[1]))
			if (!isShortened(link, weekday, number)) {
				writeShortDay(link, weekday, number)
			}
		})
	}

	/**
	 * Whether a day link already reads as the weekday and the number in a span of its own.
	 *
	 * @param {HTMLElement} link The day link.
	 * @param {string} weekday The weekday's name.
	 * @param {string} number The day of the month.
	 * @return {boolean} True when nothing is left to write.
	 */
	function isShortened(link, weekday, number) {
		var current = link.querySelector(':scope > .' + DAY_NUMBER)
		return (
			link.textContent === weekday + ' ' + number
			&& current !== null
			&& link.childNodes.length === 2
		)
	}

	/**
	 * Write a day link as the weekday and the number in a span of its own.
	 *
	 * @param {HTMLElement} link The day link.
	 * @param {string} weekday The weekday's name.
	 * @param {string} number The day of the month.
	 */
	function writeShortDay(link, weekday, number) {
		var span = document.createElement('span')
		span.className = DAY_NUMBER
		span.textContent = number
		link.textContent = weekday + ' '
		link.appendChild(span)
	}

	/**
	 * The short date ("16 Oct") of a full date Deck writes in English
	 * ("Friday, 16 October 2026 17:00" or "Friday, October 16, 2026 5:00 PM"),
	 * in the page's locale; null when the text is not such a date.
	 *
	 * @param {string} text The full date.
	 * @param {string} locale The page's locale, for example "en-GB".
	 * @return {string|null} The short date.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
	 */
	function shortDate(text, locale) {
		var parts = englishDateParts(text || '')
		if (parts === null) {
			return null
		}
		try {
			return new Intl.DateTimeFormat(locale, {
				day: 'numeric',
				month: 'short',
			}).format(new Date(parts.year, parts.month, parts.day))
		} catch (e) {
			return null
		}
	}

	/**
	 * The day, month and year of a full English date, day first or month first.
	 *
	 * @param {string} text The full date.
	 * @return {{day: number, month: number, year: number}|null} The parts, month from 0, or null when it is no such date.
	 */
	function englishDateParts(text) {
		var dayFirst = /(\d{1,2})(?:st|nd|rd|th)? ([A-Za-z]+),? (\d{4})/.exec(text)
		var monthFirst = /([A-Za-z]+) (\d{1,2}),? (\d{4})/.exec(text)
		if (dayFirst !== null && MONTHS.indexOf(dayFirst[2].toLowerCase()) >= 0) {
			return datePartsOf(dayFirst[1], dayFirst[2], dayFirst[3])
		}
		if (
			monthFirst !== null
			&& MONTHS.indexOf(monthFirst[1].toLowerCase()) >= 0
		) {
			return datePartsOf(monthFirst[2], monthFirst[1], monthFirst[3])
		}
		return null
	}

	/**
	 * The numbers of a date written as a day, a month name and a year.
	 *
	 * @param {string} day The day of the month.
	 * @param {string} monthName The English month name.
	 * @param {string} year The year.
	 * @return {{day: number, month: number, year: number}} The parts, month from 0.
	 */
	function datePartsOf(day, monthName, year) {
		return {
			day: Number(day),
			month: MONTHS.indexOf(monthName.toLowerCase()),
			year: Number(year),
		}
	}

	/**
	 * Set an attribute only when it changes, so the watcher does not wake itself.
	 *
	 * @param {Element} element The element.
	 * @param {string} name The attribute.
	 * @param {string|null} value The value, or null to remove it.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
	 */
	function setData(element, name, value) {
		if (value === null) {
			if (element.hasAttribute(name)) {
				element.removeAttribute(name)
			}
			return
		}
		if (element.getAttribute(name) !== value) {
			element.setAttribute(name, value)
		}
	}

	/**
	 * The lines "From mail: <sender>" and "Project: <name>" at the start of a
	 * card's description.
	 *
	 * @param {string} description The description.
	 * @return {{mail: string|null, project: string|null}} The values found.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
	 */
	function cardLines(description) {
		var found = { mail: null, project: null }
		var lines = String(description || '')
			.split(/\r?\n/)
			.slice(0, 4)
		lines.forEach(function (line) {
			var mail = /^\s*(?:From mail|Uit mail):\s*(.+?)\s*$/i.exec(line)
			var project = /^\s*(?:Project):\s*(.+?)\s*$/i.exec(line)
			if (mail !== null && found.mail === null) {
				found.mail = mail[1]
			} else if (project !== null && found.project === null) {
				found.project = project[1]
			}
		})
		return found
	}

	/**
	 * The initials of a name as TbBoard writes them: the first letter of the
	 * first and of the last word ("Sanne de Vries" is "SV").
	 *
	 * @param {string} name The name.
	 * @return {string} The initials.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
	 */
	function initials(name) {
		var words = String(name).trim().split(/\s+/).filter(Boolean)
		if (words.length === 0) {
			return ''
		}
		var first = words[0].charAt(0)
		var last = words.length > 1 ? words[words.length - 1].charAt(0) : ''
		return (first + last).toUpperCase()
	}

	/**
	 * Load the open board's cards from Deck's API, at most every 30 seconds
	 * (5 when a card is missing), and draw again once they are in.
	 *
	 * @param {string} board The board id.
	 * @param {boolean} force A card is missing: load after 5 seconds already.
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
	 */
	function loadDeckCards(board, force) {
		var now = Date.now()
		if (
			deckCards.loading
			|| typeof fetch !== 'function'
			|| (deckCards.board === board
				&& now - deckCards.at < (force ? 5000 : 30000))
		) {
			return
		}
		deckCards.loading = true
		fetch(deckStacksUrl(board), deckStacksRequest())
			.then(function (response) {
				return response.ok ? response.json() : null
			})
			.then(function (body) {
				deckCards = {
					board: board,
					at: Date.now(),
					byId: deckCardsById(body),
					loading: false,
				}
				drawDeckCards()
			})
			.catch(function () {
				deckCards.loading = false
				deckCards.at = Date.now()
				deckCards.board = board
			})
	}

	/**
	 * The address of a board's stacks with their cards in Deck's OCS API.
	 *
	 * @param {string} board The board id.
	 * @return {string} The address.
	 */
	function deckStacksUrl(board) {
		var webroot = (window.OC && window.OC.webroot) || ''
		return (
			webroot
			+ '/ocs/v2.php/apps/deck/api/v1.0/stacks/'
			+ encodeURIComponent(board)
			+ '?format=json'
		)
	}

	/**
	 * The fetch options for Deck's API: same origin, OCS headers and the page's request token.
	 *
	 * @return {object} The options.
	 */
	function deckStacksRequest() {
		var token =
			(window.OC && window.OC.requestToken)
			|| (document.head && document.head.getAttribute('data-requesttoken'))
			|| ''
		return {
			credentials: 'same-origin',
			headers: {
				'OCS-APIRequest': 'true',
				requesttoken: token,
				Accept: 'application/json',
			},
		}
	}

	/**
	 * The lines of every card in Deck's stacks answer, by card id, each with
	 * the initials of the people on the card.
	 *
	 * @param {object|null} body Deck's answer, or null when the request failed.
	 * @return {object} The lines by card id.
	 */
	function deckCardsById(body) {
		var stacks = body && body.ocs ? body.ocs.data : body
		var byId = {}
		;(Array.isArray(stacks) ? stacks : []).forEach(function (stack) {
			;(stack.cards || []).forEach(function (card) {
				var lines = cardLines(card.description)
				lines.people = (card.assignedUsers || []).map(function (user) {
					var who = user.participant || {}
					return initials(who.displayname || who.uid || '')
				})
				byId[String(card.id)] = lines
			})
		})
		return byId
	}

	/**
	 * Hand each Deck label's own colour to the stylesheet as `--label-color`: Deck writes it as the
	 * chip's inline background, which the chip needs for its cobalt-100 ground, so the label hex
	 * before the name reads the variable instead.
	 *
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 */
	function paintLabelColours() {
		var chips = document.querySelectorAll(
			'.app-deck .card-labels .labels li, .app-deck .vs__selected .tag, .modal-mask .vs__selected .tag',
		)
		Array.prototype.forEach.call(chips, function (chip) {
			var colour = chip.style.backgroundColor
			if (colour && chip.style.getPropertyValue('--label-color') !== colour) {
				chip.style.setProperty('--label-color', colour)
			}
		})
	}

	/**
	 * Give Deck's cards their number beside the type, their due date as a
	 * short date, and the board title the number of open cards (TbBoard).
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
	 */
	function drawDeckCards() {
		paintLabelColours()
		var root = document.documentElement
		var locale = (root.getAttribute('data-locale') || root.lang || 'en').replace(
			'_',
			'-',
		)
		var route = /\/apps\/deck\/(?:#\/)?board\/(\d+)/.exec(
			window.location.pathname + window.location.hash,
		)
		var board = route !== null ? route[1] : null
		// An open card (TbCard) is Deck's modal; the sheet reads this to leave out the name
		// Nextcloud sets over the dimmed page.
		setData(
			root,
			'data-thematiq-deck-card',
			/\/board\/\d+\/card\/\d+/.test(
				window.location.pathname + window.location.hash,
			)
				? 'open'
				: null,
		)
		if (board !== null && deckCards.board !== board) {
			loadDeckCards(board, false)
		}
		document.querySelectorAll('.app-deck .card').forEach(function (card) {
			decorateDeckCard(card, board, locale)
		})
		var title = document.querySelector('.app-deck .controls .board-title')
		if (title !== null) {
			var open = document.querySelectorAll(
				'.app-deck .stack:not(.stack--done-column) .dnd-container > .smooth-dnd-draggable-wrapper:not(.smooth-dnd-ghost)',
			).length
			var words =
				typeof n === 'function'
					? n('thematiq', '%n open card', '%n open cards', open)
					: open + ' open cards'
			setData(
				title,
				'data-thematiq-open',
				document.querySelector('.app-deck .stack') !== null ? words : null,
			)
		}
	}

	/**
	 * One Deck card: its number on the labels, the project and mail lines read
	 * from its description, the initials of its people, the priority and the
	 * due date as a short date.
	 *
	 * @param {Element} card The card.
	 * @param {string|null} board The open board's id.
	 * @param {string} locale The page's locale.
	 */
	function decorateDeckCard(card, board, locale) {
		var number = card.querySelector('.cardid span')
		var text = number !== null ? (number.textContent || '').trim() : ''
		var labels = card.querySelector('.card-labels .labels')
		if (labels !== null) {
			setData(labels, 'data-thematiq-number', text || null)
		}
		var id = text.replace(/[^0-9]/g, '')
		var lines = deckCards.byId[id] || null
		if (id !== '' && lines === null && board !== null) {
			loadDeckCards(board, true)
		}
		drawDeckCardLines(card, lines)
		markDeckCardPriority(card)
		var due = card.querySelector('.duedate .due')
		if (due !== null) {
			setData(
				due,
				'data-thematiq-due',
				shortDate(due.getAttribute('name'), locale),
			)
		}
	}

	/**
	 * The lines read from a card's description: its project, the mail it was
	 * made from and the initials of the people on it.
	 *
	 * @param {Element} card The card.
	 * @param {{project: string|null, mail: string|null, people: string[]}|null} lines The lines, or null while unknown.
	 */
	function drawDeckCardLines(card, lines) {
		var upper = card.querySelector('.card-upper')
		if (upper !== null) {
			setData(
				upper,
				'data-thematiq-project',
				lines !== null ? lines.project : null,
			)
		}
		var controls = card.querySelector('.card-controls')
		if (controls !== null) {
			setData(controls, 'data-thematiq-mail', deckMailLine(lines))
		}
		var people = lines !== null && lines.people ? lines.people : []
		card.querySelectorAll('.avatars .avatardiv').forEach(
			function (avatar, index) {
				setData(avatar, 'data-thematiq-initials', people[index] || null)
			},
		)
	}

	/**
	 * The "From mail" line of a card that was made from a mail.
	 *
	 * @param {{mail: string|null}|null} lines The lines read from the card's description.
	 * @return {string|null} The line, or null without a mail.
	 */
	function deckMailLine(lines) {
		if (lines === null || lines.mail === null) {
			return null
		}
		return typeof t === 'function'
			? t('thematiq', 'From mail: {sender}', { sender: lines.mail })
			: 'From mail: ' + lines.mail
	}

	/**
	 * Marks the labels that name a high priority and, when there is one, the
	 * card's label row with the words for it.
	 *
	 * @param {Element} card The card.
	 */
	function markDeckCardPriority(card) {
		var high = false
		card.querySelectorAll('.card-labels .labels li').forEach(function (label) {
			var priority =
				PRIORITY_LABELS.indexOf(
					(label.textContent || '').trim().toLowerCase(),
				) >= 0
			high = high || priority
			setData(label, 'data-thematiq-priority', priority ? 'high' : null)
		})
		var head = card.querySelector('.card-labels')
		if (head !== null) {
			setData(
				head,
				'data-thematiq-priority',
				high
					? typeof t === 'function'
						? t('thematiq', 'Priority high')
						: 'Priority high'
					: null,
			)
		}
	}

	/**
	 * The date an address names: today for "now", else the day written as YYYY-MM-DD.
	 *
	 * @param {string} text `now` or YYYY-MM-DD.
	 * @param {Date} today Today, for "now".
	 * @return {Date} The date, at midnight.
	 */
	function routeDate(text, today) {
		if (text === 'now') {
			return new Date(today.getFullYear(), today.getMonth(), today.getDate())
		}
		var parts = text.split('-')
		return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
	}

	/**
	 * The view and the date of the Calendar page, from its address
	 * (`/apps/calendar/<view>/<now|YYYY-MM-DD>/...`); null elsewhere.
	 *
	 * @param {string} pathname The page's path.
	 * @param {Date} today Today, for "now".
	 * @return {{view: string, date: Date, prefix: string, popover: string}|null} The route.
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 */
	function calendarRoute(pathname, today) {
		var match =
			/^(.*\/apps\/calendar)\/([a-zA-Z]+)\/(now|\d{4}-\d{2}-\d{2})(\/.*)?$/.exec(
				pathname,
			)
		if (match === null) {
			return null
		}
		var date = routeDate(match[3], today)
		return {
			view: match[2],
			date: date,
			prefix: match[1],
			popover: popoverOf(match[4] || ''),
		}
	}

	/**
	 * The popover an address opens: `new` or `edit`, or '' when it opens none.
	 *
	 * @param {string} rest The address after the date.
	 * @return {string} The popover.
	 */
	function popoverOf(rest) {
		var popover = /^\/(new|edit)\/popover\//.exec(rest)
		return popover === null ? '' : popover[1]
	}

	/**
	 * A date as Calendar writes it in its address: YYYY-MM-DD.
	 *
	 * @param {Date} date The date.
	 * @return {string} The date.
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 */
	function ymd(date) {
		var pad = function (n) {
			return (n < 10 ? '0' : '') + n
		}
		return (
			date.getFullYear()
			+ '-'
			+ pad(date.getMonth() + 1)
			+ '-'
			+ pad(date.getDate())
		)
	}

	/**
	 * The weeks of a month as rows of seven dates, starting on the first day
	 * of the week Nextcloud's locale names (0 Sunday, 1 Monday).
	 *
	 * @param {number} year The year.
	 * @param {number} month The month, 0 to 11.
	 * @param {number} firstDay The first day of the week.
	 * @return {Array<Array<Date>>} The weeks.
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 */
	function monthWeeks(year, month, firstDay) {
		var first = new Date(year, month, 1)
		var start = new Date(year, month, 1 - ((first.getDay() - firstDay + 7) % 7))
		var weeks = []
		var day = start
		while (weeks.length === 0 || day.getMonth() === month) {
			var week = []
			for (var i = 0; i < 7; i++) {
				week.push(day)
				day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
			}
			weeks.push(week)
		}
		return weeks
	}

	/**
	 * Go to a date in Calendar's open view through Calendar's own router: the
	 * address changes and the router follows the history event.
	 *
	 * @param {{view: string, prefix: string}} route The open route.
	 * @param {Date} date The date to show.
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 */
	function calendarGo(route, date) {
		window.history.pushState(
			window.history.state,
			'',
			route.prefix + '/' + route.view + '/' + ymd(date),
		)
		window.dispatchEvent(
			new PopStateEvent('popstate', { state: window.history.state }),
		)
	}

	/**
	 * Calendar's head as ClWeek and ClMonth draw it. The content opens with a
	 * title row: the month in semibold with the year in muted text, the week
	 * number in the week view, then Calendar's own view menu, Today and its
	 * two arrows, moved out of the navigation (they keep working as they are).
	 * The navigation holds "New event" and a month to pick a day from. The
	 * root carries the open view and which popover is open, for the sheet.
	 *
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 */
	function drawCalendarHead() {
		var root = document.documentElement
		var route = calendarRoute(window.location.pathname, new Date())
		setData(root, 'data-thematiq-calendar-view', route ? route.view : null)
		setData(
			root,
			'data-thematiq-calendar-popover',
			route && route.popover ? route.popover : null,
		)
		var wrapper = document.querySelector('.app-calendar .calendar-wrapper')
		var header = document.querySelector(
			'.app-calendar #app-navigation-vue .app-navigation-header',
		)
		if (route === null || wrapper === null || header === null) {
			return
		}
		var locale = (document.documentElement.lang || 'en').replace('_', '-')

		var row = calendarTitleRow(wrapper)
		var heading = row.querySelectorAll('h2 > span')
		setTextIfChanged(heading[0], calendarMonthName(locale, route.date))
		setTextIfChanged(heading[1], String(route.date.getFullYear()))
		setTextIfChanged(row.children[1], calendarWeekWords(route))
		moveCalendarTools(row.children[2], header)

		drawMiniMonth(header, route, locale)
	}

	/**
	 * Calendar's title row, made once in front of the calendar wrapper's content.
	 *
	 * @param {Element} wrapper Calendar's wrapper.
	 * @return {Element} The title row.
	 */
	function calendarTitleRow(wrapper) {
		var row = wrapper.querySelector(':scope > .thematiq-calendar-title')
		if (row === null) {
			row = document.createElement('div')
			row.className = 'thematiq-calendar-title'
			row.innerHTML =
				'<h2><span></span> <span></span></h2><span></span><div></div>'
			wrapper.insertBefore(row, wrapper.firstChild)
		}
		return row
	}

	/**
	 * Sets a node's text only when it differs, so the observers watching the
	 * page see no change.
	 *
	 * @param {Element} node The node.
	 * @param {string} text The text it should hold.
	 */
	function setTextIfChanged(node, text) {
		if (node.textContent !== text) {
			node.textContent = text
		}
	}

	/**
	 * The long month name of a date with a capital first letter.
	 *
	 * @param {string} locale The page's locale.
	 * @param {Date} date The date.
	 * @return {string} The month name.
	 */
	function calendarMonthName(locale, date) {
		var month = new Intl.DateTimeFormat(locale, { month: 'long' }).format(date)
		return month.charAt(0).toUpperCase() + month.slice(1)
	}

	/**
	 * "Week 12" in the week view, read from the date picker's text; empty in any
	 * other view or without a picker.
	 *
	 * @param {{view: string}} route The open route.
	 * @return {string} The words for the week.
	 */
	function calendarWeekWords(route) {
		var picker = document.querySelector(
			'.app-calendar .datepicker-button-section .dp__input',
		)
		var week =
			route.view === 'timeGridWeek' && picker
				? /\d+/.exec(picker.value || '')
				: null
		if (!week) {
			return ''
		}
		var template = typeof t === 'function' ? t('thematiq', 'Week %s') : 'Week %s'
		return template.replace('%s', week[0])
	}

	/**
	 * Moves Calendar's view menu, Today and arrows out of the navigation into
	 * the title row's tools, keeping their order.
	 *
	 * @param {Element} tools The tools cell of the title row.
	 * @param {Element} header Calendar's navigation head.
	 */
	function moveCalendarTools(tools, header) {
		var section = header.querySelector('.new-event-today-view-section')
		var views = section
			? section.querySelector(':scope > :not(.new-event):not(.today)')
			: null
		var today = header.querySelector('.today')
		var arrows = header.querySelector('.datepicker-button-section')
		;[views, today, arrows].forEach(function (control, index) {
			if (control && tools.children[index] !== control) {
				tools.insertBefore(control, tools.children[index] || null)
			}
		})
	}

	/**
	 * The month in Calendar's navigation (ClNav): the month's name between two
	 * arrows that page through the months, the week days, and the days, each a
	 * button that shows that day in the open view. Today carries the primary,
	 * the shown day is marked current, the shown week has its tint.
	 *
	 * @param {Element} header Calendar's navigation head.
	 * @param {{view: string, date: Date, prefix: string}} route The open route.
	 * @param {string} locale The page's locale.
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 */
	function drawMiniMonth(header, route, locale) {
		var box = header.querySelector(':scope > .thematiq-calendar-month')
		if (box === null) {
			box = buildMiniMonth(header, locale)
		}
		var routeKey = route.view + ymd(route.date)
		if (box.thematiqRouteKey !== routeKey) {
			box.thematiqRouteKey = routeKey
			box.thematiqMonth = new Date(
				route.date.getFullYear(),
				route.date.getMonth(),
				1,
			)
		}
		box.thematiqRoute = route
		var shown = box.thematiqMonth
		var todayKey = ymd(new Date())
		var key = routeKey + ymd(shown) + todayKey + locale
		if (box.thematiqKey === key) {
			return
		}
		box.thematiqKey = key

		var name = new Intl.DateTimeFormat(locale, {
			month: 'long',
			year: 'numeric',
		}).format(shown)
		box.setAttribute('aria-label', name)
		box.firstChild.children[1].textContent = name
		var firstDay = typeof window.firstDay === 'number' ? window.firstDay : 1
		var weeks = monthWeeks(shown.getFullYear(), shown.getMonth(), firstDay)
		drawMiniMonthWeekDays(box, weeks[0], locale)
		drawMiniMonthDays(box, weeks, route, todayKey, locale)
	}

	/**
	 * The mini month's frame with its two arrows and the click on a day, added
	 * to Calendar's navigation head once.
	 *
	 * @param {Element} header Calendar's navigation head.
	 * @param {string} locale The page's locale.
	 * @return {Element} The new month box.
	 */
	function buildMiniMonth(header, locale) {
		var box = document.createElement('div')
		box.className = 'thematiq-calendar-month'
		box.setAttribute('role', 'group')
		box.innerHTML =
			'<div><button type="button"></button><span></span><button type="button"></button></div><div></div><div></div>'
		header.appendChild(box)
		var label = function (text) {
			return typeof t === 'function' ? t('calendar', text) : text
		}
		var page = function (step) {
			return function () {
				var shown = box.thematiqMonth
				box.thematiqMonth = new Date(
					shown.getFullYear(),
					shown.getMonth() + step,
					1,
				)
				box.thematiqKey = ''
				drawMiniMonth(header, box.thematiqRoute, locale)
			}
		}
		var arrowButtons = box.firstChild.querySelectorAll('button')
		arrowButtons[0].setAttribute('aria-label', label('Previous month'))
		arrowButtons[0].textContent = '‹'
		arrowButtons[0].addEventListener('click', page(-1))
		arrowButtons[1].setAttribute('aria-label', label('Next month'))
		arrowButtons[1].textContent = '›'
		arrowButtons[1].addEventListener('click', page(1))
		box.lastChild.addEventListener('click', function (event) {
			var day = event.target.closest('button[data-date]')
			if (day !== null) {
				var parts = day.getAttribute('data-date').split('-')
				calendarGo(
					box.thematiqRoute,
					new Date(
						Number(parts[0]),
						Number(parts[1]) - 1,
						Number(parts[2]),
					),
				)
			}
		})
		return box
	}

	/**
	 * The narrow week day names above the days of the mini month.
	 *
	 * @param {Element} box The month box.
	 * @param {Date[]} firstWeek The days of the month's first week.
	 * @param {string} locale The page's locale.
	 */
	function drawMiniMonthWeekDays(box, firstWeek, locale) {
		var dayName = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })
		box.children[1].innerHTML = ''
		firstWeek.forEach(function (date) {
			var span = document.createElement('span')
			span.textContent = dayName.format(date)
			box.children[1].appendChild(span)
		})
	}

	/**
	 * The weeks of the mini month, a row each, with every day a button that
	 * shows that day in the open view.
	 *
	 * @param {Element} box The month box.
	 * @param {Date[][]} weeks The weeks of the shown month.
	 * @param {{view: string, date: Date}} route The open route.
	 * @param {string} todayKey Today as ymd.
	 * @param {string} locale The page's locale.
	 */
	function drawMiniMonthDays(box, weeks, route, todayKey, locale) {
		var shown = box.thematiqMonth
		var long = new Intl.DateTimeFormat(locale, {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
		})
		var current = ymd(route.date)
		box.lastChild.innerHTML = ''
		weeks.forEach(function (days) {
			var row = document.createElement('div')
			var keys = days.map(ymd)
			if (route.view === 'timeGridWeek' && keys.indexOf(current) !== -1) {
				row.setAttribute('data-thematiq-shown', '')
			}
			days.forEach(function (date, index) {
				var button = document.createElement('button')
				button.type = 'button'
				button.setAttribute('data-date', keys[index])
				button.setAttribute('aria-label', long.format(date))
				button.textContent = String(date.getDate())
				if (date.getMonth() !== shown.getMonth()) {
					button.setAttribute('data-thematiq-other', '')
				}
				if (keys[index] === todayKey) {
					button.setAttribute('data-thematiq-today', '')
				}
				if (keys[index] === current) {
					button.setAttribute('aria-current', 'date')
				}
				row.appendChild(button)
			})
			box.lastChild.appendChild(row)
		})
	}

	/**
	 * Whether this page is the app's own page with the app's sheet on it.
	 *
	 * @param {string} app The app id: mail, calendar or deck.
	 * @param {string} layer The app layer the page's sheets name.
	 * @return {boolean} True on that app's page with its sheet.
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 */
	function onAppPage(app, layer) {
		return (
			layer === app
			&& document.querySelector(
				'#content.app-' + app + ', #content-vue.app-' + app,
			) !== null
		)
	}

	/**
	 * Mark the input in use and set an app's words, on every page with the
	 * light layout; keep Calendar's day names short and Deck's card faces drawn
	 * on their own pages only.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 */
	function thematiqWorkplaceAppsMain() {
		var root = document.documentElement
		var style = getComputedStyle(root)
		if (style.getPropertyValue('--thematiq-light-layout').trim() !== '1') {
			return
		}
		var layer = style.getPropertyValue('--thematiq-app-layer').trim()

		document.addEventListener(
			'pointerdown',
			function () {
				root.setAttribute(POINTER, '')
			},
			true,
		)
		document.addEventListener(
			'keydown',
			function () {
				root.removeAttribute(POINTER)
			},
			true,
		)

		var mail = onAppPage('mail', layer)
		var calendar = onAppPage('calendar', layer)
		var deck = onAppPage('deck', layer)
		if (typeof t === 'function') {
			if (mail) {
				root.style.setProperty(
					'--thematiq-mail-empty-title',
					cssString(t('thematiq', 'Select a conversation')),
				)
			}
			if (calendar) {
				root.style.setProperty(
					'--thematiq-calendar-new-event',
					cssString(t('thematiq', 'New event')),
				)
				// The quick popover's field labels, as ClEventPopover writes them.
				root.style.setProperty(
					'--thematiq-calendar-label-title',
					cssString(t('thematiq', 'Title')),
				)
				root.style.setProperty(
					'--thematiq-calendar-label-calendar',
					cssString(t('thematiq', 'Calendar')),
				)
			}
		}

		if (!calendar && !deck) {
			return
		}
		var redraw = calendar
			? function () {
					shortenDays()
					drawCalendarHead()
				}
			: drawDeckCards
		redraw()
		if (typeof MutationObserver === 'function') {
			var queued = false
			// One watcher per page, even when the script is evaluated again.
			if (window.thematiqWorkplaceAppsObserver) {
				window.thematiqWorkplaceAppsObserver.disconnect()
			}
			window.thematiqWorkplaceAppsObserver = new MutationObserver(function () {
				if (queued) {
					return
				}
				queued = true
				window.requestAnimationFrame(function () {
					queued = false
					redraw()
				})
			})
			var watch = { childList: true, subtree: true, characterData: true }
			if (deck) {
				// Deck writes a changed due date into the badge's name attribute.
				watch.attributes = true
				watch.attributeFilter = ['name']
			}
			window.thematiqWorkplaceAppsObserver.observe(document.body, watch)
		}
	}
})()
