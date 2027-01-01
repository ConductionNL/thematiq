/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The documentation site's entry page, its three sections and their order, the
 * reference pages it keeps, and the six homepage cards, read from the files the
 * site is built from.
 *
 * @spec openspec/specs/docs-content/spec.md
 * @spec openspec/specs/docs-content/spec.md#scenario-app-developer-reads-integration-guide
 * @spec openspec/specs/docs-content/spec.md#scenario-existing-doc-content-preserved
 * @spec openspec/specs/docs-content/spec.md#scenario-getting-started-sidebar-ordering
 * @spec openspec/specs/docs-content/spec.md#scenario-homepage-documentation-link
 * @spec openspec/specs/docs-content/spec.md#scenario-new-administrator-follows-getting-started-guide
 * @spec openspec/specs/docs-content/spec.md#scenario-reference-sidebar-ordering
 * @spec openspec/specs/docs-content/spec.md#scenario-sidebar-reflects-directory-structure
 * @spec openspec/specs/docs-content/spec.md#scenario-token-sets-showcase-page
 * @spec openspec/specs/docs-content/spec.md#scenario-visitor-browses-features
 * @spec openspec/specs/docs-content/spec.md#scenario-visitor-lands-on-homepage
 * @spec openspec/specs/docs-content/spec.md#scenario-visitor-opens-documentation
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const DOCS = path.resolve(__dirname, '../../docs')
const read = (rel) => fs.readFileSync(path.join(DOCS, rel), 'utf8')
const exists = (rel) => fs.existsSync(path.join(DOCS, rel))
const position = (rel) => Number(/"position":\s*(\d+)/.exec(read(rel))[1])
const sidebarPosition = (rel) => Number(/sidebar_position:\s*(\d+)/.exec(read(rel))[1])

describe('Requirement: Documentation landing page', () => {
	it('Scenario: Visitor opens documentation, the intro links to getting started, features and reference', () => {
		const intro = read('intro.md')

		expect(intro).toMatch(/^# \S/m)
		expect(intro).toContain('](./getting-started/installation.md)')
		expect(intro).toContain('](./features/')
		expect(intro).toContain('](./reference/')
	})

	it('Scenario: Visitor opens documentation, every relative link in the intro resolves to a page', () => {
		const links = [...read('intro.md').matchAll(/\]\((\.\/[^)#]+\.md)(?:#[^)]*)?\)/g)].map((match) => match[1])

		expect(links.length).toBeGreaterThan(0)
		for (const link of links) {
			expect(exists(link), link).toBe(true)
		}
	})
})

describe('Requirement: Getting started guide', () => {
	it('Scenario: New administrator follows getting started guide, installation comes before configuration', () => {
		const installation = read('getting-started/installation.md')

		expect(sidebarPosition('getting-started/installation.md')).toBeLessThan(sidebarPosition('getting-started/configuration.md'))
		expect(installation).toContain('Nextcloud App Store')
		expect(installation).toContain('Administration settings')
	})

	it('Scenario: Getting started sidebar ordering, Getting Started is the first section after the intro', () => {
		expect(sidebarPosition('intro.md')).toBe(0)
		expect(position('getting-started/_category_.json')).toBe(1)
		expect(position('getting-started/_category_.json')).toBeLessThan(position('features/_category_.json'))
		expect(position('getting-started/_category_.json')).toBeLessThan(position('reference/_category_.json'))
	})
})

describe('Requirement: Features overview section', () => {
	it('Scenario: Visitor browses features, the feature pages the spec names exist', () => {
		for (const page of ['token-sets', 'css-architecture', 'theming-sync', 'admin-settings', 'toggles', 'app-compatibility']) {
			expect(exists(`features/${page}.md`), page).toBe(true)
		}
	})
})

describe('Requirement: Reference section with existing docs', () => {
	it('Scenario: Existing doc content preserved, each technical reference page is still there with content', () => {
		for (const page of ['tokens', 'mappings', 'compliance', 'token-audit', 'assets', 'brand-identity']) {
			expect(exists(`reference/${page}.md`), page).toBe(true)
			expect(read(`reference/${page}.md`).trim().length, page).toBeGreaterThan(200)
		}
	})

	it('Scenario: Reference sidebar ordering, Reference follows Features', () => {
		expect(position('reference/_category_.json')).toBeGreaterThan(position('features/_category_.json'))
	})
})

describe('Requirement: Features overview section (token sets page)', () => {
	it('Scenario: Token sets showcase page, every listed set names its organisation and a primary colour', () => {
		const rows = read('features/token-sets.md')
			.split('\n')
			.filter((line) => /^\| \*\*/.test(line))
			.map((line) => line.split('|').map((cell) => cell.trim()))

		expect(rows.length).toBeGreaterThan(0)
		for (const cells of rows) {
			expect(cells[1], 'organisation').toMatch(/^\*\*[^*]+\*\*/)
			expect(cells[2], cells[1]).toMatch(/^`#[0-9A-Fa-f]{6}`$/)
		}
		expect(read('features/token-sets.md')).toMatch(/\*\*\d+ token sets\*\*/)
	})
})

describe('Requirement: Integration guide for app developers', () => {
	it('Scenario: App developer reads integration guide, it covers variables, hardcoded colours, testing and the token namespace', () => {
		const guide = read('features/app-compatibility.md')

		expect(guide).toContain("### Use Nextcloud's CSS Variables")
		expect(guide).toContain('var(--color-primary)')
		expect(guide).toContain('### Avoid Hardcoded Colors')
		expect(guide).toContain('## Testing Your App')
		expect(guide).toContain('--nldesign-*')
	})
})

describe('Requirement: Enhanced homepage feature cards', () => {
	it('Scenario: Homepage documentation link, the Read the docs button opens the intro page, not the tokens reference', () => {
		const home = fs.readFileSync(path.join(DOCS, 'src/pages/index.js'), 'utf8')
		const link = /label: 'Read the docs', href: '([^']+)'/.exec(home)

		expect(link).not.toBeNull()
		expect(link[1]).toBe('/docs/')
		expect(read('intro.md')).toMatch(/^slug: \/$/m)
		expect(link[1]).not.toContain('reference')
	})

	it('Scenario: Visitor lands on homepage, six feature cards each carry a title and a description', () => {
		const source = fs.readFileSync(path.join(DOCS, 'src/components/HomepageFeatures/index.js'), 'utf8')
		const list = source.slice(source.indexOf('const FeatureList'), source.indexOf('function Feature'))

		expect([...list.matchAll(/title: '([^']+)'/g)]).toHaveLength(6)
		expect([...list.matchAll(/description: \(/g)]).toHaveLength(6)
	})
})

describe('Requirement: Documentation builds without errors', () => {
	it('Scenario: Sidebar reflects directory structure, the sidebar is generated from the docs folders', () => {
		const sidebars = read('sidebars.js')

		expect(sidebars).toContain("type: 'autogenerated'")
		expect(sidebars).toContain("dirName: '.'")
	})
})
