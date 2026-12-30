<?php

/**
 * Unit tests for PackageTokenSourceConverter, which turns a package's DTCG sources into bundle token sets.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/theme-as-code/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CustomTokenSetService;
use OCA\Thematiq\Service\DtcgValueChecker;
use OCA\Thematiq\Service\PackageTokenSourceConverter;
use OCA\Thematiq\Service\TokenSetConverterService;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use RuntimeException;

/**
 * Tests for PackageTokenSourceConverter.
 */
class PackageTokenSourceConverterTest extends TestCase {
	/**
	 * The DTCG converter.
	 *
	 * @var TokenSetConverterService&MockObject
	 */
	private TokenSetConverterService&MockObject $converter;

	/**
	 * The custom set id rules.
	 *
	 * @var CustomTokenSetService&MockObject
	 */
	private CustomTokenSetService&MockObject $customSets;

	/**
	 * The value rules.
	 *
	 * @var DtcgValueChecker&MockObject
	 */
	private DtcgValueChecker&MockObject $values;

	/**
	 * The converter under test.
	 *
	 * @var PackageTokenSourceConverter
	 */
	private PackageTokenSourceConverter $subject;

	/**
	 * Build the subject over mocks; every id of the form custom-* is a custom id.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->converter  = $this->createMock(type: TokenSetConverterService::class);
		$this->customSets = $this->createMock(type: CustomTokenSetService::class);
		$this->values     = $this->createMock(type: DtcgValueChecker::class);
		$this->customSets->method('isCustomId')->willReturnCallback(
			static fn (string $id): bool => str_starts_with($id, 'custom-')
		);
		$this->values->method('findInvalidColours')->willReturn([]);
		$this->subject = new PackageTokenSourceConverter(
			converter: $this->converter,
			customSets: $this->customSets,
			values: $this->values
		);
	}//end setUp()

	/**
	 * A converter result that yields CSS.
	 *
	 * @param array<string, mixed> $extra Keys to add or replace.
	 *
	 * @return array<string, mixed> The result.
	 */
	private function converted(array $extra = []): array {
		return array_replace(
			[
				'css'           => ':root{--a:1}',
				'errors'        => [],
				'importWarnings' => [],
				'manifestEntry' => ['theming' => ['primary' => '#00f'], 'upstreamVersion' => '2.0'],
			],
			$extra
		);
	}//end converted()

	/**
	 * A converted source is added to the bundle with its CSS, theming, warnings and version.
	 *
	 * @return void
	 */
	public function testAConvertedSourceIsAddedToTheBundle(): void {
		$this->converter->expects($this->once())->method('convert')->with(
			'{"doc":1}',
			'brand',
			'brand',
			['sourceName' => 'custom-brand.json', 'assetName' => 'custom-brand']
		)->willReturn($this->converted(extra: ['importWarnings' => ['w']]));
		$errors = [];

		$bundle = $this->subject->intoBundle(
			package: ['bundle' => ['other' => 'kept'], 'tokens' => ['custom-brand' => '{"doc":1}']],
			errors: $errors
		);

		$this->assertSame(expected: [], actual: $errors);
		$this->assertSame(expected: 'kept', actual: $bundle['other']);
		$this->assertSame(
			expected: [
				[
					'id'             => 'custom-brand',
					'name'           => 'brand',
					'css'            => ':root{--a:1}',
					'theming'        => ['primary' => '#00f'],
					'importWarnings' => ['w'],
					'version'        => '2.0',
				],
			],
			actual: $bundle['customTokenSets']
		);
	}//end testAConvertedSourceIsAddedToTheBundle()

	/**
	 * A source replaces the bundle entry of the same id, keeping its name and its other keys.
	 *
	 * @return void
	 */
	public function testASourceReplacesTheEntryOfTheSameIdKeepingItsName(): void {
		$this->converter->expects($this->once())->method('convert')->with(
			$this->anything(),
			'brand',
			'House brand',
			$this->anything()
		)->willReturn($this->converted(extra: ['manifestEntry' => []]));
		$errors = [];

		$bundle = $this->subject->intoBundle(
			package: [
				'bundle' => [
					'customTokenSets' => [
						['id' => 'custom-other', 'name' => 'Other'],
						['id' => 'custom-brand', 'name' => ' House brand ', 'theming' => ['x' => 1], 'note' => 'keep'],
					],
				],
				'tokens' => ['custom-brand' => '{}'],
			],
			errors: $errors
		);

		$this->assertCount(expectedCount: 2, haystack: $bundle['customTokenSets']);
		$this->assertSame(expected: ['id' => 'custom-other', 'name' => 'Other'], actual: $bundle['customTokenSets'][0]);
		$replaced = $bundle['customTokenSets'][1];
		$this->assertSame(expected: 'House brand', actual: $replaced['name']);
		$this->assertSame(expected: 'keep', actual: $replaced['note']);
		$this->assertSame(expected: ['x' => 1], actual: $replaced['theming']);
		$this->assertArrayNotHasKey(key: 'version', array: $replaced);
	}//end testASourceReplacesTheEntryOfTheSameIdKeepingItsName()

