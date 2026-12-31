<?php

/**
 * Claim-accuracy inventory regression test.
 *
 * Guards the claim-accuracy capability contract: the app's public claim surfaces
 * (manifest metadata, README, government feature checklist, compliance and audit
 * docs) MUST agree with the shipped code. Each claim is pinned to a filesystem
 * source of truth — the LICENSE file, css/fonts.css, and token-sets.json — so a
 * future edit that re-introduces "AGPL", a CDN font URL, a wrong token-set count,
 * or an over-broad audit verdict fails this test rather than shipping misleading
 * metadata to procuring organizations. Mirrors the tests/Unit/IconAssetsTest.php
 * static-inventory pattern (no Nextcloud runtime required).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/claim-accuracy/spec.md
 * @spec openspec/specs/claim-accuracy/spec.md
 * @spec openspec/specs/claim-accuracy/spec.md
 * @spec openspec/specs/claim-accuracy/spec.md
 * @spec openspec/specs/claim-accuracy/spec.md
 * @spec openspec/specs/marianne-font/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * Static claim-accuracy inventory regression test (no Nextcloud runtime required).
 */
class ClaimAccuracyTest extends TestCase {
	/**
	 * Repository root, derived from this test file's location.
	 *
	 * @return string
	 */
	private function repoRoot(): string {
		return \dirname(__DIR__, 2);
	}

	/**
	 * Read a file from the repository root.
	 *
	 * @param string $relativePath The relative path.
	 *
	 * @return string
	 */
	private function readFile(string $relativePath): string {
		$path = $this->repoRoot() . '/' . $relativePath;
		$this->assertFileExists(filename: $path, message: "Expected file to exist: {$relativePath}");
		$contents = file_get_contents($path);
		$this->assertIsString(actual: $contents, message: "Could not read {$relativePath}");
		return $contents;
	}

	/**
	 * The number of token sets shipped, derived from token-sets.json.
	 *
	 * @return int
	 */
	private function tokenSetCount(): int {
		$json = json_decode($this->readFile(relativePath: 'token-sets.json'), true);
		$this->assertIsArray(actual: $json, message: 'token-sets.json must decode to an array.');
		return \count($json);
	}

	/**
	 * The manifest licence equals the bundled licence (EUPL-1.2), never AGPL.
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md#scenario-declared-licence-equals-the-bundled-licence
	 *
	 * @return void
	 */
	public function testManifestLicenceMatchesBundledLicence(): void {
		$info = $this->readFile(relativePath: 'appinfo/info.xml');

		// The fleet declares the version explicitly ("EUPL-1.2"), which the
		// original bare-"eupl" pattern rejected — so this test failed against a
		// manifest that was in fact correct, and consistent with every other
		// Conduction app. Accept the version suffix; the point of the assertion
		// is EUPL rather than AGPL, which the check below still enforces.
		$this->assertMatchesRegularExpression(
			pattern: '#<licence>\s*eupl(-1\.2)?\s*</licence>#i',
			string: $info,
			message: 'appinfo/info.xml <licence> must declare EUPL ("eupl" or "EUPL-1.2").'
		);
		$this->assertDoesNotMatchRegularExpression(
			pattern: '#<licence>\s*agpl\s*</licence>#i',
			string: $info,
			message: 'appinfo/info.xml must not declare AGPL.'
		);

		// The manifest description must state the EUPL licence in prose.
		$this->assertMatchesRegularExpression(
			pattern: '/EUPL[\s-]?1\.2/i',
			string: $info,
			message: 'appinfo/info.xml <description> must mention the EUPL-1.2 licence.'
		);

		// The bundled LICENSE file must be the European Union Public Licence.
		$license = $this->readFile(relativePath: 'LICENSE');
		$firstLine = strtok($license, "\n");
		$this->assertIsString(actual: $firstLine, message: 'LICENSE must have a first line.');
		$this->assertStringContainsStringIgnoringCase(
			needle: 'EUROPEAN UNION PUBLIC LICENCE',
			haystack: $firstLine,
			message: 'The first line of LICENSE must name the European Union Public Licence.'
		);
	}

