<?php

/**
 * Thematiq Login Aside Test.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/changes/login-aside/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\LoginAside;
use PHPUnit\Framework\TestCase;

/**
 * The panel beside the login form: figures and one feature block.
 */
class LoginAsideTest extends TestCase {

	/**
	 * A source without an aside, or with nothing worth drawing, gives none.
	 *
	 * @return void
	 */
	public function testNothingToDrawGivesNoAside(): void {
		$this->assertNull(actual: LoginAside::fromSource(source: [], language: 'nl'));
		$this->assertNull(actual: LoginAside::fromSource(source: ['aside' => 'text'], language: 'nl'));
		$this->assertNull(
			actual: LoginAside::fromSource(
				source: ['aside' => ['figures' => [['label' => 'Geen waarde']], 'feature' => ['text' => 'Geen titel']]],
				language: 'nl'
			)
		);
	}//end testNothingToDrawGivesNoAside()

	/**
	 * Figures and the feature are read in the page's language; a figure
	 * without a value is left out.
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-aside-resolves-in-the-pages-language
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-aside-resolves-in-the-pages-language
	 */
	public function testFiguresAndFeatureFollowTheLanguage(): void {
		$source = [
			'aside' => [
				'figures' => [
					['label' => ['nl' => 'Vandaag', 'en' => 'Today'], 'value' => '1.248', 'caption' => ['nl' => 'nieuw', 'en' => 'new']],
					['label' => 'Zonder waarde'],
					['value' => ['nl' => '1,6 dag', 'en' => '1.6 days']],
				],
				'feature' => [
					'eyebrow' => 'Werkplek',
					'title' => ['nl' => 'Eén werkplek', 'en' => 'One workplace'],
				],
			],
		];

		$this->assertSame(
			expected: [
				'figures' => [
					['label' => 'Today', 'value' => '1.248', 'caption' => 'new'],
					['value' => '1.6 days'],
				],
				'feature' => ['eyebrow' => 'Werkplek', 'title' => 'One workplace'],
			],
			actual: LoginAside::fromSource(source: $source, language: 'en')
		);
	}//end testFiguresAndFeatureFollowTheLanguage()

	/**
	 * At most four figures are drawn; a list keyed by name is not a list.
	 *
	 * @return void
	 */
	public function testFiguresAreBounded(): void {
		$figures = array_fill(start_index: 0, count: 6, value: ['value' => '1']);
		$aside = LoginAside::fromSource(source: ['aside' => ['figures' => $figures]], language: 'nl');
		$this->assertCount(expectedCount: LoginAside::MAX_FIGURES, haystack: $aside['figures']);
		$this->assertNull(actual: $aside['feature']);

		$this->assertNull(
			actual: LoginAside::fromSource(source: ['aside' => ['figures' => ['a' => ['value' => '1']]]], language: 'nl')
		);
	}//end testFiguresAreBounded()

	/**
	 * A figure entry that is not an object is skipped, the others kept.
	 *
	 * @return void
	 */
	public function testNonObjectFigureIsSkipped(): void {
		$this->assertSame(
			expected: [['value' => '7']],
			actual: LoginAside::figures(listed: ['seven', 7, null, ['value' => '7']], language: 'nl')
		);
	}//end testNonObjectFigureIsSkipped()
}//end class
