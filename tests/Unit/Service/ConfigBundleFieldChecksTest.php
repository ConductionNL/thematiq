<?php

/**
 * ConfigBundleFieldChecks validates the plain fields of a configuration bundle.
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
 * @spec openspec/specs/config-portability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ConfigBundleFieldChecks;
use PHPUnit\Framework\TestCase;

/**
 * Toggles must be booleans, the exclusion list must hold strings, and only registered tokens are editable.
 */
class ConfigBundleFieldChecksTest extends TestCase {

	/**
	 * The checks under test.
	 *
	 * @var ConfigBundleFieldChecks
	 */
	private ConfigBundleFieldChecks $checks;

	/**
	 * Build the checks.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->checks = new ConfigBundleFieldChecks();
	}//end setUp()

	/**
	 * A toggle missing from the config reads as false, and the order follows the flag list.
	 *
	 * @return void
	 */
	public function testFlagValuesDefaultsAbsentTogglesToFalse(): void {
		$values = $this->checks->flagValues(config: ['b' => true, 'extra' => 1], flags: ['a', 'b']);

		$this->assertSame(expected: ['a' => false, 'b' => true], actual: $values);
	}//end testFlagValuesDefaultsAbsentTogglesToFalse()

	/**
	 * Boolean toggles resolve to themselves and add no error.
	 *
	 * @return void
	 */
	public function testValidateConfigFlagsAcceptsBooleans(): void {
		$errors = [];
		$resolved = $this->checks->validateConfigFlags(values: ['a' => true, 'b' => false], errors: $errors);

		$this->assertSame(expected: ['a' => true, 'b' => false], actual: $resolved);
		$this->assertSame(expected: [], actual: $errors);
	}//end testValidateConfigFlagsAcceptsBooleans()

	/**
	 * A toggle that is not a boolean is reported by name and counts as off, even when truthy.
	 *
	 * @return void
	 */
	public function testValidateConfigFlagsReportsNonBooleansAndTurnsThemOff(): void {
		$errors = [];
		$resolved = $this->checks->validateConfigFlags(values: ['a' => 'yes', 'b' => 1, 'c' => true], errors: $errors);

		$this->assertSame(expected: ['a' => false, 'b' => false, 'c' => true], actual: $resolved);
		$this->assertSame(
			expected: [
				['section' => 'config', 'message' => '"config.a" must be a boolean.'],
				['section' => 'config', 'message' => '"config.b" must be a boolean.'],
			],
			actual: $errors
		);
	}//end testValidateConfigFlagsReportsNonBooleansAndTurnsThemOff()

	/**
	 * A list of strings is returned reindexed, and an absent key gives an empty list.
	 *
	 * @return void
	 */
	public function testValidateDisabledAppsAcceptsAListOfStrings(): void {
		$errors = [];

		$this->assertSame(
			expected: ['files', 'dashboard'],
			actual: $this->checks->validateDisabledApps(config: ['disabledApps' => [3 => 'files', 7 => 'dashboard']], errors: $errors)
		);
		$this->assertSame(expected: [], actual: $this->checks->validateDisabledApps(config: [], errors: $errors));
		$this->assertSame(expected: [], actual: $errors);
	}//end testValidateDisabledAppsAcceptsAListOfStrings()

	/**
	 * Something other than a list, or a list holding a non-string, is refused with an empty result.
	 *
	 * @return void
	 */
	public function testValidateDisabledAppsRefusesWrongShapes(): void {
		$errors = [];
		$notAList = $this->checks->validateDisabledApps(config: ['disabledApps' => 'files'], errors: $errors);
		$mixed = $this->checks->validateDisabledApps(config: ['disabledApps' => ['files', 4]], errors: $errors);

		$this->assertSame(expected: [], actual: $notAList);
		$this->assertSame(expected: [], actual: $mixed);
		$this->assertCount(expectedCount: 2, haystack: $errors);
		$this->assertSame(
			expected: ['section' => 'config', 'message' => '"config.disabledApps" must be a list of strings.'],
			actual: $errors[1]
		);
	}//end testValidateDisabledAppsRefusesWrongShapes()

	/**
	 * Registered tokens are kept as editable and unknown names are listed as skipped, in order.
	 *
	 * @return void
	 */
	public function testSplitEditableSeparatesKnownTokensFromSkippedNames(): void {
		[$tokens, $skipped] = $this->checks->splitEditable(
			parsed: ['--color-primary' => '#123456', '--not-a-token-at-all' => 'x', '--also-unknown' => 'y']
		);

		$this->assertSame(expected: ['--color-primary' => '#123456'], actual: $tokens);
		$this->assertSame(expected: ['--not-a-token-at-all', '--also-unknown'], actual: $skipped);
	}//end testSplitEditableSeparatesKnownTokensFromSkippedNames()

	/**
	 * Footer fields become strings, and absent ones are empty.
	 *
	 * @return void
	 */
	public function testFooterValuesCastsToStringsAndDefaultsToEmpty(): void {
		$this->assertSame(
			expected: ['orgName' => 'Gemeente', 'accessibilityUrl' => '', 'privacyUrl' => '42'],
			actual: $this->checks->footerValues(footer: ['orgName' => 'Gemeente', 'privacyUrl' => 42, 'other' => 'ignored'])
		);
	}//end testFooterValuesCastsToStringsAndDefaultsToEmpty()
}//end class
