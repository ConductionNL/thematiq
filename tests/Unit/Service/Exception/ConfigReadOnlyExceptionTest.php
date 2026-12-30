<?php

/**
 * Unit tests for ConfigReadOnlyException, the error that hands the admin the occ commands to run.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/email-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service\Exception;

use OCA\Thematiq\Service\Exception\ConfigReadOnlyException;
use PHPUnit\Framework\TestCase;

/**
 * The exception carries the enable and disable commands verbatim, a fixed message and the cause.
 */
class ConfigReadOnlyExceptionTest extends TestCase {

	/**
	 * Both occ commands come back exactly as given, and not swapped.
	 *
	 * @return void
	 */
	public function testCarriesTheOccCommandsVerbatim(): void {
		$exception = new ConfigReadOnlyException(
			occEnableCommand: 'occ config:system:set mail_template_class --value=A',
			occDisableCommand: 'occ config:system:delete mail_template_class',
		);

		$this->assertSame(
			expected: 'occ config:system:set mail_template_class --value=A',
			actual: $exception->getOccEnableCommand(),
		);
		$this->assertSame(
			expected: 'occ config:system:delete mail_template_class',
			actual: $exception->getOccDisableCommand(),
		);
	}

	/**
	 * The message names the read-only config and the exception is a runtime error with code 0.
	 *
	 * @return void
	 */
	public function testMessageAndType(): void {
		$exception = new ConfigReadOnlyException(occEnableCommand: 'on', occDisableCommand: 'off');

		$this->assertInstanceOf(expected: \RuntimeException::class, actual: $exception);
		$this->assertSame(
			expected: 'config.php is read-only; mail_template_class cannot be written.',
			actual: $exception->getMessage(),
		);
		$this->assertSame(expected: 0, actual: $exception->getCode());
		$this->assertNull(actual: $exception->getPrevious());
	}

	/**
	 * A filesystem failure passed in is kept as the previous exception.
	 *
	 * @return void
	 */
	public function testKeepsThePreviousException(): void {
		$cause = new \RuntimeException(message: 'write failed');
		$exception = new ConfigReadOnlyException(
			occEnableCommand: 'on',
			occDisableCommand: 'off',
			previous: $cause,
		);

		$this->assertSame(expected: $cause, actual: $exception->getPrevious());
	}
}
