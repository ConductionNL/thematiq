<?php

/**
 * Unit tests for FigmaTokenWriter's Tokens Studio placement.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/figma-token-files/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\FigmaTokenWriter;
use OCA\Thematiq\Service\StudioToken;
use OCA\Thematiq\Service\StudioWriteRun;
use OCA\Thematiq\Service\TokenSetDownload;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * Pins which tokens a Tokens Studio file leaves out.
 */
#[CoversClass(FigmaTokenWriter::class)]
#[UsesClass(TokenSetDownload::class)]
#[UsesClass(StudioWriteRun::class)]
#[UsesClass(StudioToken::class)]
final class FigmaTokenWriterTest extends TestCase {

	/**
	 * A token without a reference, a colour or a declared value is left out; a declared one is written.
	 *
	 * @return void
	 */
	public function testATokenWithNoValueToWriteIsLeftOut(): void {
		$extension = ['$extensions' => ['nl.conduction.thematiq' => ['cssVariable' => '--size-declared']]];
		$document = [
			'size' => [
				'free' => ['$value' => 16, '$type' => 'dimension'],
				'declared' => ['$value' => 16, '$type' => 'dimension'] + $extension,
			],
		];

		$declarations = ['--size-declared' => ' 2rem '];
		$out = (new FigmaTokenWriter())->write(document: $document, declarations: $declarations, format: 'tokens-studio', setId: 's', setName: 'S');
		$tree = json_decode((string)json_encode($out['s']), true);

		$this->assertSame(expected: ['size' => ['declared' => ['$value' => '2rem', '$type' => 'dimension']]], actual: $tree);
	}//end testATokenWithNoValueToWriteIsLeftOut()

	/**
	 * A CSS-only property with no name is left out, and one whose path runs through a token does not replace it.
	 *
	 * @return void
	 */
	public function testACssOnlyPropertyNeverReplacesAToken(): void {
		$document = [
			'a' => ['$value' => '{b.c}', '$type' => 'color'],
			'$extensions' => ['nl.conduction.thematiq' => ['cssOnly' => ['---' => '1px', '--a-b' => '2px', '--d-e' => '3px']]],
		];

		$out = (new FigmaTokenWriter())->write(document: $document, declarations: [], format: 'tokens-studio-legacy', setId: 's', setName: 'S');
		$tree = json_decode((string)json_encode($out['s']), true);

		$this->assertSame(
			expected: ['a' => ['value' => '{b.c}', 'type' => 'color'], 'd' => ['e' => ['value' => '3px', 'type' => 'other']]],
			actual: $tree
		);
	}//end testACssOnlyPropertyNeverReplacesAToken()
}//end class
