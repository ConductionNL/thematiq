<?php

/**
 * Shipped token-set vocabulary audit — PHPUnit inventory gate.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * Turns "the examples look correct" into a mechanical statement: every shipped
 * `css/tokens/*.css` set whose design system reads the `--nldesign-*`
 * vocabulary MUST declare the required semantic tokens itself, MUST NOT declare
 * `--nldesign-*` names nothing can consume, and MUST agree with
 * `token-sets.json` about its own primary colour. A set that fails is not a
 * cosmetic problem: the cascade falls through to
 * `css/systems/nldesign/defaults.css`, so the set renders as Rijkshuisstijl
 * rather than as its own brand.
 *
 * The sets that fail are allow-listed in
 * `tests/Unit/fixtures/token-set-vocabulary-allowlist.json` so CI stays green
 * while the converter regenerates them; the gate fails BOTH on a set
 * that is incomplete and not listed AND on a listed set that has since started
 * passing (so the list can only shrink). The allow-list must be empty once
 * every shipped set is complete.
 *
 * No Nextcloud runtime required — pure filesystem work over the repo's own
 * `css/`, `token-sets.json` and `design-systems.json`, mirroring the
 * `tests/Unit/TokenSetContrastAuditTest.php` static-inventory pattern.
 *
 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\TokenSetVocabularyAuditService;
use OCA\Thematiq\Tests\Unit\Support\FileList;
use PHPUnit\Framework\TestCase;

/**
 * Static vocabulary-inventory regression test (no Nextcloud runtime required).
 */
class TokenSetVocabularyTest extends TestCase {

	/**
	 * Repository root, derived from this test file's location.
	 *
	 * @return string
	 */
	private function repoRoot(): string {
		return \dirname(__DIR__, 2);
	}//end repoRoot()

	/**
	 * Build the audit service from its real (pure) collaborator.
	 *
	 * @return TokenSetVocabularyAuditService
	 */
	private function service(): TokenSetVocabularyAuditService {
		return new TokenSetVocabularyAuditService(parser: new CssParserService());
	}//end service()

	/**
	 * The allow-listed known-incomplete set ids.
	 *
	 * @return array<int, string>
	 */
	private function allowlist(): array {
		$path = $this->repoRoot() . '/tests/Unit/fixtures/token-set-vocabulary-allowlist.json';
		$this->assertFileExists(filename: $path, message: 'The known-incomplete allow-list fixture must exist.');

		$decoded = json_decode((string)file_get_contents($path), true);
		$this->assertIsArray(actual: $decoded, message: 'The allow-list fixture must be a JSON object.');
		$this->assertArrayHasKey(key: 'sets', array: $decoded, message: 'The allow-list fixture must carry a "sets" array.');
		$this->assertIsArray(actual: $decoded['sets'], message: 'The allow-list "sets" key must be an array.');

		return $decoded['sets'];
	}//end allowlist()

	/**
	 * Every shipped set is either vocabulary-complete or explicitly
	 * allow-listed as known-incomplete.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
	 *
	 * @return void
	 * @spec openspec/specs/zuiddrecht-token-set/spec.md#scenario-the-vocabulary-audit-passes
	 * @spec openspec/specs/school-token-sets/spec.md#scenario-the-vocabulary-audit-passes
	 * @spec openspec/specs/token-sets/spec.md#scenario-the-manifest-primary-follows-the-css-not-the-reverse
	 */
	public function testEveryShippedSetIsCompleteOrAllowListed(): void {
		$allowlist = $this->allowlist();
		$results = $this->service()->auditAll($this->repoRoot());

		$this->assertNotEmpty(actual: $results, message: 'css/tokens/ must contain at least one shipped set.');

		$offenders = [];
		foreach ($results as $result) {
			if ($result['auditable'] === false || $result['complete'] === true) {
				continue;
			}

			if (\in_array($result['id'], $allowlist, true) === true) {
				continue;
			}

			$reasons = [];
			if ($result['missingRequired'] !== []) {
				$reasons[] = \count($result['missingRequired']) . ' missing required ('
					. implode(', ', $result['missingRequired']) . ')';
			}

			if ($result['foreignNldesignNames'] !== []) {
				$reasons[] = \count($result['foreignNldesignNames']) . ' declared name(s) nothing reads ('
					. implode(', ', $result['foreignNldesignNames']) . ')';
			}

			if ($result['primaryMismatch'] === true) {
				$reasons[] = 'primary colour ' . (string)$result['cssPrimary']
					. ' disagrees with token-sets.json ' . (string)$result['declaredPrimary'];
			}

			$offenders[] = $result['id'] . ': ' . implode('; ', $reasons);
		}//end foreach

		$this->assertSame(
			expected: [],
			actual: $offenders,
			message: "These shipped token sets are vocabulary-incomplete and NOT allow-listed.\n"
			. "Fix the set, or (only for a set the converter has yet to regenerate)\n"
			. "add its id to tests/Unit/fixtures/token-set-vocabulary-allowlist.json:\n  - "
			. implode("\n  - ", $offenders)
		);
	}//end testEveryShippedSetIsCompleteOrAllowListed()

