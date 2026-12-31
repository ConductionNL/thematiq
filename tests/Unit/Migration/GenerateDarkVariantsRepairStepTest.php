<?php

/**
 * Unit tests for the repair step that generates the dark token variants.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Migration;

use OCA\Thematiq\Kernel\Contracts\DarkPaletteServiceInterface;
use OCA\Thematiq\Migration\GenerateDarkVariantsRepairStep;
use OCP\Migration\IOutput;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * The step reports what it wrote, warns when the folder is read-only and logs failed writes.
 */
class GenerateDarkVariantsRepairStepTest extends TestCase {

	/**
	 * The step has a fixed name.
	 *
	 * @return void
	 */
	public function testName(): void {
		$step = new GenerateDarkVariantsRepairStep($this->createMock(DarkPaletteServiceInterface::class), $this->createMock(LoggerInterface::class));
		self::assertSame('Generate NL Design dark-mode token variants', $step->getName());
	}//end testName()

	/**
	 * Build a step whose palette service returns the given results.
	 *
	 * @param array $results The per-set results.
	 * @param LoggerInterface|null $logger Logger double.
	 *
	 * @return GenerateDarkVariantsRepairStep
	 */
	private function step(array $results, ?LoggerInterface $logger = null): GenerateDarkVariantsRepairStep {
		$palette = $this->createMock(DarkPaletteServiceInterface::class);
		$palette->expects(self::once())->method('generateAll')->with(force: false)->willReturn($results);
		return new GenerateDarkVariantsRepairStep($palette, $logger ?? $this->createMock(LoggerInterface::class));
	}//end step()

	/**
	 * The info line counts the sets that were written.
	 *
	 * @return void
	 */
	public function testRunReportsTheWrittenCount(): void {
		$output = $this->createMock(IOutput::class);
		$output->expects(self::once())->method('info')->with('NL Design dark-mode variants: 2 written.');
		$output->expects(self::never())->method('warning');
		$this->step([
			'a' => ['written' => true, 'reason' => 'ok'],
			'b' => ['written' => true, 'reason' => 'ok'],
			'c' => ['written' => false, 'reason' => 'unchanged'],
		])->run($output);
	}//end testRunReportsTheWrittenCount()

	/**
	 * A read-only folder warns and skips the info line.
	 *
	 * @return void
	 * @spec openspec/specs/dark-mode/spec.md#scenario-repair-step-degrades-gracefully-on-read-only-app-dir
	 */
	public function testRunWarnsWhenNotWritable(): void {
		$output = $this->createMock(IOutput::class);
		$output->expects(self::once())->method('warning');
		$output->expects(self::never())->method('info');
		$this->step(['a' => ['written' => false, 'reason' => 'not-writable']])->run($output);
	}//end testRunWarnsWhenNotWritable()

	/**
	 * Every failed write is logged with its set id.
	 *
	 * @return void
	 */
	public function testRunLogsFailedWrites(): void {
		$logger = $this->createMock(LoggerInterface::class);
		$logger->expects(self::once())->method('warning')->with(self::stringContains('failed'), ['set' => 'broken']);
		$this->step([
			'broken' => ['written' => false, 'reason' => 'write-failed'],
			'fine' => ['written' => true, 'reason' => 'ok'],
		], $logger)->run($this->createMock(IOutput::class));
	}//end testRunLogsFailedWrites()
}//end class