	/**
	 * The store listing is localised: name, summary and description come as an
	 * English and a Dutch pair, and the Dutch text is a translation, not a copy.
	 *
	 * @spec openspec/specs/beta-alignment/spec.md#requirement-infoxml-localisation
	 *
	 * @spec openspec/specs/beta-alignment/spec.md#scenario-dutch-summary-is-a-translation-not-a-copy
	 *
	 * @return void
	 */
	public function testManifestTextIsPairedInEnglishAndDutch(): void {
		$info = simplexml_load_string($this->readFile(relativePath: 'appinfo/info.xml'));
		$this->assertNotFalse(condition: $info, message: 'appinfo/info.xml must parse.');

		foreach (['summary', 'description'] as $tag) {
			$byLang = [];
			foreach ($info->{$tag} as $node) {
				$byLang[(string)$node['lang']] = trim((string)$node);
			}

			$this->assertNotEmpty(actual: $byLang['en'] ?? '', message: "<{$tag} lang=\"en\"> must be present.");
			$this->assertNotEmpty(actual: $byLang['nl'] ?? '', message: "<{$tag} lang=\"nl\"> must be present.");
			$this->assertNotSame(expected: $byLang['en'], actual: $byLang['nl'], message: "<{$tag} lang=\"nl\"> must be translated, not copied.");
		}

		$names = [];
		foreach ($info->name as $node) {
			$names[] = (string)$node['lang'];
		}

		$this->assertEqualsCanonicalizing(expected: ['en', 'nl'], actual: $names, message: '<name> must come as an en and an nl pair.');
	}

	// REUSE-IgnoreStart -- from here to the end of testSpdxHeadersAgreeWithManifest()
	// the SPDX tags are the SUBJECT of the assertions (patterns matched against
	// lib/**/*.php), not a declaration about this file, which is EUPL-1.2 per its
	// own header above.

	/**
	 * Every PHP file under lib/ carries SPDX-License-Identifier: EUPL-1.2 and none declares AGPL.
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md#scenario-spdx-headers-agree-with-the-manifest
	 *
	 * @return void
	 */
	public function testSpdxHeadersAgreeWithManifest(): void {
		$libDir = $this->repoRoot() . '/lib';
		$this->assertDirectoryExists(directory: $libDir);

		$iterator = new \RecursiveIteratorIterator(
			new \RecursiveDirectoryIterator($libDir, \FilesystemIterator::SKIP_DOTS)
		);

		$checked = 0;
		foreach ($iterator as $file) {
			/** @var \SplFileInfo $file */
			if ($file->getExtension() !== 'php') {
				continue;
			}

			$rel = str_replace($this->repoRoot() . '/', '', $file->getPathname());
			$contents = file_get_contents($file->getPathname());
			$this->assertIsString(actual: $contents, message: "Could not read {$rel}");

			$this->assertMatchesRegularExpression(
				pattern: '/SPDX-License-Identifier:\s*EUPL-1\.2/',
				string: $contents,
				message: "{$rel} must carry SPDX-License-Identifier: EUPL-1.2"
			);
			$this->assertDoesNotMatchRegularExpression(
				pattern: '/SPDX-License-Identifier:\s*AGPL/i',
				string: $contents,
				message: "{$rel} must not declare an AGPL SPDX identifier."
			);
			$checked++;
		}

		$this->assertGreaterThan(minimum: 0, actual: $checked, message: 'No PHP files were scanned under lib/.');
	}

	// REUSE-IgnoreEnd