	/**
	 * The allow-list is closed: every shipped set is complete, so adding a
	 * new incomplete set to the list cannot silence the gate.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-the-known-incomplete-allow-list-is-empty
	 *
	 * @return void
	 * @spec openspec/specs/school-token-sets/spec.md#scenario-the-vocabulary-audit-passes
	 */
	public function testAllowlistIsEmpty(): void {
		$this->assertSame(
			expected: [],
			actual: $this->allowlist(),
			message: 'tests/Unit/fixtures/token-set-vocabulary-allowlist.json must stay empty: fix the set instead of listing it.'
		);
	}//end testAllowlistIsEmpty()

	/**
	 * The allow-list can only shrink: an id that has started passing MUST be
	 * deleted from it, so progress is recorded rather than hidden.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
	 *
	 * @return void
	 */
	public function testAllowlistHasNoStaleEntries(): void {
		$results = $this->service()->auditAll($this->repoRoot());

		$stillFailing = [];
		foreach ($results as $result) {
			if ($result['auditable'] === true && $result['complete'] === false) {
				$stillFailing[] = $result['id'];
			}
		}

		$stale = array_values(array_diff($this->allowlist(), $stillFailing));

		$this->assertSame(
			expected: [],
			actual: $stale,
			message: 'These allow-list entries now pass the vocabulary audit and MUST be deleted from '
			. "tests/Unit/fixtures/token-set-vocabulary-allowlist.json:\n  - " . implode("\n  - ", $stale)
		);
	}//end testAllowlistHasNoStaleEntries()

	/**
	 * The gate is not vacuous: the rules must actually be able to pass and to
	 * fail. A vocabulary or required-token list broken in a way that fails (or
	 * passes) everything would otherwise look green forever.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
	 *
	 * @return void
	 */
	public function testAuditDistinguishesCompleteFromIncompleteSets(): void {
		$results = $this->service()->auditAll($this->repoRoot());

		$complete = [];
		$incomplete = [];
		foreach ($results as $result) {
			if ($result['auditable'] === false) {
				continue;
			}

			if ($result['complete'] === true) {
				$complete[] = $result['id'];
				continue;
			}

			$incomplete[] = $result['id'];
		}

		$this->assertNotEmpty(
			actual: $complete,
			message: 'No shipped set passes the vocabulary audit — the required-token list or the '
			. 'vocabulary scan is broken, not all 48 sets.'
		);
		// Every shipped set passes since thematiq#1006 emptied the allow-list, so the
		// "something is incomplete" half of this control now runs on a probe: a copy
		// of the app's own stylesheets plus one set that declares only a primary. An
		// audit that has stopped auditing would pass the probe too.
		$probe = $this->probeAppWithAnIncompleteSet();
		$result = $this->service()->auditSet($probe, 'probe', ['design_system' => 'nldesign']);
		$this->assertTrue(condition: $result['auditable'], message: 'The probe set must be audited.');
		$this->assertFalse(condition: $result['complete'], message: 'An nldesign set that declares only a primary must be incomplete.');
		$this->assertContains(needle: '--nldesign-color-text', haystack: $result['missingRequired']);
		$this->assertContains(
			needle: 'rijkshuisstijl',
			haystack: array_merge($complete, $incomplete),
			message: 'The default token set must always be audited.'
		);
	}//end testAuditDistinguishesCompleteFromIncompleteSets()

