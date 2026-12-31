<?php

/**
 * Every action the code logs is in the audit vocabulary.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/theming-audit/spec.md#requirement-append-only-audit-entries
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ThemingAuditService;
use PHPUnit\Framework\TestCase;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;

/**
 * ThemingAuditService::log() drops an action outside its vocabulary with only a
 * warning, so a misnamed action silently loses its entry (#2576). This reads
 * every call site in lib/ and fails on an action the log would drop.
 */
class ThemingAuditVocabularyTest extends TestCase {

	/**
	 * The call sites that pass their action on from a variable, by file, with
	 * the expression they pass. Their literal actions are read where they are
	 * called (`action:` / `auditAction:` arguments, a default, a constant).
	 *
	 * @var array<string, string>
	 */
	private const FORWARDERS = [
		'Controller/SettingsController.php' => '$action',
		'Service/ActiveTokenSetService.php' => '$auditAction',
		'Service/ScheduledSwitchService.php' => 'self::AUDIT_ACTION',
	];

	/**
	 * Every action named in lib/ is in the vocabulary.
	 *
	 * @return void
	 */
	public function testEveryLoggedActionIsInTheVocabulary(): void {
		$found = [];
		$unknown = [];
		foreach ($this->sources() as $file => $code) {
			foreach ($this->actionsIn(code: $code) as $action) {
				$found[$action] = true;
				if (in_array($action, ThemingAuditService::VOCABULARY, true) === false) {
					$unknown[] = $file . ': ' . $action;
				}
			}
		}

		// A regex that stopped matching would pass on nothing at all.
		$this->assertGreaterThan(minimum: 15, actual: count($found));
		$this->assertSame(expected: [], actual: $unknown, message: 'Actions the audit log would drop; add them to ThemingAuditService::VOCABULARY.');
	}//end testEveryLoggedActionIsInTheVocabulary()

	/**
	 * Every log() call names its action literally, or is a forwarder this test knows.
	 *
	 * @return void
	 */
	public function testEveryLogCallIsReadByThisTest(): void {
		$unread = [];
		foreach ($this->sources() as $file => $code) {
			preg_match_all('/->log\(\s*(?:action:\s*)?([^,)\s]+)/', $code, $matches);
			foreach ($matches[1] as $argument) {
				if (str_starts_with($argument, "'") === true || (self::FORWARDERS[$file] ?? null) === $argument) {
					continue;
				}

				$unread[] = $file . ': ' . $argument;
			}
		}

		$this->assertSame(expected: [], actual: $unread, message: 'A log() call with an action this test cannot read; list it in FORWARDERS.');
	}//end testEveryLogCallIsReadByThisTest()

	/**
	 * The actions the import and the custom CSS save log, which were dropped before.
	 *
	 * @return void
	 */
	public function testTheActionsThatWereDroppedAreKnown(): void {
		foreach (['config_imported', 'custom_css_written', 'custom_css_rejected', 'theming_sync_reset'] as $action) {
			$this->assertContains(needle: $action, haystack: ThemingAuditService::VOCABULARY);
		}
	}//end testTheActionsThatWereDroppedAreKnown()

	/**
	 * The two actions the portability and preview changes log are reserved in the vocabulary, so
	 * whichever change lands second can log them without the audit dropping the entry.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#scenario-reserved-cross-change-actions
	 *
	 * @return void
	 */
	public function testTheReservedCrossChangeActionsAreInTheVocabulary(): void {
		foreach (['config_imported', 'preview_published'] as $action) {
			$this->assertContains(needle: $action, haystack: ThemingAuditService::VOCABULARY);
		}

		$this->assertSame(
			expected: count(ThemingAuditService::VOCABULARY),
			actual: count(array_unique(ThemingAuditService::VOCABULARY)),
			message: 'no action is listed twice'
		);
	}//end testTheReservedCrossChangeActionsAreInTheVocabulary()

	/**
	 * The literal actions in a source file.
	 *
	 * @param string $code The PHP source.
	 *
	 * @return array<int, string> The actions.
	 */
	private function actionsIn(string $code): array {
		$patterns = [
			"/\b(?:action|auditAction):\s*'([a-z_]+)'/",
			"/->log\(\s*'([a-z_]+)'/",
			"/\\\$auditAction\s*=\s*'([a-z_]+)'/",
			"/const\s+AUDIT_ACTION\s*=\s*'([a-z_]+)'/",
		];
		$actions = [];
		foreach ($patterns as $pattern) {
			preg_match_all($pattern, $code, $matches);
			$actions = array_merge($actions, $matches[1]);
		}

		return $actions;
	}//end actionsIn()

	/**
	 * The PHP sources under lib/, by path relative to lib/.
	 *
	 * @return array<string, string> The sources.
	 */
	private function sources(): array {
		$root = dirname(__DIR__, 3) . '/lib/';
		$sources = [];
		$files = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root));
		foreach ($files as $file) {
			if ($file->isFile() === true && $file->getExtension() === 'php') {
				$sources[substr($file->getPathname(), strlen($root))] = (string)file_get_contents($file->getPathname());
			}
		}

		ksort($sources);

		return $sources;
	}//end sources()
}//end class