	/**
	 * The government checklist states the real licence (EUPL-1.2) and host (GitHub).
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md#scenario-checklist-licence-and-host-are-correct
	 *
	 * @return void
	 */
	public function testGovernmentChecklistStatesRealLicenceAndHost(): void {
		$doc = $this->readFile(relativePath: 'docs/GOVERNMENT-FEATURES.md');

		$this->assertMatchesRegularExpression(
			pattern: '/EUPL[\s-]?1\.2/i',
			string: $doc,
			message: 'GOVERNMENT-FEATURES.md must state the EUPL-1.2 licence.'
		);
		$this->assertDoesNotMatchRegularExpression(
			pattern: '/\bAGPL\b/i',
			string: $doc,
			message: 'GOVERNMENT-FEATURES.md must not state AGPL.'
		);

		// The open-source technical row must reference GitHub, never Codeberg.
		//
		// This pair used to assert the exact opposite. Codeberg was the
		// canonical host when this checklist was written; it is now an
		// unmaintained mirror, and GitHub is the only host — including for
		// issues. The assertions are INVERTED rather than deleted: this
		// document is a Programma van Eisen checklist handed to procuring
		// organisations, so naming the wrong host is a false claim to a
		// customer, which is exactly what this test class exists to prevent.
		$this->assertStringContainsString(
			needle: 'GitHub',
			haystack: $doc,
			message: 'GOVERNMENT-FEATURES.md must reference the GitHub source host.'
		);
		$this->assertDoesNotMatchRegularExpression(
			pattern: '/\bCodeberg\b/i',
			string: $doc,
			message: 'GOVERNMENT-FEATURES.md must not reference Codeberg as the canonical source host.'
		);
	}

	/**
	 * css/fonts.css uses only bundled, self-hosted fonts — no external CDN URL — and
	 * every referenced woff2/woff file exists on disk.
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md#scenario-stylesheet-uses-only-bundled-fonts
	 *
	 * @return void
	 */
	public function testStylesheetUsesOnlyBundledFonts(): void {
		$css = $this->readFile(relativePath: 'css/fonts.css');

		// No url() reference may use an http(s):// scheme.
		preg_match_all('/url\(\s*[\'"]?([^\'")]+)[\'"]?\s*\)/i', $css, $matches);
		$this->assertNotEmpty(actual: $matches[1], message: 'css/fonts.css must contain at least one url() reference.');

		foreach ($matches[1] as $ref) {
			$ref = trim($ref);
			$this->assertDoesNotMatchRegularExpression(
				pattern: '#^https?://#i',
				string: $ref,
				message: "css/fonts.css must not load fonts from an external URL: {$ref}"
			);

			// Every font-file reference must resolve on disk (relative to css/).
			if (preg_match('/\.(woff2?|ttf|otf)$/i', $ref) === 1) {
				$path = $this->repoRoot() . '/css/' . $ref;
				$this->assertFileExists(
					filename: $path,
					message: "css/fonts.css references a missing font file: css/{$ref}"
				);
			}
		}

		$this->assertStringNotContainsStringIgnoringCase(
			needle: 'jsdelivr',
			haystack: $css,
			message: 'css/fonts.css must not reference the jsdelivr CDN.'
		);
	}

	/**
	 * The README and compliance docs describe the real self-hosted delivery and make
	 * no false CDN / "not loaded" claim.
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md
	 * @spec openspec/specs/claim-accuracy/spec.md
	 *
	 * @return void
	 */
	public function testFontDocumentationMatchesBundledDelivery(): void {
		$readme = $this->readFile(relativePath: 'README.md');

		$this->assertStringNotContainsStringIgnoringCase(
			needle: 'jsdelivr',
			haystack: $readme,
			message: 'README.md must not claim fonts load from the jsdelivr CDN.'
		);
		$this->assertDoesNotMatchRegularExpression(
			pattern: '/Loaded via CDN|CDN-based font/i',
			string: $readme,
			message: 'README.md must not describe CDN-based font delivery.'
		);
		$this->assertMatchesRegularExpression(
			pattern: '/self-hosted|bundled/i',
			string: $readme,
			message: 'README.md must describe the self-hosted, bundled font delivery.'
		);

		$compliance = $this->readFile(relativePath: 'docs/reference/compliance.md');
		$this->assertDoesNotMatchRegularExpression(
			pattern: '/Font declared but not loaded|files not loaded/i',
			string: $compliance,
			message: 'compliance.md must not claim the bundled font is "not loaded".'
		);
	}