	/**
	 * A throwaway app root: the real design-systems.json and nldesign stylesheets,
	 * and one token set with nothing but a primary colour.
	 *
	 * @return string The probe app path.
	 */
	private function probeAppWithAnIncompleteSet(): string {
		$probe = sys_get_temp_dir() . '/thematiq-vocabulary-probe-' . getmypid();
		@mkdir($probe . '/css/tokens', 0777, true);
		@mkdir($probe . '/css/systems/nldesign', 0777, true);
		copy($this->repoRoot() . '/design-systems.json', $probe . '/design-systems.json');
		foreach (FileList::glob(pattern: $this->repoRoot() . '/css/systems/nldesign/*.css') as $file) {
			copy($file, $probe . '/css/systems/nldesign/' . basename($file));
		}

		file_put_contents($probe . '/css/tokens/probe.css', ":root {\n\t--nldesign-color-primary: #154273;\n}\n");
		file_put_contents($probe . '/token-sets.json', json_encode([['id' => 'probe', 'design_system' => 'nldesign']]));

		return $probe;
	}//end probeAppWithAnIncompleteSet()

	/**
	 * A set whose design system reads neither the `--nldesign-*` vocabulary
	 * nor a vocabulary of its own is reported as not auditable rather than as
	 * failing: `none` (stock Nextcloud).
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
	 *
	 * @return void
	 */
	public function testSetsOfNonConsumingDesignSystemsAreNotAudited(): void {
		$service = $this->service();
		$consuming = $service->nldesignConsumingSystems($this->repoRoot());

		$this->assertNotContains(needle: 'none', haystack: $consuming, message: 'The "none" design system loads no stylesheet at all.');
		$this->assertContains(needle: 'nldesign', haystack: $consuming, message: 'The nldesign stack reads the --nldesign-* vocabulary.');

		foreach ($service->auditAll($this->repoRoot()) as $result) {
			if (\in_array($result['designSystem'], $consuming, true) === true
				|| isset(TokenSetVocabularyAuditService::OWN_VOCABULARIES[$result['designSystem']]) === true
			) {
				continue;
			}

			$this->assertFalse(
				condition: $result['auditable'],
				message: $result['id'] . ' must not be audited against a vocabulary its design system never reads.'
			);
			$this->assertTrue(condition: $result['complete'], message: $result['id'] . ' must not be reported as incomplete when it is not audited.');
			$this->assertSame(
				expected: [],
				actual: $result['missingRequired'],
				message: $result['id'] . ' must report no missing tokens when it is not audited.'
			);
		}
	}//end testSetsOfNonConsumingDesignSystemsAreNotAudited()

	/**
	 * Summer Breeze is audited against its own `--summer-*` vocabulary
	 * (thematiq#1022): everything its stylesheets read is declared by its
	 * token file, nothing the file declares goes unread, and its primary agrees
	 * with `token-sets.json`.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-a-design-system-with-its-own-vocabulary-is-audited-against-it
	 *
	 * @return void
	 * @spec openspec/specs/token-sets/spec.md#scenario-every-name-the-summer-breeze-stylesheets-read-is-declared-by-its-token-file
	 */
	public function testSummerBreezeIsCompleteForItsOwnVocabulary(): void {
		$service = $this->service();
		$byId = [];
		foreach ($service->auditAll($this->repoRoot()) as $result) {
			$byId[$result['id']] = $result;
		}

		$this->assertArrayHasKey(key: 'summer-breeze', array: $byId);
		$result = $byId['summer-breeze'];

		$this->assertTrue(condition: $result['auditable'], message: 'summer-breeze must be audited, not skipped.');
		$this->assertSame(
			expected: [],
			actual: $result['missingRequired'],
			message: 'Names the summer-breeze stylesheets read that its token file does not declare.'
		);
		$this->assertSame(
			expected: [],
			actual: $result['foreignNldesignNames'],
			message: 'Names the summer-breeze token file declares that nothing reads.'
		);
		$this->assertFalse(
			condition: $result['primaryMismatch'],
			message: '--summer-color-primary ' . (string)$result['cssPrimary'] . ' disagrees with token-sets.json ' . (string)$result['declaredPrimary']
		);
		$this->assertTrue(condition: $result['complete']);

		// The audit reads the real stylesheets: the names it requires include
		// what theme.css maps onto Nextcloud's primary and main background.
		$layers = $service->ownVocabulary($this->repoRoot(), '--summer-');
		$this->assertContains(needle: '--summer-color-primary', haystack: $layers['read']);
		$this->assertContains(needle: '--summer-color-surface', haystack: $layers['read']);
	}//end testSummerBreezeIsCompleteForItsOwnVocabulary()

