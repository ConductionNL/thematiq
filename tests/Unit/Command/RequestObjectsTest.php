<?php

/**
 * Unit tests for the command request and outcome objects.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Command;

use OCA\Thematiq\Command\DarkVariantOutcome;
use OCA\Thematiq\Command\ImportRequest;
use OCA\Thematiq\Command\OutputFile;
use OCA\Thematiq\Command\RestoreRequest;
use PHPUnit\Framework\TestCase;

/**
 * The request and outcome objects keep their input and answer their one question.
 */
class RequestObjectsTest extends TestCase {

	/**
	 * Import and restore requests keep their target and dry-run flag.
	 *
	 * @return void
	 */
	public function testRequestsKeepTheirFields(): void {
		$import = new ImportRequest(path: '/tmp/x.zip', dryRun: true);
		self::assertSame('/tmp/x.zip', $import->path);
		self::assertTrue($import->dryRun);

		$restore = new RestoreRequest(id: 'snap-1', dryRun: false);
		self::assertSame('snap-1', $restore->id);
		self::assertFalse($restore->dryRun);
	}//end testRequestsKeepTheirFields()

	/**
	 * Only a write-failed reason counts as a failed write.
	 *
	 * @return void
	 */
	public function testDarkVariantOutcomeWriteFailed(): void {
		$failed = new DarkVariantOutcome(setId: 'a', result: ['reason' => 'write-failed']);
		$other  = new DarkVariantOutcome(setId: 'b', result: ['reason' => 'ok']);
		self::assertTrue($failed->writeFailed());
		self::assertFalse($other->writeFailed());
		self::assertSame('a', $failed->setId);
	}//end testDarkVariantOutcomeWriteFailed()

	/**
	 * An output file goes to disk only when it has a path.
	 *
	 * @return void
	 */
	public function testOutputFileOnlyWritesWithAPath(): void {
		self::assertTrue((new OutputFile(path: '/tmp/out.json', content: '{}'))->toFile());
		$stdout = new OutputFile(path: '', content: '{}');
		self::assertFalse($stdout->toFile());
		self::assertSame('{}', $stdout->content);
	}//end testOutputFileOnlyWritesWithAPath()
}//end class
