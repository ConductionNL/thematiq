<?php

/**
 * Tests for AppMenuAppTitles and the menu's `appTitles`.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/changes/menu-app-titles/specs/workplace-layout/spec.md#requirement-a-token-set-may-rename-an-app-without-grouping-the-menu
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuAppTitles;
use OCA\Thematiq\Service\CopyValues;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * A set names an app without grouping the menu: "Vandaag" for launchpad.
 */
#[CoversClass(AppMenuAppTitles::class)]
#[UsesClass(CopyValues::class)]
final class AppMenuAppTitlesTest extends TestCase {

	/**
	 * A language map gives the request's language; plain text stays as written.
	 *
	 * @return void
	 */
	public function testTitlesAreReadInTheRequestLanguage(): void {
		$value = ['launchpad' => ['nl' => 'Vandaag', 'en' => 'Today'], 'files' => 'Bestanden'];

		$this->assertSame(expected: ['launchpad' => 'Vandaag', 'files' => 'Bestanden'], actual: AppMenuAppTitles::clean(value: $value, language: 'nl'));
		$this->assertSame(expected: 'Today', actual: AppMenuAppTitles::clean(value: $value, language: 'en')['launchpad']);
	}//end testTitlesAreReadInTheRequestLanguage()

	/**
	 * An invalid app id, an empty title or a value that is no block gives nothing.
	 *
	 * @return void
	 */
	public function testInvalidEntriesAreLeftOut(): void {
		$value = ['Launch Pad' => 'x', 'dossiq' => '', 'pipelinq' => ['path' => 1], 0 => 'y'];

		$this->assertSame(expected: [], actual: AppMenuAppTitles::clean(value: $value, language: 'nl'));
		$this->assertSame(expected: [], actual: AppMenuAppTitles::clean(value: 'launchpad', language: 'nl'));
	}//end testInvalidEntriesAreLeftOut()

	/**
	 * Titles past MAX are dropped.
	 *
	 * @return void
	 */
	public function testTitlesPastTheLimitAreDropped(): void {
		$value = [];
		for ($i = 0; $i <= AppMenuAppTitles::MAX; $i++) {
			$value['app' . $i] = 'App ' . $i;
		}

		$this->assertCount(expectedCount: AppMenuAppTitles::MAX, haystack: AppMenuAppTitles::clean(value: $value, language: 'nl'));
	}//end testTitlesPastTheLimitAreDropped()
}//end class
