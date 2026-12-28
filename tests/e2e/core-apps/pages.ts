/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The default page set: the Nextcloud apps people use every day, checked under
 * each token set. One entry per screen. `ready` is a selector that proves the
 * screen has drawn; `steps` open the sub-state the entry names (a sidebar tab,
 * an open note). An app that is not installed is skipped, never failed.
 */
import type { Page } from '@playwright/test'

export interface CorePage {
	/** Stable id, used in the screenshot name. */
	id: string
	/** The Nextcloud app id; the page is skipped when the app is absent. */
	app: string
	path: string
	ready: string
	steps?: (page: Page) => Promise<void>
}

/** Click the first match if it exists; the screens differ a little per app version. */
async function clickIf(page: Page, selector: string): Promise<void> {
	const el = page.locator(selector).first()
	// the lists these pages click in load after domcontentloaded: wait for the target
	if (
		await el.waitFor({ state: 'visible', timeout: 10_000 }).then(
			() => true,
			() => false,
		)
	) {
		await el.click({ timeout: 5000 }).catch(() => undefined)
		await page.waitForTimeout(500)
	}
}

export const SEED_PREFIX = 'core-apps check'

export const PAGES: CorePage[] = [
	{
		id: 'files-list',
		app: 'files',
		path: '/apps/files/files',
		ready: '.files-list, [data-cy-files-list]',
	},
	{
		id: 'files-folder',
		app: 'files',
		path: `/apps/files/files?dir=/${encodeURIComponent(SEED_PREFIX)}`,
		ready: '.files-list, [data-cy-files-list]',
	},
	{
		id: 'files-sidebar-details',
		app: 'files',
		path: '/apps/files/files',
		ready: '.files-list, [data-cy-files-list]',
		steps: async (page) => {
			await clickIf(
				page,
				'[data-cy-files-list-row] [data-cy-files-list-row-actions] button',
			)
			await clickIf(
				page,
				'[data-cy-files-list-row-action="details"], [role="menuitem"]:has-text("Details")',
			)
		},
	},
	{
		id: 'files-sidebar-sharing',
		app: 'files',
		path: '/apps/files/files',
		ready: '.files-list, [data-cy-files-list]',
		steps: async (page) => {
			await clickIf(
				page,
				'[data-cy-files-list-row] [data-cy-files-list-row-actions] button',
			)
			await clickIf(
				page,
				'[data-cy-files-list-row-action="details"], [role="menuitem"]:has-text("Details")',
			)
			await clickIf(page, '[role="tab"]:has-text("Sharing")')
		},
	},
	{
		id: 'talk-list',
		app: 'spreed',
		path: '/apps/spreed',
		ready: '#content-vue, #content',
	},
	{
		id: 'talk-conversation',
		app: 'spreed',
		path: '/apps/spreed',
		ready: '#content-vue, #content',
		steps: async (page) => {
			await clickIf(
				page,
				`a[href*="/call/"]:has-text("${SEED_PREFIX}"), a:has-text("${SEED_PREFIX}")`,
			)
			await page
				.locator('.message-body, .message-content, [class*="message"]')
				.first()
				.waitFor({ timeout: 15000 })
				.catch(() => undefined)
		},
	},
	{
		id: 'talk-sidebar-participants',
		app: 'spreed',
		path: '/apps/spreed',
		ready: '#content-vue, #content',
		steps: async (page) => {
			await clickIf(
				page,
				`a[href*="/call/"]:has-text("${SEED_PREFIX}"), a:has-text("${SEED_PREFIX}")`,
			)
			await clickIf(page, '[role="tab"]:has-text("Participants")')
		},
	},
	{
		id: 'talk-sidebar-shared-items',
		app: 'spreed',
		path: '/apps/spreed',
		ready: '#content-vue, #content',
		steps: async (page) => {
			await clickIf(
				page,
				`a[href*="/call/"]:has-text("${SEED_PREFIX}"), a:has-text("${SEED_PREFIX}")`,
			)
			await clickIf(page, '[role="tab"]:has-text("Shared items")')
		},
	},
	{
		id: 'talk-settings-dialog',
		app: 'spreed',
		path: '/apps/spreed',
		ready: '#content-vue, #content',
		steps: async (page) => {
			await clickIf(
				page,
				`a[href*="/call/"]:has-text("${SEED_PREFIX}"), a:has-text("${SEED_PREFIX}")`,
			)
			await page
				.locator('.toastify')
				.evaluateAll((els) => els.forEach((el) => el.remove()))
				.catch(() => undefined)
			await clickIf(page, '.top-bar button[aria-label="Conversation actions"]')
			await clickIf(page, '[role="menuitem"]:has-text("settings")')
		},
	},
	{
		id: 'talk-call-menu',
		app: 'spreed',
		path: '/apps/spreed',
		ready: '#content-vue, #content',
		steps: async (page) => {
			await clickIf(
				page,
				`a[href*="/call/"]:has-text("${SEED_PREFIX}"), a:has-text("${SEED_PREFIX}")`,
			)
			await clickIf(
				page,
				'button:has-text("Start call"), button[aria-label*="call" i]',
			)
		},
	},
	{
		id: 'notes-list',
		app: 'notes',
		path: '/apps/notes',
		ready: '#content-vue, #content',
	},
	{
		id: 'notes-view',
		app: 'notes',
		path: '/apps/notes',
		ready: '#content-vue, #content',
		steps: async (page) => {
			await clickIf(page, `a:has-text("${SEED_PREFIX}")`)
		},
	},
	{
		id: 'notes-edit',
		app: 'notes',
		path: '/apps/notes',
		ready: '#content-vue, #content',
		steps: async (page) => {
			await clickIf(page, `a:has-text("${SEED_PREFIX}")`)
			// buttons only: the Text menu bar is labelled "Editor actions", and a
			// click on its centre opened whichever entry menu happened to sit there
			await clickIf(
				page,
				'button:has-text("Edit"), button[aria-label*="Edit" i]',
			)
		},
	},
	{
		id: 'tables-list',
		app: 'tables',
		path: '/apps/tables',
		ready: '#content-vue, #content',
	},
	{
		id: 'tables-rows',
		app: 'tables',
		path: '/apps/tables',
		ready: '#content-vue, #content',
		steps: async (page) => {
			await clickIf(page, `a:has-text("${SEED_PREFIX}")`)
		},
	},
	{
		id: 'calendar-week',
		app: 'calendar',
		path: '/apps/calendar/timeGridWeek/now',
		ready: '.fc, #content-vue',
	},
	{
		id: 'calendar-event',
		app: 'calendar',
		path: '/apps/calendar/timeGridWeek/now',
		ready: '.fc, #content-vue',
		steps: async (page) => {
			await clickIf(page, `.fc-event:has-text("${SEED_PREFIX}"), .fc-event`)
		},
	},
	{
		id: 'deck-board',
		app: 'deck',
		path: '/apps/deck',
		ready: '#content-vue, #content',
	},
	{
		id: 'tasks-list',
		app: 'tasks',
		path: '/apps/tasks/#/calendars/personal',
		ready: '#content-vue, #content',
	},
	{
		// the add field with text in it: typed, never submitted, so nothing is written
		id: 'tasks-add-typed',
		app: 'tasks',
		path: '/apps/tasks/#/calendars/personal',
		ready: '#content-vue, #content',
		steps: async (page) => {
			const field = page.locator('.header__input input').first()
			if (
				await field.waitFor({ state: 'visible', timeout: 10_000 }).then(
					() => true,
					() => false,
				)
			) {
				await field.fill(SEED_PREFIX)
				await page.waitForTimeout(500)
			}
		},
	},
	{
		id: 'contacts-list',
		app: 'contacts',
		path: '/apps/contacts',
		ready: '#content-vue, #content',
	},
	{
		id: 'contacts-contact',
		app: 'contacts',
		path: '/apps/contacts',
		ready: '#content-vue, #content',
		steps: async (page) => {
			await clickIf(page, '.contacts-list__item a, [class*="contacts-list"] a')
		},
	},
	{
		id: 'mail-inbox',
		app: 'mail',
		path: '/apps/mail',
		ready: '#content-vue, #content',
	},
	{
		id: 'mail-message',
		app: 'mail',
		path: '/apps/mail',
		ready: '#content-vue, #content',
		steps: async (page) => {
			await clickIf(page, '.envelope, [class*="envelope"] a')
		},
	},
	{
		id: 'settings-personal',
		app: 'settings',
		path: '/settings/user',
		ready: '#content, #content-vue',
	},
	{
		id: 'chrome-app-menu',
		app: 'files',
		path: '/apps/files/files',
		ready: '#header',
		steps: async (page) => {
			await clickIf(
				page,
				'#header .app-menu button, #header [class*="app-menu"] button',
			)
		},
	},
	{
		id: 'chrome-user-menu',
		app: 'files',
		path: '/apps/files/files',
		ready: '#header',
		steps: async (page) => {
			await clickIf(
				page,
				'#user-menu button, #header .account-menu button, #header [class*="user-chip"], #header [class*="account-menu"] button',
			)
		},
	},
]
