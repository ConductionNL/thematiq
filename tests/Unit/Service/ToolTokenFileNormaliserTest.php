<?php

/**
 * Unit tests for the normaliser of an upload from a design tool.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-set-converter/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\FigmaTokenReader;
use OCA\Thematiq\Service\OpenProjectSetFile;
use OCA\Thematiq\Service\ToolTokenFileNormaliser;
use PHPUnit\Framework\TestCase;

/**
 * A file a tool wrote is rewritten for the importer, any other content is handed on unchanged.
 */
final class ToolTokenFileNormaliserTest extends TestCase {

	/**
	 * Content no tool wrote comes back byte for byte and names nothing as skipped.
	 *
	 * @return void
	 */
	public function testContentNoToolWroteIsNotTouched(): void {
		$skipped = [];
		$normaliser = new ToolTokenFileNormaliser();
		$css = ":root {\n\t--nldesign-color-primary: #123456;\n}\n";
		$dtcg = "{\n  \"color\": {\"primary\": {\"\$type\": \"color\", \"\$value\": \"#123456\"}}\n}";

		$this->assertSame(expected: $css, actual: $normaliser->normalise(content: $css, skipped: $skipped));
		$this->assertSame(expected: $dtcg, actual: $normaliser->normalise(content: $dtcg, skipped: $skipped));
		$this->assertSame(expected: '{not json', actual: $normaliser->normalise(content: '{not json', skipped: $skipped));
		$this->assertSame(expected: '', actual: $normaliser->normalise(content: '', skipped: $skipped));
		$this->assertSame(expected: [], actual: $skipped);
	}//end testContentNoToolWroteIsNotTouched()

	/**
	 * A path under `nldesign` gets its CSS name back, the rewrite of the Figma step.
	 *
	 * @return void
	 */
	public function testAFigmaFileGetsItsCssNamesBack(): void {
		$skipped = [];
		$document = ['nldesign' => ['color' => ['primary' => ['$type' => 'color', '$value' => '#123456']]]];

		$out = (new ToolTokenFileNormaliser())->normalise(content: (string)json_encode($document), skipped: $skipped);
		$read = (array)json_decode($out, true);

		$this->assertSame(
			expected: '--nldesign-color-primary',
			actual: $read['nldesign']['color']['primary']['$extensions']['nl.conduction.thematiq']['cssVariable']
		);
		$this->assertSame(expected: [], actual: $skipped);
	}//end testAFigmaFileGetsItsCssNamesBack()

	/**
	 * The plugin's set file is rewritten by the OpenProject step: its roles come out under thematiq's CSS names.
	 *
	 * @return void
	 */
	public function testAnOpenProjectSetFileIsRewritten(): void {
		$skipped = [];
		$file = ['id' => 'x', 'name' => 'X', 'tokens' => ['primary' => '#123456', 'sparkle' => '#ffffff']];

		$out = (new ToolTokenFileNormaliser())->normalise(content: (string)json_encode($file), skipped: $skipped);
		$read = (array)json_decode($out, true);

		$this->assertSame(
			expected: ['--nldesign-color-primary' => '#123456'],
			actual: (array)$read['$extensions']['nl.conduction.thematiq']['cssOnly']
		);
		$this->assertSame(expected: [['path' => 'tokens.sparkle', 'reason' => 'unmapped']], actual: $skipped);
	}//end testAnOpenProjectSetFileIsRewritten()

	/**
	 * Both steps run, the OpenProject step first: for a Figma file and for a set file the output is what
	 * the Figma reader makes of the OpenProject step's output.
	 *
	 * @return void
	 */
	public function testTheTwoStepsRunInOrder(): void {
		$documents = [
			['nldesign' => ['color' => ['primary' => ['$type' => 'color', '$value' => '#123456']]]],
			['id' => 'x', 'name' => 'X', 'tokens' => ['primary' => '#123456', 'sparkle' => '#ffffff']],
		];
		foreach ($documents as $document) {
			$content = (string)json_encode($document);
			$onlySkipped = [];
			$bothSkipped = [];

			$both = (new ToolTokenFileNormaliser())->normalise(content: $content, skipped: $bothSkipped);
			$first = (new OpenProjectSetFile())->normalise(content: $content, skipped: $onlySkipped);
			$second = (new FigmaTokenReader())->normalise(content: $first, skipped: $onlySkipped);

			$this->assertSame(expected: $second, actual: $both);
			$this->assertSame(expected: $onlySkipped, actual: $bothSkipped);
		}
	}//end testTheTwoStepsRunInOrder()
}//end class