	/**
	 * A file name that is not a custom set id is refused and the converter is not run.
	 *
	 * @return void
	 */
	public function testAFileNameThatIsNotACustomIdIsRefused(): void {
		$this->converter->expects($this->never())->method('convert');
		$errors = [];

		$bundle = $this->subject->intoBundle(
			package: ['bundle' => [], 'tokens' => ['plain' => '{}']],
			errors: $errors
		);

		$this->assertSame(expected: [], actual: $bundle['customTokenSets']);
		$this->assertCount(expectedCount: 1, haystack: $errors);
		$this->assertSame(expected: 'plain', actual: $errors[0]['id']);
		$this->assertStringContainsString(needle: 'must be a custom token set id', haystack: $errors[0]['message']);
	}//end testAFileNameThatIsNotACustomIdIsRefused()

	/**
	 * A colour token that is not a colour refuses the source, one error per token, and keeps the existing entry.
	 *
	 * @return void
	 */
	public function testAnInvalidColourRefusesTheSourceAndKeepsTheExistingEntry(): void {
		$values = $this->createMock(type: DtcgValueChecker::class);
		$values->method('findInvalidColours')->willReturn(['color.primary' => 'banana', 'color.accent' => 'kiwi']);
		$subject = new PackageTokenSourceConverter(
			converter: $this->converter,
			customSets: $this->customSets,
			values: $values
		);
		$this->converter->expects($this->never())->method('convert');
		$errors = [];

		$bundle = $subject->intoBundle(
			package: [
				'bundle' => ['customTokenSets' => [['id' => 'custom-brand', 'name' => 'Old']]],
				'tokens' => ['custom-brand' => '{"color":{}}'],
			],
			errors: $errors
		);

		$this->assertSame(expected: [['id' => 'custom-brand', 'name' => 'Old']], actual: $bundle['customTokenSets']);
		$this->assertCount(expectedCount: 2, haystack: $errors);
		$this->assertSame(
			expected: 'tokens/custom-brand.json: color.primary: "banana" is not a valid color value.',
			actual: $errors[0]['message']
		);
	}//end testAnInvalidColourRefusesTheSourceAndKeepsTheExistingEntry()

	/**
	 * A converter that throws refuses the source with the exception message.
	 *
	 * @return void
	 */
	public function testAThrowingConverterRefusesTheSource(): void {
		$this->converter->method('convert')->willThrowException(new RuntimeException('bad document'));
		$errors = [];

		$bundle = $this->subject->intoBundle(
			package: ['bundle' => [], 'tokens' => ['custom-brand' => '{}']],
			errors: $errors
		);

		$this->assertSame(expected: [], actual: $bundle['customTokenSets']);
		$this->assertSame(
			expected: [['section' => 'tokens', 'id' => 'custom-brand', 'message' => 'tokens/custom-brand.json: bad document']],
			actual: $errors
		);
	}//end testAThrowingConverterRefusesTheSource()

	/**
	 * A result without CSS, or with converter errors, refuses the source.
	 *
	 * @return void
	 */
	public function testAResultWithoutCssOrWithErrorsRefusesTheSource(): void {
		$this->converter->method('convert')->willReturnOnConsecutiveCalls(
			$this->converted(extra: ['css' => '  ']),
			$this->converted(extra: ['errors' => ['broken']])
		);
		$errors = [];

		$bundle = $this->subject->intoBundle(
			package: ['bundle' => [], 'tokens' => ['custom-a' => '{}', 'custom-b' => '{}']],
			errors: $errors
		);

		$this->assertSame(expected: [], actual: $bundle['customTokenSets']);
		$this->assertCount(expectedCount: 2, haystack: $errors);
		$this->assertSame(
			expected: 'tokens/custom-a.json: the document could not be converted into a token set.',
			actual: $errors[0]['message']
		);
	}//end testAResultWithoutCssOrWithErrorsRefusesTheSource()

	/**
	 * A bundle whose customTokenSets is not a list is returned untouched.
	 *
	 * @return void
	 */
	public function testABundleWithANonListCustomTokenSetsIsReturnedAsItIs(): void {
		$this->converter->expects($this->never())->method('convert');
		$errors = [];
		$bundle = ['customTokenSets' => 'oops'];

		$this->assertSame(
			expected: $bundle,
			actual: $this->subject->intoBundle(package: ['bundle' => $bundle, 'tokens' => ['custom-a' => '{}']], errors: $errors)
		);
	}//end testABundleWithANonListCustomTokenSetsIsReturnedAsItIs()
}//end class