	/**
	 * The token-set count stated in README.md equals the token-sets.json inventory,
	 * and project.md does not state a different total.
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md#scenario-readme-count-equals-the-inventory
	 *
	 * @return void
	 */
	public function testReadmeCountEqualsInventory(): void {
		$count = $this->tokenSetCount();
		$readme = $this->readFile(relativePath: 'README.md');

		// Canonical bold count in the Features section: "**41 token sets**".
		$this->assertMatchesRegularExpression(
			pattern: '/\*\*(\d+) token sets\*\*/',
			string: $readme,
			message: 'README.md must state a bold canonical token-set count (e.g. "**41 token sets**").'
		);
		preg_match('/\*\*(\d+) token sets\*\*/', $readme, $m);
		$this->assertSame(
			expected: $count,
			actual: (int)$m[1],
			message: 'The token-set count stated in README.md must equal the token-sets.json inventory.'
		);

		// project.md must state the same total, both in prose and in the section heading.
		$project = $this->readFile(relativePath: 'project.md');
		$this->assertMatchesRegularExpression(
			pattern: '/provides ' . $count . ' token sets/',
			string: $project,
			message: 'project.md must state the real token-set total in its overview.'
		);
		$this->assertMatchesRegularExpression(
			pattern: '/## Token Sets \(' . $count . '\)/',
			string: $project,
			message: 'project.md "Token Sets" heading must state the real total.'
		);
		$this->assertDoesNotMatchRegularExpression(
			pattern: '/provides 39 token sets|## Token Sets \(39\)/',
			string: $project,
			message: 'project.md must not retain the stale "39 token sets" total.'
		);
	}

	/**
	 * token-audit.md scopes its verdict to the reviewed sets and never asserts a
	 * blanket production verdict over the unaudited community sets.
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md
	 *
	 * @return void
	 */
	public function testTokenAuditScopeStatedHonestly(): void {
		$doc = $this->readFile(relativePath: 'docs/reference/token-audit.md');

		// Must name the five manually-reviewed sets.
		foreach (['Rijkshuisstijl', 'Utrecht', 'Amsterdam', 'Den Haag', 'Rotterdam'] as $name) {
			$this->assertStringContainsString(
				needle: $name,
				haystack: $doc,
				message: "token-audit.md must name the reviewed set: {$name}"
			);
		}

		// Must mark the remaining sets as not individually audited.
		$this->assertMatchesRegularExpression(
			pattern: '/not (been )?individually audited|not individually reviewed/i',
			string: $doc,
			message: 'token-audit.md must mark the remaining sets as not individually audited.'
		);

		// Must not carry a blanket "APPROVED FOR PRODUCTION" verdict covering all sets.
		$this->assertDoesNotMatchRegularExpression(
			pattern: '/^\**Status\**:.*APPROVED FOR PRODUCTION\s*$/im',
			string: $doc,
			message: 'token-audit.md must not carry a blanket APPROVED FOR PRODUCTION verdict.'
		);

		// Any surviving "APPROVED FOR PRODUCTION" mention must sit in a five-sets-scoped line.
		if (preg_match('/APPROVED FOR PRODUCTION/i', $doc) === 1) {
			$this->assertMatchesRegularExpression(
				pattern: '/(five|5) .{0,80}APPROVED FOR PRODUCTION|APPROVED FOR PRODUCTION.{0,120}(five|5)/is',
				string: $doc,
				message: 'Any remaining APPROVED FOR PRODUCTION mention must be scoped to the five reviewed sets.'
			);
		}
	}

