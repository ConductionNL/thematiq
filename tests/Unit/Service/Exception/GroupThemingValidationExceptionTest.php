<?php

/**
 * A group-theming validation failure carries its entry, reason and restricted set.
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
 * @spec openspec/specs/per-group-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service\Exception;

use InvalidArgumentException;
use OCA\Thematiq\Service\Exception\GroupThemingValidationException;
use PHPUnit\Framework\TestCase;

/**
 * The controller builds its 422 answer from what the exception carries.
 */
class GroupThemingValidationExceptionTest extends TestCase {

	/**
	 * The entry is returned exactly as submitted, and the reason is the message.
	 *
	 * @return void
	 */
	public function testCarriesEntryAndReason(): void {
		$entry     = ['group' => 'ghosts', 'set' => 'nl-rijk'];
		$exception = new GroupThemingValidationException(entry: $entry, reason: 'Unknown group');

		$this->assertInstanceOf(InvalidArgumentException::class, $exception);
		$this->assertSame($entry, $exception->getEntry());
		$this->assertSame('Unknown group', $exception->getReason());
		$this->assertSame('Unknown group', $exception->getMessage());
		$this->assertNull($exception->getRestrictedSet());
	}//end testCarriesEntryAndReason()

	/**
	 * A malformed entry is kept as is, and a refused restricted set is named.
	 *
	 * @return void
	 */
	public function testKeepsMalformedEntryAndNamesRestrictedSet(): void {
		$exception = new GroupThemingValidationException(
			entry: 'not-an-array',
			reason: 'Set is restricted',
			restrictedSet: 'custom-brand'
		);

		$this->assertSame('not-an-array', $exception->getEntry());
		$this->assertSame('custom-brand', $exception->getRestrictedSet());
	}//end testKeepsMalformedEntryAndNamesRestrictedSet()
}//end class
