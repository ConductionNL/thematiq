<?php

/**
 * Unit tests for ScheduledSwitchRuntime, the collaborators a scheduled switch runs with.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/scheduled-switch/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ScheduledSwitchRuntime;
use OCA\Thematiq\Service\ThemingAuditService;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * The runtime hands every collaborator back unchanged, and nothing can replace one afterwards.
 */
class ScheduledSwitchRuntimeTest extends TestCase {

	/**
	 * Each collaborator passed in is the very instance the runtime exposes.
	 *
	 * @return void
	 */
	public function testExposesTheCollaboratorsItWasBuiltWith(): void {
		$audit = $this->createStub(type: ThemingAuditService::class);
		$config = $this->createStub(type: IConfig::class);
		$time = $this->createStub(type: ITimeFactory::class);
		$logger = $this->createStub(type: LoggerInterface::class);

		$runtime = new ScheduledSwitchRuntime(auditService: $audit, config: $config, time: $time, logger: $logger);

		$this->assertSame(expected: $audit, actual: $runtime->auditService);
		$this->assertSame(expected: $config, actual: $runtime->config);
		$this->assertSame(expected: $time, actual: $runtime->time);
		$this->assertSame(expected: $logger, actual: $runtime->logger);
	}

	/**
	 * Two runtimes keep their own collaborators apart.
	 *
	 * @return void
	 */
	public function testTwoRuntimesDoNotShareCollaborators(): void {
		$first = new ScheduledSwitchRuntime(
			auditService: $this->createStub(type: ThemingAuditService::class),
			config: $this->createStub(type: IConfig::class),
			time: $this->createStub(type: ITimeFactory::class),
			logger: $this->createStub(type: LoggerInterface::class),
		);
		$second = new ScheduledSwitchRuntime(
			auditService: $this->createStub(type: ThemingAuditService::class),
			config: $this->createStub(type: IConfig::class),
			time: $this->createStub(type: ITimeFactory::class),
			logger: $this->createStub(type: LoggerInterface::class),
		);

		$this->assertNotSame(expected: $first->config, actual: $second->config);
		$this->assertNotSame(expected: $first->logger, actual: $second->logger);
	}

	/**
	 * The properties are readonly: reassigning one is an error.
	 *
	 * @return void
	 */
	public function testCollaboratorsAreReadonly(): void {
		$runtime = new ScheduledSwitchRuntime(
			auditService: $this->createStub(type: ThemingAuditService::class),
			config: $this->createStub(type: IConfig::class),
			time: $this->createStub(type: ITimeFactory::class),
			logger: $this->createStub(type: LoggerInterface::class),
		);

		$this->expectException(exception: \Error::class);
		$runtime->config = $this->createStub(type: IConfig::class);
	}
}
