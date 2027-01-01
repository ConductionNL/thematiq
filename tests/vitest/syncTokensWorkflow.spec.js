/**
 * The nightly token sync is a GitHub Actions workflow. These tests read
 * `.github/workflows/sync-tokens.yml` and pin what the token-sync-workflow
 * spec promises about it: when it runs, when it opens a PR, what the PR is
 * called, and that a red tree stops it before any branch is pushed.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const GATE = readFileSync(
	new URL('../../scripts/token-set-gate.sh', import.meta.url),
	'utf8',
)

const WORKFLOW = readFileSync(
	new URL('../../.github/workflows/sync-tokens.yml', import.meta.url),
	'utf8',
)

/**
 * The text of one step, from its `- name:` line to the next step.
 *
 * @param {string} name The step's name.
 * @return {string} The step's text.
 */
function step(name) {
	const start = WORKFLOW.indexOf(`- name: ${name}`)
	expect(start, `step "${name}" exists`).toBeGreaterThan(-1)
	const next = WORKFLOW.indexOf('\n      - name:', start + 1)
	return WORKFLOW.slice(start, next === -1 ? undefined : next)
}

describe('sync-tokens.yml triggers', () => {
	it('runs nightly at 3 AM UTC and can be started by hand', () => {
		const triggers = WORKFLOW.slice(
			WORKFLOW.indexOf('\non:'),
			WORKFLOW.indexOf('\npermissions:'),
		)
		expect(triggers).toMatch(
			/schedule:\s*\n(\s*#.*\n)?\s*- cron: '0 3 \* \* \*'/,
		)
		expect(triggers).toMatch(/\n {2}workflow_dispatch:/)
	})

	// @spec openspec/specs/token-sync-workflow/spec.md#scenario-manual-trigger
	// @spec openspec/specs/token-sync-workflow/spec.md#scenario-scheduled-execution
	it('clones the themes repository and runs the generation script, for either trigger', () => {
		expect(step('Clone NL Design System themes')).toContain(
			'git clone --depth 1 https://github.com/nl-design-system/themes.git',
		)
		expect(WORKFLOW).toMatch(/node scripts\/sync-upstream-tokens\.mjs\b/)
		expect(WORKFLOW).not.toMatch(/github\.event_name\s*==/)
	})

	// @spec openspec/specs/token-sync-workflow/spec.md#scenario-workflow-provides-the-upstream-commit-sha
	it('passes the checkout commit SHA to the generation script', () => {
		expect(step('Clone NL Design System themes')).toMatch(
			/sha=\$\(git -C \/tmp\/themes rev-parse HEAD\)" >> "\$GITHUB_OUTPUT"/,
		)
		expect(WORKFLOW).toMatch(
			/node scripts\/sync-upstream-tokens\.mjs \/tmp\/themes \$\{\{ steps\.clone_themes\.outputs\.sha \}\}/,
		)
	})
})

describe('sync-tokens.yml change detection and PR', () => {
	it('records whether the generated files differ from the committed ones', () => {
		const detect = step('Check for changes')
		expect(detect).toContain('git diff --cached --quiet')
		expect(detect).toMatch(/has_changes=false[\s\S]*has_changes=true/)
	})

	// @spec openspec/specs/token-sync-workflow/spec.md#scenario-no-upstream-changes
	it('opens, updates and pushes nothing when nothing changed', () => {
		for (const name of [
			'Check for existing PR',
			'Create or update sync branch',
			'Create pull request',
			'Update existing PR',
		]) {
			expect(step(name), name).toContain(
				"steps.changes.outputs.has_changes == 'true'",
			)
		}
	})

	// @spec openspec/specs/token-sync-workflow/spec.md#scenario-pr-creation
	// @spec openspec/specs/token-sync-workflow/spec.md#scenario-upstream-changes-detected
	it('names the PR and its branch as the spec says', () => {
		const create = step('Create pull request')
		expect(create).toContain('--title "chore: sync NL Design System tokens"')
		expect(create).toContain('--head chore/sync-nldesign-tokens')
		expect(create).toContain('--body-file /tmp/sync-report.md')
		expect(step('Create or update sync branch')).toContain(
			'git push -f origin chore/sync-nldesign-tokens',
		)
	})

	// @spec openspec/specs/token-sync-workflow/spec.md#scenario-existing-open-pr
	it('updates the open sync PR instead of creating a second one', () => {
		expect(step('Check for existing PR')).toContain(
			'gh pr list --head chore/sync-nldesign-tokens',
		)
		expect(step('Create pull request')).toContain(
			"steps.existing_pr.outputs.pr_number == ''",
		)
		const update = step('Update existing PR')
		expect(update).toContain("steps.existing_pr.outputs.pr_number != ''")
		expect(update).toContain('gh pr edit')
		expect(update).not.toContain('gh pr create')
	})
})

describe('sync-tokens.yml verification', () => {
	// @spec openspec/specs/token-sync-workflow/spec.md#scenario-a-red-tree-opens-no-pr
	it('verifies the tree before any branch is pushed and cannot be skipped by a failure', () => {
		const verify = step('Verify the shipped token sets')
		expect(verify).toContain('phpunit')
		expect(verify).not.toMatch(/continue-on-error:\s*true/)
		const verifyAt = WORKFLOW.indexOf('- name: Verify the shipped token sets')
		expect(verifyAt).toBeLessThan(
			WORKFLOW.indexOf('- name: Create or update sync branch'),
		)
		expect(verifyAt).toBeLessThan(WORKFLOW.indexOf('git push'))
	})
})

describe('sync-tokens.yml generated files', () => {
	it('regenerates the dark variants, the contrast report and the token reference in the gate every accepted set passes', () => {
		const convert = step('Convert upstream themes onto the nldesign vocabulary')
		expect(convert).toContain('node scripts/sync-upstream-tokens.mjs')
		for (const generator of [
			'php scripts/generate-dark-variants.php',
			'php scripts/generate-contrast-report.php',
			'php scripts/generate-token-reference.php',
		]) {
			expect(GATE, generator).toContain(generator)
		}
	})

	// @spec openspec/specs/token-sync-workflow/spec.md#scenario-generated-docs-follow-the-sets
	it('commits the generated token files, contrast report and reference pages in the same change', () => {
		const staged = step('Check for changes')
		expect(staged).toContain('git add')
		for (const path of ['css/tokens/', 'docs/reference/', 'token-sets.json']) {
			expect(staged, path).toContain(path)
		}
	})
})
