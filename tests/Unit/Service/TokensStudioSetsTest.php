<?php

/**
 * Unit tests for TokensStudioSets: the sets of a Tokens Studio file, which are
 * dark, which brand themes it offers and how the light sets merge.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/figma-token-files/spec.md#requirement-a-file-from-figma-becomes-a-custom-token-set
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokensStudioSets;
use PHPUnit\Framework\TestCase;

/**
 * Light and dark sets are told apart by theme or by name; later sets replace earlier ones.
 */
class TokensStudioSetsTest extends TestCase {

	/**
	 * A colour token.
	 *
	 * @var array<string, string>
	 */
	private const WHITE = ['$value' => '#fff', '$type' => 'color'];

	/**
	 * A file with a light and a dark theme over core, light and dark sets.
	 *
	 * @return array<string, mixed>
	 */
	private static function lightAndDark(): array {
		return [
			'$themes'   => [
				['id' => 'l', 'name' => 'Light', 'selectedTokenSets' => ['core' => 'source', 'light' => 'enabled', 'dark' => 'disabled']],
				['id' => 'd', 'name' => 'Dark', 'selectedTokenSets' => ['core' => 'source', 'light' => 'disabled', 'dark' => 'enabled']],
			],
			'$metadata' => ['tokenSetOrder' => ['core', 'light', 'dark']],
			'core'      => ['a' => self::WHITE],
			'light'     => ['b' => self::WHITE],
			'dark'      => ['b' => ['$value' => '#000']],
		];
	}//end lightAndDark()

	/**
	 * A single file is one with themes or metadata.
	 *
	 * @return void
	 */
	public function testASingleFileHasThemesOrMetadata(): void {
		$sets = new TokensStudioSets();

		$this->assertTrue($sets->isSingleFile(document: self::lightAndDark()));
		$this->assertTrue($sets->isSingleFile(document: ['$metadata' => []]));
		$this->assertFalse($sets->isSingleFile(document: ['a' => 1]));
	}//end testASingleFileHasThemesOrMetadata()

	/**
	 * With a light and a dark theme, the dark sets are the ones only the dark theme switches on.
	 *
	 * @return void
	 */
	public function testTheDarkSetsAreTheOnesOnlyTheDarkThemeSwitchesOn(): void {
		$this->assertSame(['dark'], (new TokensStudioSets())->darkSets(document: self::lightAndDark()));
	}//end testTheDarkSetsAreTheOnesOnlyTheDarkThemeSwitchesOn()

	/**
	 * The order of the two themes does not matter.
	 *
	 * @return void
	 */
	public function testTheDarkSetsDoNotDependOnThemeOrder(): void {
		$document = self::lightAndDark();
		$document['$themes'] = array_reverse($document['$themes']);

		$this->assertSame(['dark'], (new TokensStudioSets())->darkSets(document: $document));
	}//end testTheDarkSetsDoNotDependOnThemeOrder()

	/**
	 * Without themes, a set called dark in any letter case is the dark set.
	 *
	 * @return void
	 */
	public function testWithoutThemesASetNamedDarkIsTheDarkSet(): void {
		$document = ['core' => ['a' => self::WHITE], 'Dark' => ['a' => ['$value' => '#111']]];
		$sets = new TokensStudioSets();

		$this->assertSame(['Dark'], $sets->darkSets(document: $document));
		$this->assertNull($sets->darkSets(document: ['core' => ['a' => self::WHITE]]));
	}//end testWithoutThemesASetNamedDarkIsTheDarkSet()

	/**
	 * Two themes that are both light, or both dark, or three themes give no dark sets.
	 *
	 * @return void
	 */
	public function testThemesThatDoNotSplitIntoLightAndDarkGiveNoDarkSets(): void {
		$sets = new TokensStudioSets();

		$this->assertNull($sets->darkSets(document: ['$themes' => [['id' => 'a', 'name' => 'Alpha'], ['id' => 'b', 'name' => 'Beta']]]));
		$this->assertNull($sets->darkSets(document: ['$themes' => [['name' => 'Dark'], ['id' => 'dark']]]));
		$this->assertNull($sets->darkSets(document: ['$themes' => [['name' => 'a'], ['name' => 'b'], ['name' => 'Dark']]]));
	}//end testThemesThatDoNotSplitIntoLightAndDarkGiveNoDarkSets()