	/**
	 * README.md and the font-delivery compliance doc describe Marianne's
	 * real, legally-restricted situation honestly: bundled self-hosted under
	 * Etalab-2.0, restricted to French State agencies, off by default until
	 * an admin acknowledges eligibility, Inter used otherwise — and never
	 * claim it is unconditionally free/open, nor that no Marianne file ships.
	 *
	 * @spec openspec/specs/marianne-font/spec.md
	 *
	 * @return void
	 */
	public function testMarianneDocumentationDescribesTheGatedRestrictedSituationHonestly(): void {
		$readme = $this->readFile(relativePath: 'README.md');
		$compliance = $this->readFile(relativePath: 'docs/reference/compliance.md');

		foreach (['README.md' => $readme, 'docs/reference/compliance.md' => $compliance] as $label => $doc) {
			$this->assertMatchesRegularExpression(
				pattern: '/Etalab.{0,10}2\.0/i',
				string: $doc,
				message: "{$label} must state Marianne is bundled under the Etalab Open Licence 2.0."
			);
			$this->assertMatchesRegularExpression(
				pattern: "/French State agenc(y|ies)|administration de l'[ÉE]tat/i",
				string: $doc,
				message: "{$label} must state Marianne is restricted to French State agencies."
			);
			$this->assertMatchesRegularExpression(
				pattern: '/off by default|default[- ]off|inert by default/i',
				string: $doc,
				message: "{$label} must state Marianne is off by default."
			);

			// Must not claim Marianne is unconditionally free/open.
			$this->assertDoesNotMatchRegularExpression(
				pattern: '/Marianne is (a |an )?(unconditionally )?(free|open)[- ]?(source|font)?\b(?!.{0,20}(French State|reserved|restricted))/i',
				string: $doc,
				message: "{$label} must not describe Marianne as an unconditionally free/open font."
			);

			// Must not claim (pre-change wording) that no Marianne file exists.
			$this->assertDoesNotMatchRegularExpression(
				pattern: '/no (such )?Marianne file exists|no Marianne file (anywhere )?ships/i',
				string: $doc,
				message: "{$label} must not claim that no Marianne file ships in the app."
			);

			// Must not claim CDN / external-host delivery for Marianne (mirrors
			// testFontDocumentationMatchesBundledDelivery's Fira Sans guard).
			$this->assertDoesNotMatchRegularExpression(
				pattern: '/Marianne is (loaded|served|fetched) (via|from) (a )?(CDN|external)/i',
				string: $doc,
				message: "{$label} must not claim Marianne loads from a CDN or external host."
			);
		}
	}

	/**
	 * `css/systems/lasuite/marianne.css` never uses an `http://`/`https://`
	 * scheme — the gated Marianne layer is self-hosted, app-relative only.
	 *
	 * @spec openspec/specs/marianne-font/spec.md
	 *
	 * @return void
	 */
	public function testGatedMarianneStylesheetNeverUsesAnExternalScheme(): void {
		$css = $this->readFile(relativePath: 'css/systems/lasuite/marianne.css');

		$this->assertDoesNotMatchRegularExpression(
			pattern: '#url\(\s*[\'"]?https?://#i',
			string: $css,
			message: 'css/systems/lasuite/marianne.css must not load Marianne from an external http(s):// URL.'
		);
	}

	/**
	 * The Nextcloud refs CI actually provisions, read out of the workflow.
	 *
	 * `nextcloud-test-refs` is a JSON array embedded in YAML, e.g.
	 * `nextcloud-test-refs: '["stable32"]'`. Returned as integers so the
	 * comparison against `min-version` is numeric, not lexical — "stable9"
	 * sorts above "stable32" as a string and below it as a number, and only
	 * the second is the meaning anyone intends.
	 *
	 * @return int[] the major versions provisioned by CI, ascending
	 */
	private function testedNextcloudMajors(): array {
		$workflow = $this->readFile(relativePath: '.github/workflows/ci.yml');

		// Anchored to the start of a (possibly indented) line so the many
		// COMMENTS in this file that quote the key — including one quoting the
		// shared workflow's own default of ["stable31","stable32"] — cannot be
		// mistaken for the live setting. A comment line starts with '#'.
		$matched = preg_match(
			'/^[ \t]*nextcloud-test-refs:[ \t]*[\'"](?P<json>\[[^\]]*\])[\'"]/m',
			$workflow,
			$m
		);
		$this->assertSame(
			expected: 1,
			actual: $matched,
			message: '.github/workflows/ci.yml (from .github/workflow-sync.yml) must pin `nextcloud-test-refs` explicitly. '
			. 'Inheriting the shared default silently widens the tested matrix, which is how '
			. 'the floor and the matrix drifted apart in #241/#242.'
		);

		$refs = json_decode($m['json'], true);
		$this->assertIsArray(actual: $refs, message: 'nextcloud-test-refs must be a JSON array.');
		$this->assertNotEmpty(actual: $refs, message: 'nextcloud-test-refs must not be empty.');

		$majors = [];
		foreach ($refs as $ref) {
			$this->assertIsString(actual: $ref, message: 'Every nextcloud-test-refs entry must be a string.');
			$this->assertSame(
				expected: 1,
				actual: preg_match('/^stable(?P<major>\d+)$/', $ref, $r),
				message: "nextcloud-test-refs entry '{$ref}' must be of the form stableNN."
			);
			$majors[] = (int)$r['major'];
		}

		sort($majors);
		return $majors;
	}

