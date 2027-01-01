/**
 * Audit-log value formatting — the four pure functions the panel renders with.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * Lifted out of admin.js so they can be unit-tested. They were written inside
 * a closure with no export, which is why three of them shipped with no test at
 * all and "1 entries" reached review: the only way to exercise them was to
 * open the settings page and read it.
 *
 * ThemingAuditService never stores a whole value — an array is reduced to its
 * count and a CSS payload to a length plus a digest — so everything here is
 * turning an ALREADY-SUMMARISED value into a sentence, not summarising.
 *
 * Dual-mode like js/lib/layerSwap.js: module.exports under Node, a global in
 * the browser. No import/export, because this app has no bundler.
 *
 * @spec openspec/specs/theming-audit/spec.md
 */
;(function (root, factory) {
	var api = factory()
	if (typeof module !== 'undefined' && module.exports) {
		module.exports = api
	} else {
		root.ThematiqAuditFormat = api
	}
})(typeof window !== 'undefined' ? window : this, function () {
	'use strict'

	/**
	 * How many changed identities a cell prints before summarising the rest.
	 *
	 * Six fits one line at the column's width without the row growing taller
	 * than its neighbours, which is the whole reason this cap exists.
	 */
	var CHANGED_SHOWN = 6

	/**
	 * Nextcloud's own translators, shadowed locally so this module runs under
	 * Node with no globals.
	 *
	 * They keep the names t and n on purpose. tests/l10n/check-l10n.js extracts
	 * by matching the literal CALL SHAPE — the helper's name, the app id and
	 * then quoted source strings — so a differently-named wrapper makes every
	 * string in this file invisible to it. That is not hypothetical: with the
	 * wrappers named tr and plural, the +%n more key reached review absent from
	 * en.json while the check still reported OK.
	 *
	 * For the same reason this comment spells no example arguments: the scan
	 * reads comments as well as code, and a quoted sample invents a key.
	 */
	var t = function (app, key) {
		if (typeof globalThis.t === 'function') {
			return globalThis.t(app, key)
		}

		return key
	}

	var n = function (app, one, many, count) {
		if (typeof globalThis.n === 'function') {
			return globalThis.n(app, one, many, count)
		}

		return (count === 1 ? one : many).replace('%n', String(count))
	}
	/**
	 * WHICH identities changed, which is the only cell that answers the
	 * question an audit is read for.
	 *
	 * Both sides of a sync entry are keyed snapshots, and summarizeValue()
	 * reduces any array to a count — so From and To both read "10 entries"
	 * on every sync, which is true and says nothing. The service computes
	 * the changed list precisely so a reader does not have to diff two
	 * counts in their head; without this column it reached only the
	 * exported JSONL.
	 *
	 * Absent on an entry whose sides are not both plain arrays, which is
	 * most of them, and an em dash says so rather than an empty cell.
	 */
	function formatAuditChanged(entry) {
		// An option change stores no list but the option it changed (#2562).
		if (entry.action === 'toggle_changed' && entry.key) {
			return formatAuditOption(entry.key)
		}
		if (Array.isArray(entry.changed) === false) {
			return '—'
		}
		if (entry.changed.length === 0) {
			return t('thematiq', 'Nothing')
		}
		if (entry.changed.length <= CHANGED_SHOWN) {
			return entry.changed.join(', ')
		}

		return formatChangedOverflow(entry.changed)
	}

	/**
	 * The first changed identities and how many more there are.
	 *
	 * One overrides_written entry names forty tokens. Printed in full it
	 * made this cell taller than the rest of the row put together and,
	 * before the table layout was fixed, wider than the page. The count is
	 * the part a reader acts on — "did this write touch more than I
	 * expected" — and the names themselves are in the exported log, which
	 * is the artefact that gets filed.
	 *
	 * @param {Array<string>} changed The changed identities, more than are shown.
	 * @return {string} The shown ones and the count of the rest.
	 */
	function formatChangedOverflow(changed) {
		return (
			changed.slice(0, CHANGED_SHOWN).join(', ')
			+ ' '
			+ n('thematiq', '+%n more', '+%n more', changed.length - CHANGED_SHOWN)
		)
	}

	/**
	 * The stored timestamp, with the machine punctuation taken out.
	 *
	 * Entries are written by `gmdate('Y-m-d\TH:i:s\Z')`, so
	 * `2026-09-17T09:14:02Z` — exact, and hard to scan down a column
	 * because of the T and the Z. The T becomes a space and the Z becomes
	 * the word, and that is the whole change.
	 *
	 * It stays in UTC on purpose. This panel is evidence an accessibility
	 * audit is shown, and a local time rendered without naming its zone
	 * cannot be lined up against anything — a reader in another zone would
	 * read a different hour off the same record, with nothing on screen
	 * saying so. Converting AND naming the zone would be honest, but then
	 * the exported log and the panel would disagree about when something
	 * happened, and the export is the artefact that gets filed.
	 *
	 * Anything not in that exact shape is passed through untouched rather
	 * than guessed at.
	 */
	function formatAuditTimestamp(ts) {
		if (!ts) {
			return ''
		}

		var iso = String(ts)
		var match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})Z$/.exec(iso)
		if (match === null) {
			return iso
		}

		return match[1] + ' ' + match[2] + ' UTC'
	}

	/**
	 * One side of a change, in words rather than in JSON.
	 *
	 * The service never stores a whole value: an array is reduced to its
	 * count and a CSS payload to a length plus a digest, so what arrives
	 * here is already a summary. It was being printed as the literal
	 * `{"count":3}`, which is the summary spelled as its own data
	 * structure — true, and unreadable in a column.
	 */
	function formatAuditValue(value) {
		// An entry that has no before-side (a first write, an upload) is a
		// real fact about the change, so the cell says so rather than
		// sitting empty and reading as a rendering failure.
		if (value === null || value === undefined || value === '') {
			return '—'
		}
		if (typeof value === 'boolean') {
			return value === true ? t('thematiq', 'On') : t('thematiq', 'Off')
		}
		if (typeof value === 'object') {
			return formatAuditObject(value)
		}
		return String(value)
	}

	/**
	 * An object side of a change: a counted array, a CSS payload or any other object.
	 *
	 * @param {object} value The side.
	 * @return {string} The side in words.
	 */
	function formatAuditObject(value) {
		// An array the service counted. Deliberately "entries" and not
		// "tokens": the same shape carries override maps, per-app
		// exclusion lists and group→set mappings.
		if (typeof value.count === 'number') {
			return n('thematiq', '%n entry', '%n entries', value.count)
		}
		// A CSS payload: its length, and the digest that identifies
		// which payload it was — the evidence half of the record.
		if (typeof value.bytes === 'number') {
			return (
				formatAuditBytes(value.bytes)
				+ (value.hash ? ' · ' + value.hash : '')
			)
		}
		return stringifySafely(value)
	}

	/**
	 * A value as JSON, or as its plain string when it cannot be stringified.
	 *
	 * @param {*} value The value.
	 * @return {string} The text.
	 */
	function stringifySafely(value) {
		try {
			return JSON.stringify(value)
		} catch (e) {
			return String(value)
		}
	}

	/**
	 * A byte count at a readable scale. Not translated: the output is a
	 * number and an SI unit, which do not change between locales here.
	 */
	function formatAuditBytes(bytes) {
		if (bytes < 1024) {
			return bytes + ' B'
		}
		if (bytes < 1024 * 1024) {
			return (bytes / 1024).toFixed(1) + ' kB'
		}
		return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
	}

	/**
	 * Option names, part 1.
	 *
	 * @return {object} The name per app config key.
	 */
	function themeOptionNames1() {
		return {
			core_theming_follows_set: t(
				'thematiq',
				'Keep the Nextcloud theme in line with the set',
			),
			hide_slogan: t('thematiq', 'Hide the Nextcloud slogan'),
			primary_drives_components: t(
				'thematiq',
				'Let the primary colour drive every component',
			),
		}
	}

	/**
	 * Some names or actions, split out to stay small.
	 *
	 * @return {object} The entries.
	 */
	function themeOptionNames2() {
		return {
			confirm_save_stock: t(
				'thematiq',
				'Ask before saving while the stock Nextcloud theme is active',
			),
		}
	}

	/**
	 * Some names or actions, split out to stay small.
	 *
	 * @return {object} The entries.
	 */
	function themeOptionNames2More() {
		return {
			confirm_save_theme: t(
				'thematiq',
				'Ask before saving while a token set is active',
			),
			dark_variants: t(
				'thematiq',
				'Turn on the dark variant of the active token set',
			),
		}
	}

	/**
	 * Option names, part 3.
	 *
	 * @return {object} The name per app config key.
	 */
	function themeOptionNames3() {
		return {
			marianne_enabled: t('thematiq', 'Marianne typeface'),
		}
	}

	/**
	 * Some names or actions, split out to stay small.
	 *
	 * @return {object} The entries.
	 */
	function layoutOptionNames1() {
		return {
			workplace_layout: t('thematiq', 'Workplace layout'),
			brand_stripe: t('thematiq', 'Brand stripe under the top bar'),
			brand_stripe_placement: t('thematiq', 'Where the brand stripe is drawn'),
			brand_stripe_edge: t(
				'thematiq',
				'Edge of the top bar the brand stripe runs along',
			),
		}
	}

	/**
	 * Some names or actions, split out to stay small.
	 *
	 * @return {object} The entries.
	 */
	function layoutOptionNames1More() {
		return {
			navigation_width: t('thematiq', 'Navigation width in pixels'),
			navigation_active_style: t('thematiq', 'Selected navigation entry'),
			login_watermark: t('thematiq', 'Login watermark'),
			header_style: t('thematiq', 'Top bar style'),
			workplace_bar_logo: t('thematiq', 'Logo in the workplace top bar'),
		}
	}

	/**
	 * Option names, part 5.
	 *
	 * @return {object} The name per app config key.
	 */
	function layoutOptionNames2() {
		return {
			themed_contexts: t('thematiq', 'Pages in the house style'),
			'menu.personalPolicy': t(
				'thematiq',
				'What users may change in their app menu',
			),
			'menu.defaults': t('thematiq', 'App menu defaults'),
		}
	}

	/**
	 * The option an option change names, as the settings page calls it; the
	 * stored key when there is no name for it.
	 *
	 * @param {string} key The app config key the entry stores.
	 * @return {string} The option's name.
	 */
	function formatAuditOption(key) {
		var names = Object.assign(
			{},
			themeOptionNames1(),
			themeOptionNames2(),
			themeOptionNames2More(),
			themeOptionNames3(),
			layoutOptionNames1(),
			layoutOptionNames1More(),
			layoutOptionNames2(),
		)
		var name = names[String(key)]
		return name !== undefined ? name : String(key)
	}

	/**
	 * One side of an entry: an option stored as 1 or 0 reads as on or off.
	 *
	 * @param {object} entry The entry.
	 * @param {*} value Its old or new value.
	 * @return {string} The value in words.
	 */
	function formatAuditSide(entry, value) {
		if (
			entry
			&& entry.action === 'toggle_changed'
			&& (value === '1' || value === '0')
		) {
			return formatAuditValue(value === '1')
		}
		return formatAuditValue(value)
	}

	/**
	 * Some names or actions, split out to stay small.
	 *
	 * @return {object} The entries.
	 */
	function auditActions1() {
		return {
			token_set_changed: [t('thematiq', 'Token set switched'), 'switch'],
			scheduled_switch_applied: [
				t('thematiq', 'Scheduled switch applied'),
				'scheduled',
			],
			overrides_written: [t('thematiq', 'Tokens changed'), 'tokens'],
		}
	}

	/**
	 * Some names or actions, split out to stay small.
	 *
	 * @return {object} The entries.
	 */
	function auditActions1More() {
		return {
			overrides_imported: [t('thematiq', 'Tokens imported'), 'tokens'],
			own_token_changed: [t('thematiq', 'Own token changed'), 'tokens'],
			token_deprecation_changed: [
				t('thematiq', 'Deprecated token changed'),
				'tokens',
			],
		}
	}

	/**
	 * The words and the pill family of some actions, part 2.
	 *
	 * @return {object} A label and a family per action.
	 */
	function auditActions2() {
		return {
			custom_set_uploaded: [t('thematiq', 'Custom token set added'), 'added'],
			custom_set_deleted: [
				t('thematiq', 'Custom token set deleted'),
				'removed',
			],
			custom_source_updated: [
				t('thematiq', 'Custom token source updated'),
				'added',
			],
			group_theming_changed: [t('thematiq', 'Group theme changed'), 'group'],
		}
	}

	/**
	 * Some names or actions, split out to stay small.
	 *
	 * @return {object} The entries.
	 */
	function auditActions3() {
		return {
			app_exclusions_changed: [
				t('thematiq', 'Theme per app changed'),
				'switch',
			],
			custom_css_written: [t('thematiq', 'Custom CSS saved'), 'tokens'],
			custom_css_rejected: [t('thematiq', 'Custom CSS refused'), 'removed'],
		}
	}

	/**
	 * Some names or actions, split out to stay small.
	 *
	 * @return {object} The entries.
	 */
	function auditActions3More() {
		return {
			config_imported: [t('thematiq', 'Configuration imported'), 'added'],
			theming_sync_applied: [
				t('thematiq', 'Nextcloud theme updated'),
				'switch',
			],
			theming_sync_reset: [t('thematiq', 'Nextcloud theme reset'), 'removed'],
		}
	}

	/**
	 * The words and the pill family of some actions, part 4.
	 *
	 * @return {object} A label and a family per action.
	 */
	function auditActions4() {
		return {
			toggle_changed: [t('thematiq', 'Option changed'), 'neutral'],
			version_restored: [t('thematiq', 'Version restored'), 'switch'],
			preview_published: [t('thematiq', 'Preview published'), 'added'],
			restricted_set_confirmed: [t('thematiq', 'Licence confirmed'), 'added'],
			restricted_set_confirmation_withdrawn: [
				t('thematiq', 'Licence confirmation withdrawn'),
				'removed',
			],
			setup_completed: [t('thematiq', 'First-time setup completed'), 'switch'],
			setup_skipped: [t('thematiq', 'First-time setup skipped'), 'neutral'],
		}
	}

	/**
	 * What an entry's action did, in words, and the family its pill is drawn in.
	 * TqLog draws six families: a switch in primary, a scheduled switch in
	 * teal, a group theme in amber, tokens in purple, added in green and
	 * removed in red.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 * @param {string} action The action as the log stores it.
	 * @return {{label: string, kind: string}} The words and the family.
	 */
	function formatAuditAction(action) {
		var actions = Object.assign(
			{},
			auditActions1(),
			auditActions1More(),
			auditActions2(),
			auditActions3(),
			auditActions3More(),
			auditActions4(),
		)
		var found = actions[String(action || '')]
		return found !== undefined
			? { label: found[0], kind: found[1] }
			: { label: String(action || ''), kind: 'neutral' }
	}

	/**
	 * The date of a moment, as day, short month and year.
	 *
	 * @param {Date} moment The moment.
	 * @param {string} [locale] The language, as a BCP 47 tag.
	 * @return {string} The date.
	 */
	function formatMomentDate(moment, locale) {
		return moment.toLocaleDateString(locale || undefined, {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
		})
	}

	/**
	 * The time of day of a moment, as hours and minutes.
	 *
	 * @param {Date} moment The moment.
	 * @param {string} [locale] The language, as a BCP 47 tag.
	 * @return {string} The time.
	 */
	function formatMomentTime(moment, locale) {
		return moment.toLocaleTimeString(locale || undefined, {
			hour: '2-digit',
			minute: '2-digit',
		})
	}

	/**
	 * An entry's moment as a date and a time of day, in the reader's language
	 * and time zone; the stored text when it is no ISO moment.
	 *
	 * @param {string} ts The stored timestamp.
	 * @param {string} [locale] The language, as a BCP 47 tag.
	 * @return {{date: string, time: string}} The date and the time.
	 */
	function formatAuditMoment(ts, locale) {
		var moment = new Date(String(ts || ''))
		if (!ts || isNaN(moment.getTime())) {
			return { date: String(ts || ''), time: '' }
		}
		return {
			date: formatMomentDate(moment, locale),
			time: formatMomentTime(moment, locale),
		}
	}

	return {
		formatAuditAction: formatAuditAction,
		formatAuditMoment: formatAuditMoment,
		formatAuditChanged: formatAuditChanged,
		formatAuditTimestamp: formatAuditTimestamp,
		formatAuditValue: formatAuditValue,
		formatAuditSide: formatAuditSide,
		formatAuditOption: formatAuditOption,
		formatAuditBytes: formatAuditBytes,
	}
})
