<?php

/**
 * Unit tests for `occ thematiq:config:versions`.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/theme-versions/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Command;

use OCA\Thematiq\Command\ConfigVersions;
use OCA\Thematiq\Service\ThemeVersionService;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Tester\CommandTester;

/**
 * The command prints one line per kept version, or says that none are kept.
 */
class ConfigVersionsTest extends TestCase {

	/**
	 * A tester over a version service that lists the given versions.
	 *
	 * @param array<int, array<string, mixed>> $versions The kept versions.
	 *
	 * @return CommandTester
	 */
	private function tester(array $versions): CommandTester {
		$service = $this->createStub(type: ThemeVersionService::class);
		$service->method(constraint: 'list')->willReturn(value: $versions);

		return new CommandTester(command: new ConfigVersions(versions: $service));
	}//end tester()

	/**
	 * The command is named and described for `occ list`.
	 *
	 * @return void
	 */
	public function testTheCommandIsNamed(): void {
		$command = new ConfigVersions(versions: $this->createStub(type: ThemeVersionService::class));

		$this->assertSame(expected: 'thematiq:config:versions', actual: $command->getName());
		$this->assertStringContainsString(needle: 'kept configuration versions', haystack: $command->getDescription());
	}//end testTheCommandIsNamed()

	/**
	 * With no kept version it says so and succeeds.
	 *
	 * @return void
	 */
	public function testNoVersionsSaysSo(): void {
		$tester = $this->tester(versions: []);

		$this->assertSame(expected: Command::SUCCESS, actual: $tester->execute(input: []));
		$this->assertSame(expected: 'No versions are kept yet.', actual: trim($tester->getDisplay()));
	}//end testNoVersionsSaysSo()

	/**
	 * Each version is one line of id, time, actor and audit action, in the order the service lists them.
	 *
	 * @return void
	 */
	public function testEachVersionIsOneLineInServiceOrder(): void {
		$tester = $this->tester(
			versions: [
				['id' => 'v3', 'ts' => '2026-12-30T08:00:00Z', 'actor' => 'alice', 'action' => 'apply'],
				['id' => 'v2', 'ts' => '2026-12-29T09:30:00Z', 'actor' => 'bob', 'action' => 'restore'],
			]
		);

		$this->assertSame(expected: Command::SUCCESS, actual: $tester->execute(input: []));
		$this->assertSame(
			expected: ['v3  2026-12-30T08:00:00Z  alice  apply', 'v2  2026-12-29T09:30:00Z  bob  restore'],
			actual: explode(separator: "\n", string: trim($tester->getDisplay()))
		);
	}//end testEachVersionIsOneLineInServiceOrder()
}//end class