	/**
	 * The declared Nextcloud range and the CI matrix say the same thing.
	 *
	 * `min-version` is enforced at install time and decides which servers the
	 * app store offers this app to. A floor ABOVE the matrix makes
	 * `occ app:enable` refuse on a tested leg; a floor BELOW it advertises
	 * versions that no leg has ever exercised. This repo shipped each defect
	 * once — #241 then #242 — because nothing compared the two files.
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md#scenario-declared-floor-equals-the-lowest-tested-nextcloud-ref
	 *
	 * @return void
	 */
	public function testDeclaredNextcloudRangeMatchesTheTestedMatrix(): void {
		$info = simplexml_load_string($this->readFile(relativePath: 'appinfo/info.xml'));
		$this->assertNotFalse(condition: $info, message: 'appinfo/info.xml must be well-formed XML.');

		$min = (int)$info->dependencies->nextcloud['min-version'];
		$max = (int)$info->dependencies->nextcloud['max-version'];
		$this->assertGreaterThan(minimum: 0, actual: $min, message: 'appinfo/info.xml must declare <nextcloud min-version>.');
		$this->assertGreaterThan(minimum: 0, actual: $max, message: 'appinfo/info.xml must declare <nextcloud max-version>.');

		$tested = $this->testedNextcloudMajors();
		$lowest = $tested[0];
		$highest = $tested[\count($tested) - 1];
		$list = implode(', ', $tested);

		$this->assertGreaterThanOrEqual(
			minimum: $min,
			actual: $lowest,
			message: "appinfo/info.xml declares min-version={$min}, but CI provisions stable{$lowest}. "
			. 'min-version is enforced at install time, so `occ app:enable` will REFUSE on that '
			. 'leg and the run fails later with an unrelated "app is not installed or enabled".'
		);

		$this->assertSame(
			expected: $min,
			actual: $lowest,
			message: "appinfo/info.xml declares min-version={$min}, but the lowest ref CI tests is "
			. "stable{$lowest} (matrix: {$list}). Every version between {$min} and {$lowest} is "
			. 'advertised to the app store and exercised by nothing.'
		);

		$this->assertGreaterThanOrEqual(
			minimum: $highest,
			actual: $max,
			message: "appinfo/info.xml declares max-version={$max}, but CI tests stable{$highest}."
		);
	}

