<?php

/**
 * TokensStudioSets tells a Tokens Studio single file, its tokens and its brands apart.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/figma-token-files/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokensStudioSets;
use PHPUnit\Framework\TestCase;

/**
 * A file with `$themes` or `$metadata` is a single file; two themes that are not light and dark are brands.
 */
class TokensStudioSetsFileShapeTest extends TestCase {

	/**
	 * The sets under test.
	 *
	 * @var TokensStudioSets
	 */
	private TokensStudioSets $sets;

	/**
	 * Build the sets.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->sets = new TokensStudioSets();
	}//end setUp()

	/**
	 * Either marker makes a single file; a plain token tree does not.
	 *
	 * @return void
	 */
	public function testIsSingleFileNeedsThemesOrMetadata(): void {
		$this->assertTrue(condition: $this->sets->isSingleFile(document: ['$themes' => []]));
		$this->assertTrue(condition: $this->sets->isSingleFile(document: ['$metadata' => ['tokenSetOrder' => []]]));
		$this->assertFalse(condition: $this->sets->isSingleFile(document: ['color' => ['$value' => '#fff']]));
	}//end testIsSingleFileNeedsThemesOrMetadata()

	/**
	 * A node is a token with `$value`, or with `value` that is a scalar or carries a type.
	 *
	 * @return void
	 */
	public function testIsTokenReadsBothSpellings(): void {
		$this->assertTrue(condition: $this->sets->isToken(node: ['$value' => '#fff']));
		$this->assertTrue(condition: $this->sets->isToken(node: ['value' => '#fff']));
		$this->assertTrue(condition: $this->sets->isToken(node: ['value' => ['a' => 1], 'type' => 'typography']));
		$this->assertFalse(condition: $this->sets->isToken(node: ['value' => ['a' => 1]]));
		$this->assertFalse(condition: $this->sets->isToken(node: ['group' => ['$value' => '#fff']]));
	}//end testIsTokenReadsBothSpellings()

	/**
	 * Fewer than two themes are no brands.
	 *
	 * @return void
	 */
	public function testBrandThemesIsEmptyForFewerThanTwoThemes(): void {
		$this->assertSame(expected: [], actual: $this->sets->brandThemes(document: []));
		$this->assertSame(expected: [], actual: $this->sets->brandThemes(document: ['$themes' => [['id' => 'a']]]));
	}//end testBrandThemesIsEmptyForFewerThanTwoThemes()

	/**
	 * Two themes that are not a light and dark pair are returned as the brands.
	 *
	 * @return void
	 */
	public function testBrandThemesReturnsThemesThatAreNotLightAndDark(): void {
		$themes = [
			['id' => 'a', 'name' => 'Brand A', 'selectedTokenSets' => ['core' => 'source', 'a' => 'enabled']],
			['id' => 'b', 'name' => 'Brand B', 'selectedTokenSets' => ['core' => 'source', 'b' => 'enabled']],
		];

		$this->assertSame(expected: $themes, actual: $this->sets->brandThemes(document: ['$themes' => $themes]));
	}//end testBrandThemesReturnsThemesThatAreNotLightAndDark()

	/**
	 * A light and dark file is one house style, so it has no brands.
	 *
	 * @return void
	 */
	public function testBrandThemesIsEmptyForALightAndDarkFile(): void {
		$themes = [
			['id' => 'light', 'name' => 'Light', 'selectedTokenSets' => ['core' => 'source', 'light' => 'enabled']],
			['id' => 'dark', 'name' => 'Dark', 'selectedTokenSets' => ['core' => 'source', 'dark' => 'enabled']],
		];

		$this->assertSame(expected: ['dark'], actual: $this->sets->darkSets(document: ['$themes' => $themes]));
		$this->assertSame(expected: [], actual: $this->sets->brandThemes(document: ['$themes' => $themes]));
	}//end testBrandThemesIsEmptyForALightAndDarkFile()
}//end class
