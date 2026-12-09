<?php

/**
 * Thematiq File Dark Values Test.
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
 * @spec openspec/specs/dark-colours-from-a-file/spec.md#requirement-dark-colours-from-a-file-are-kept
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\DtcgTokenLeaves;
use OCA\Thematiq\Service\FileDarkValues;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * Dark values read from a file: colour objects give their hex; references, sums and empties are dropped.
 */
#[CoversClass(FileDarkValues::class)]
#[UsesClass(DtcgTokenLeaves::class)]
class FileDarkValuesTest extends TestCase {

	/**
	 * A dark tree's leaves become declarations; only usable values survive.
	 *
	 * @return void
	 */
	public function testFromTreeKeepsOnlyUsableValues(): void {
		$tree = [
			'color' => [
				'hexobject' => ['$value' => ['colorSpace' => 'srgb', 'hex' => '#112233']],
				'text' => ['$value' => '  #445566 '],
				'reference' => ['$value' => '{color.text}'],
				'blank' => ['$value' => '   '],
				'number' => ['$value' => 12],
				'nohex' => ['$value' => ['colorSpace' => 'srgb']],
			],
		];

		$this->assertSame(
			expected: ['--color-hexobject' => '#112233', '--color-text' => '#445566'],
			actual: (new FileDarkValues())->fromTree(tree: $tree)
		);
	}//end testFromTreeKeepsOnlyUsableValues()

	/**
	 * The OpenProject plugin's dark roles map onto their tokens; a hex object is read, an unknown role dropped.
	 *
	 * @return void
	 */
	public function testPluginDark(): void {
		$document = ['$extensions' => ['nl.conduction.openproject-thematiq' => ['dark' => [
			'primary' => ['hex' => '#000000'],
			'action' => '{ref}',
			'unknown' => '#ffffff',
		]]]];

		$this->assertSame(
			expected: ['--nldesign-color-primary' => '#000000'],
			actual: (new FileDarkValues())->pluginDark(document: $document)
		);
	}//end testPluginDark()
}//end class