	/**
	 * The declared PHP floor is satisfiable on the declared Nextcloud floor.
	 *
	 * Nextcloud 32 is the first release whose own PHP floor is 8.3. Declaring
	 * `<php min-version="8.3"/>` alongside a Nextcloud floor below 32 is not a
	 * wider support range — it is two declarations that contradict each other,
	 * and the app store resolves the contradiction by offering the app to
	 * instances whose PHP it cannot run on.
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md#scenario-declared-php-floor-is-satisfiable-on-the-declared-nextcloud-floor
	 *
	 * @return void
	 */
	public function testDeclaredPhpFloorIsSatisfiableOnTheDeclaredNextcloudFloor(): void {
		$info = simplexml_load_string($this->readFile(relativePath: 'appinfo/info.xml'));
		$this->assertNotFalse(condition: $info, message: 'appinfo/info.xml must be well-formed XML.');

		$php = (string)$info->dependencies->php['min-version'];
		$nc = (int)$info->dependencies->nextcloud['min-version'];

		if (version_compare($php, '8.3', '>=') === false) {
			$this->markTestSkipped(message: 'PHP floor is below 8.3 — this invariant does not apply.');
		}

		$this->assertGreaterThanOrEqual(
			minimum: 32,
			actual: $nc,
			message: "appinfo/info.xml declares php min-version={$php} with nextcloud min-version={$nc}. "
			. 'Nextcloud 32 is the first release whose own PHP floor is 8.3; below it the two '
			. 'declarations contradict each other.'
		);
	}

	/**
	 * Every `@e2e exclude ... covered by <Class>::<method>` in openspec/specs/
	 * names a test method that actually exists.
	 *
	 * An `@e2e exclude` is the one thing that makes gate-19 stop asking for
	 * coverage of a scenario, so it is the exact shape a blind spot takes. The
	 * gate itself only requires a non-empty REASON — any prose satisfies it.
	 * Whenever a reason claims a named PHPUnit method covers the scenario, that
	 * claim must be checkable, or the exclusion is prose standing in for a test.
	 *
	 * Deliberately narrow: exclusions whose reason does NOT name a method (e.g.
	 * "documentation invariant", "API-layer assertion") are untouched. Widening
	 * this to demand a named method everywhere would be a different decision.
	 *
	 * @spec openspec/specs/claim-accuracy/spec.md
	 *
	 * @return void
	 */
	public function testEveryNamedE2eExclusionPointsAtATestThatExists(): void {
		$root = $this->repoRoot();
		$specs = glob($root . '/openspec/specs/*/spec.md');
		$this->assertNotEmpty(actual: $specs, message: 'openspec/specs/ must contain specs to scan.');

		$claims = [];
		foreach ($specs as $spec) {
			$text = file_get_contents($spec);
			$this->assertIsString(actual: $text);
			preg_match_all(
				'/covered by\s+(?P<class>[A-Za-z_][A-Za-z0-9_]*)::(?P<method>[A-Za-z_][A-Za-z0-9_]*)/',
				$text,
				$matches,
				PREG_SET_ORDER
			);
			foreach ($matches as $match) {
				$claims[] = [
					'spec' => str_replace($root . '/', '', $spec),
					'class' => $match['class'],
					'method' => $match['method'],
				];
			}
		}

		// A scan that matched nothing and a scan that is broken are the same
		// output. This repo HAS such claims, so an empty result means the regex
		// stopped working, not that the claims became true.
		$this->assertNotEmpty(
			actual: $claims,
			message: 'No "covered by Class::method" claims found in openspec/specs/. Either every one was '
			. 'removed, or this scanner no longer matches the format it is supposed to check.'
		);

		$index = [];
		$rii = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($root . '/tests'));
		foreach ($rii as $file) {
			if ($file->isFile() === false || str_ends_with($file->getFilename(), 'Test.php') === false) {
				continue;
			}

			$body = file_get_contents($file->getPathname());
			if ($body === false) {
				continue;
			}

			$index[basename($file->getFilename(), '.php')] = $body;
		}

		foreach ($claims as $claim) {
			$this->assertArrayHasKey(
				key: $claim['class'],
				array: $index,
				message: "{$claim['spec']} claims coverage by {$claim['class']}::{$claim['method']}, "
				. "but no tests/**/{$claim['class']}.php exists."
			);
			$this->assertStringContainsString(
				needle: "function {$claim['method']}(",
				haystack: $index[$claim['class']],
				message: "{$claim['spec']} claims coverage by {$claim['class']}::{$claim['method']}, "
				. 'but that class has no such method — the exclusion is prose standing in for a test.'
			);
		}
	}
}