	/**
	 * Two themes that are not light and dark are brand themes; otherwise there are none.
	 *
	 * @return void
	 */
	public function testBrandThemesNeedTwoThemesThatAreNotLightAndDark(): void {
		$sets   = new TokensStudioSets();
		$brands = [['id' => 'a', 'name' => 'Alpha'], ['id' => 'b', 'name' => 'Beta']];

		$this->assertSame($brands, $sets->brandThemes(document: ['$themes' => $brands]));
		$this->assertSame([], $sets->brandThemes(document: self::lightAndDark()));
		$this->assertSame([], $sets->brandThemes(document: ['$themes' => [['name' => 'x']]]));
		$this->assertSame([], $sets->brandThemes(document: []));
	}//end testBrandThemesNeedTwoThemesThatAreNotLightAndDark()

	/**
	 * The light tree is the merge of the sets that are not dark, later sets replacing earlier ones.
	 *
	 * @return void
	 */
	public function testTheLightTreeMergesTheSetsThatAreNotDark(): void {
		$skipped = [];

		$merged = (new TokensStudioSets())->merged(document: self::lightAndDark(), skipped: $skipped);

		$this->assertSame(['a' => self::WHITE, 'b' => self::WHITE], $merged);
		$this->assertSame([], $skipped);
	}//end testTheLightTreeMergesTheSetsThatAreNotDark()

	/**
	 * With one theme, an enabled or source set is kept and a set it does not enable is skipped and reported.
	 *
	 * @return void
	 */
	public function testASetTheOneThemeDoesNotEnableIsSkippedAndReported(): void {
		$document = [
			'$themes' => [['selectedTokenSets' => ['a' => 'enabled', 'b' => 'disabled', 'c' => 'source']]],
			'a'       => ['x' => self::WHITE],
			'b'       => ['y' => self::WHITE],
			'c'       => ['z' => self::WHITE],
		];
		$skipped = [];

		$merged = (new TokensStudioSets())->merged(document: $document, skipped: $skipped);

		$this->assertSame(['x' => self::WHITE, 'z' => self::WHITE], $merged);
		$this->assertSame([['path' => 'b', 'reason' => 'token-set-disabled']], $skipped);
	}//end testASetTheOneThemeDoesNotEnableIsSkippedAndReported()

	/**
	 * A later set replaces a token inside a group and keeps the tokens it does not mention.
	 *
	 * @return void
	 */
	public function testALaterSetReplacesATokenInsideAGroupAndKeepsTheRest(): void {
		$document = [
			's1' => ['g' => ['a' => self::WHITE, 'c' => self::WHITE]],
			's2' => ['g' => ['a' => ['$value' => '#222']]],
		];
		$skipped = [];

		$merged = (new TokensStudioSets())->merged(document: $document, skipped: $skipped);

		$this->assertSame(['g' => ['a' => ['$value' => '#222'], 'c' => self::WHITE]], $merged);
	}//end testALaterSetReplacesATokenInsideAGroupAndKeepsTheRest()

	/**
	 * The dark tree holds only the dark sets.
	 *
	 * @return void
	 */
	public function testTheDarkTreeHoldsOnlyTheDarkSets(): void {
		$sets = new TokensStudioSets();

		$this->assertSame(['b' => ['$value' => '#000']], $sets->darkTree(document: self::lightAndDark()));
		$this->assertSame([], $sets->darkTree(document: ['core' => ['a' => self::WHITE]]));
	}//end testTheDarkTreeHoldsOnlyTheDarkSets()

	/**
	 * A node is a token when it has a `$value`, or a `value` that is plain or comes with a string type.
	 *
	 * @return void
	 */
	public function testWhatCountsAsAToken(): void {
		$sets = new TokensStudioSets();

		$this->assertTrue($sets->isToken(node: ['$value' => 1]));
		$this->assertTrue($sets->isToken(node: ['value' => 'x']));
		$this->assertTrue($sets->isToken(node: ['value' => ['a'], 'type' => 'shadow']));
		$this->assertFalse($sets->isToken(node: ['value' => ['a']]));
		$this->assertFalse($sets->isToken(node: ['a' => 1]));
	}//end testWhatCountsAsAToken()
}//end class
