<?php

/**
 * Static guard for the upstream freshness toggle on the admin page.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/upstream-freshness/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Templates;

use PHPUnit\Framework\TestCase;

/**
 * Enabling the daily check is a knowing choice: the toggle starts unchecked,
 * its translated label names the daily request and the host, and its hint says
 * it applies nothing by itself.
 */
class AdminUpstreamFreshnessToggleTest extends TestCase {

	/**
	 * The admin template source.
	 *
	 * @return string The source.
	 */
	private function template(): string {
		return (string)file_get_contents(dirname(__DIR__, 3) . '/templates/settings/admin.php');
	}//end template()

	/**
	 * The toggle ships unchecked, so nothing is requested until an administrator enables it.
	 *
	 * @return void
	 * @spec openspec/specs/upstream-freshness/spec.md#scenario-admin-enables-the-check-knowingly
	 */
	public function testTheToggleShipsUncheckedAndTiedToItsHint(): void {
		$found = preg_match('/<input type="checkbox" id="nldesign-upstream-freshness-toggle"[^>]*>/', $this->template(), $match);

		$this->assertSame(expected: 1, actual: $found, message: 'The toggle must ship in the admin template.');
		$this->assertStringNotContainsString(needle: 'checked', haystack: $match[0]);
		$this->assertStringContainsString(needle: 'aria-describedby="thematiq-upstream-hint"', haystack: $match[0]);
	}//end testTheToggleShipsUncheckedAndTiedToItsHint()

	/**
	 * The label states the daily request and the upstream host, through the translator.
	 *
	 * @return void
	 */
	public function testTheLabelNamesTheDailyRequestAndTheHost(): void {
		$found = preg_match(
			'/<label for="nldesign-upstream-freshness-toggle"><\?php p\(\$l->t\(\'([^\']+)\'\)\); \?><\/label>/',
			$this->template(),
			$match
		);

		$this->assertSame(expected: 1, actual: $found, message: 'The label must be translated and tied to the toggle.');
		$this->assertStringContainsString(needle: 'daily', haystack: $match[1]);
		$this->assertStringContainsString(needle: 'api.github.com', haystack: $match[1]);
	}//end testTheLabelNamesTheDailyRequestAndTheHost()

	/**
	 * The hint says the check is off by default and applies nothing.
	 *
	 * @return void
	 */
	public function testTheHintSaysItIsOffAndAppliesNothing(): void {
		$found = preg_match('/id="thematiq-upstream-hint"[^>]*><\?php p\(\$l->t\(\'([^\']+)\'\)\); \?>/', $this->template(), $match);

		$this->assertSame(expected: 1, actual: $found);
		$this->assertStringContainsString(needle: 'Off by default', haystack: $match[1]);
		$this->assertStringContainsString(needle: 'never applies anything', haystack: $match[1]);
	}//end testTheHintSaysItIsOffAndAppliesNothing()
}//end class
