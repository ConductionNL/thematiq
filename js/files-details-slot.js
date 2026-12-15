/**
 * Files details slot: the token set's chip next to the file name in the
 * Files details sidebar, and its notes at the end of the sidebar tab they
 * name.
 *
 * FilesDetailsSlotService resolves the set's `files_details.components` for
 * the request's language and hands them over as initial state
 * (`thematiq`/`files-details-slot`); this script only draws them. Without
 * components it does nothing and watches nothing, so every set that lists
 * none keeps the sidebar exactly as Nextcloud draws it.
 *
 * Every text goes in as text, never as markup. A chip follows the open file:
 * when Nextcloud shows another file, the chip for its extension replaces the
 * old one, or none is drawn. A note is drawn once per tab, also when its tab
 * appears later.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/files-details-slot/specs/files-details-slot/spec.md
 */
;(function thematiqFilesDetailsSlotInit() {
	var STATE_KEY = 'files-details-slot'
	var NAME = '#app-sidebar-vue .app-sidebar-header__mainname'
	var CHIP = 'thematiq-files-slot-chip'
	var NOTE = 'thematiq-files-slot-note'
	var FOOTER = 'thematiq-files-slot-footer'
	var LIST = '#app-content-vue .files-list'
	var TONES = ['neutral', 'primary', 'ok', 'warn']

	var components = readComponents()
	var notes = components.filter(function (component) {
		return component.type === 'note' && typeof component.tab === 'string'
	})
	var chips = components.filter(function (component) {
		return component.type === 'chip' && Array.isArray(component.extensions)
	})
	var footer =
		components.filter(function (component) {
			return component.type === 'footer' && typeof component.text === 'string'
		})[0] || null
	var footerLine = null
	if (notes.length === 0 && chips.length === 0 && footer === null) {
		return
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqFilesDetailsSlotMain)
	} else {
		thematiqFilesDetailsSlotMain()
	}

	/**
	 * Draws once and redraws whenever the sidebar changes.
	 */
	function thematiqFilesDetailsSlotMain() {
		draw()
		if (typeof MutationObserver === 'undefined' || !document.body) {
			return
		}
		var observer = new MutationObserver(draw)
		observer.observe(document.body, {
			childList: true,
			subtree: true,
			characterData: true,
			attributes: true,
			attributeFilter: ['title'],
		})
		window.thematiqFilesDetailsSlotObserver = observer
	}

	/**
	 * The resolved components from the initial state; [] when there are none.
	 *
	 * @return {Array<object>} The components.
	 */
	function readComponents() {
		try {
			var state =
				window.OCP && window.OCP.InitialState
					? window.OCP.InitialState.loadState('thematiq', STATE_KEY, [])
					: []
			return Array.isArray(state)
				? state.filter(function (component) {
						return component !== null && typeof component === 'object'
					})
				: []
		} catch (e) {
			return []
		}
	}

	/**
	 * Brings the chip and the notes in line with the sidebar as it is now.
	 * Changes nothing when everything is already in place, so the observer
	 * does not wake itself up.
	 */
	function draw() {
		drawChip()
		notes.forEach(drawNote)
		drawFooter()
	}

	function drawFooter() {
		if (footer === null) {
			return
		}
		var list = document.querySelector(LIST)
		var next = list !== null ? list.nextElementSibling : null
		if (next !== null && next.classList.contains(FOOTER)) {
			return
		}
		if (footerLine !== null) {
			footerLine.remove()
			footerLine = null
		}
		if (list === null) {
			return
		}
		footerLine = document.createElement('p')
		footerLine.className = FOOTER
		footerLine.textContent = String(footer.text)
		list.insertAdjacentElement('afterend', footerLine)
	}

	/**
	 * The chip for the open file's extension next to its name, or none.
	 */
	function drawChip() {
		var name = document.querySelector(NAME)
		var existing = document.querySelectorAll('.' + CHIP)
		var chip = name ? chipFor(fileName(name)) : null
		var current = existing.length === 1 ? existing[0] : null
		if (
			chip !== null
			&& current !== null
			&& current.previousElementSibling === name
			&& current.textContent === chip.label
			&& current.classList.contains(CHIP + '--' + tone(chip))
		) {
			return
		}
		existing.forEach(function (element) {
			element.remove()
		})
		if (chip === null) {
			return
		}
		var element = document.createElement('span')
		element.className = CHIP + ' ' + CHIP + '--' + tone(chip)
		element.textContent = String(chip.label)
		name.insertAdjacentElement('afterend', element)
	}

	/**
	 * The open file's name as the sidebar header shows it.
	 *
	 * @param {Element} name The header's name element.
	 * @return {string} The file name.
	 */
	function fileName(name) {
		var title = name.getAttribute('title')
		return (
			title !== null && title !== '' ? title : name.textContent || ''
		).trim()
	}

	/**
	 * The first chip whose extensions include the file's, or null.
	 *
	 * @param {string} file The file name.
	 * @return {object|null} The chip.
	 */
	function chipFor(file) {
		var dot = file.lastIndexOf('.')
		if (dot < 1 || dot === file.length - 1) {
			return null
		}
		var extension = file.slice(dot + 1).toLowerCase()
		for (var i = 0; i < chips.length; i++) {
			var extensions = chips[i].extensions.map(function (value) {
				return String(value).toLowerCase()
			})
			if (
				typeof chips[i].label === 'string'
				&& extensions.indexOf(extension) !== -1
			) {
				return chips[i]
			}
		}
		return null
	}

	/**
	 * A chip's tone; neutral when it names none the styles know.
	 *
	 * @param {object} chip The chip.
	 * @return {string} The tone.
	 */
	function tone(chip) {
		return TONES.indexOf(chip.tone) !== -1 ? chip.tone : 'neutral'
	}

	/**
	 * One note at the end of its tab, once; nothing while the tab is not there.
	 *
	 * @param {object} note The note.
	 */
	function drawNote(note) {
		var tab = document.getElementById('tab-' + note.tab)
		if (!tab || tab.querySelector('.' + NOTE)) {
			return
		}
		var element = document.createElement('div')
		element.className = NOTE
		element.setAttribute('role', 'note')

		var title = document.createElement('strong')
		title.className = NOTE + '__title'
		title.textContent = String(note.title || '')
		element.appendChild(title)

		var text = document.createElement('p')
		text.className = NOTE + '__text'
		text.textContent = String(note.text || '')
		element.appendChild(text)

		if (
			typeof note.linkUrl === 'string'
			&& note.linkUrl !== ''
			&& typeof note.linkLabel === 'string'
			&& note.linkLabel !== ''
		) {
			var link = document.createElement('a')
			link.className = NOTE + '__link'
			link.href = note.linkUrl
			link.target = '_blank'
			link.rel = 'noopener noreferrer'
			link.textContent = note.linkLabel
			element.appendChild(link)
		}

		tab.appendChild(element)
	}
})()
