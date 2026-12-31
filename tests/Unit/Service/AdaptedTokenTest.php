<?php

/**
 * AdaptedToken turns an adapted token into the converter's report entry.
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
 * @spec openspec/specs/token-sync-workflow/spec.md#requirement-converted-and-gated-sync
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AdaptedToken;
use PHPUnit\Framework\TestCase;

/**
 * Each report entry names the token, its new and old value, and why it changed.
 */
class AdaptedTokenTest extends TestCase {

	/**
	 * A token whose colour was repaired.
	 *
	 * @return AdaptedToken
	 */
	private function token(): AdaptedToken {
		return new AdaptedToken(name: '--color-primary', value: '#1a4d8f', original: '#7aa0d4');
	}//end token()

	/**
	 * A repaired contrast is an adapted entry targeting the same property.
	 *
	 * @return void
	 */
	public function testContrastRepairedIsAnAdaptedEntry(): void {
		$this->assertSame(
			expected: [
				'source' => '--color-primary',
				'target' => '--color-primary',
				'action' => 'adapted',
				'reason' => 'contrast-repaired',
				'value' => '#1a4d8f',
				'original' => '#7aa0d4',
			],
			actual: $this->token()->contrastRepaired()
		);
	}//end testContrastRepairedIsAnAdaptedEntry()

	/**
	 * A value that was no colour gets the not-a-colour reason and nothing else changes.
	 *
	 * @return void
	 */
	public function testNotAColourDiffersFromContrastRepairedOnlyInTheReason(): void {
		$entry = $this->token()->notAColour();

		$this->assertSame(expected: 'not-a-colour', actual: $entry['reason']);
		$this->assertSame(expected: 'adapted', actual: $entry['action']);
		$expected = $this->token()->contrastRepaired();
		$expected['reason'] = 'not-a-colour';
		$this->assertSame(expected: $expected, actual: $entry);
	}//end testNotAColourDiffersFromContrastRepairedOnlyInTheReason()

	/**
	 * A normalised literal is kept, with no target property.
	 *
	 * @return void
	 */
	public function testColourNormalisedIsKeptWithoutATarget(): void {
		$this->assertSame(
			expected: [
				'source' => '--color-primary',
				'target' => '',
				'action' => 'kept',
				'reason' => 'colour-normalised',
				'value' => '#1a4d8f',
				'original' => '#7aa0d4',
			],
			actual: $this->token()->colourNormalised()
		);
	}//end testColourNormalisedIsKeptWithoutATarget()
}//end class