	/**
	 * The Node CLI (`npm run audit:token-sets`) and this service MUST agree
	 * about which design systems carry their own vocabulary, and under which
	 * prefix and primary token.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-a-design-system-with-its-own-vocabulary-is-audited-against-it
	 *
	 * @return void
	 */
	public function testNodeMirrorKnowsTheSameOwnVocabularies(): void {
		$script = (string)file_get_contents($this->repoRoot() . '/scripts/audit-token-sets.mjs');

		$this->assertSame(
			expected: 1,
			actual: preg_match('/const OWN_VOCABULARIES = \{(.*?)\n\}/s', $script, $block),
			message: 'scripts/audit-token-sets.mjs must declare an OWN_VOCABULARIES object.'
		);

		preg_match_all("/'([a-z0-9-]+)': \{ prefix: '([^']+)', primary: '([^']+)' \}/", $block[1], $matches, PREG_SET_ORDER);
		$mirror = [];
		foreach ($matches as $match) {
			$mirror[$match[1]] = ['prefix' => $match[2], 'primary' => $match[3]];
		}

		$this->assertSame(
			expected: TokenSetVocabularyAuditService::OWN_VOCABULARIES,
			actual: $mirror,
			message: 'OWN_VOCABULARIES has drifted between PHP and Node: update both.'
		);
	}//end testNodeMirrorKnowsTheSameOwnVocabularies()

	/**
	 * The Node CLI (`npm run audit:token-sets`) and this service MUST require
	 * the same tokens. The two lists are duplicated by design — one per runtime,
	 * no build step between them — so the duplication is guarded here rather
	 * than trusted.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
	 *
	 * @return void
	 * @spec openspec/specs/token-sets/spec.md#scenario-the-audit-is-runnable-without-a-php-runtime
	 */
	public function testNodeMirrorRequiresTheSameTokens(): void {
		$script = (string)file_get_contents($this->repoRoot() . '/scripts/audit-token-sets.mjs');
		$this->assertNotSame(expected: '', actual: $script, message: 'scripts/audit-token-sets.mjs must be readable.');

		$this->assertSame(
			expected: 1,
			actual: preg_match('/const REQUIRED_TOKENS = \[(.*?)\]/s', $script, $block),
			message: 'scripts/audit-token-sets.mjs must declare a REQUIRED_TOKENS array.'
		);

		preg_match_all("/'(--nldesign-[a-z0-9-]+)'/", $block[1], $matches);

		$this->assertSame(
			expected: TokenSetVocabularyAuditService::REQUIRED_TOKENS,
			actual: $matches[1],
			message: 'scripts/audit-token-sets.mjs REQUIRED_TOKENS has drifted from '
			. 'TokenSetVocabularyAuditService::REQUIRED_TOKENS — update both.'
		);
	}//end testNodeMirrorRequiresTheSameTokens()

	/**
	 * Every required token is a name the app's own CSS layers can actually
	 * consume — the required list is a subset of the declared vocabulary, so
	 * the audit can never demand a token nothing reads.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
	 *
	 * @return void
	 */
	public function testRequiredTokensAreThemselvesInTheVocabulary(): void {
		$vocabulary = $this->service()->declaredVocabulary($this->repoRoot());

		$orphans = array_values(array_diff(TokenSetVocabularyAuditService::REQUIRED_TOKENS, $vocabulary));

		$this->assertSame(
			expected: [],
			actual: $orphans,
			message: 'These required tokens are not declared or read by any CSS layer, so requiring '
			. "them would be meaningless:\n  - " . implode("\n  - ", $orphans)
		);
	}//end testRequiredTokensAreThemselvesInTheVocabulary()
}//end class
