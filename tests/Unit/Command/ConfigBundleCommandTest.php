<?php

/**
 * Unit tests for the shared base of the configuration bundle commands.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/config-portability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Command;

use OCA\Thematiq\Command\ConfigBundleCommand;
use OCA\Thematiq\Command\ConfigExport;
use OCA\Thematiq\Command\ConfigImport;
use OCA\Thematiq\Kernel\Contracts\ConfigBundleServiceInterface;
use OCA\Thematiq\Service\BrandingPackageService;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * The base keeps exactly the two services it is given, so export and import
 * work on the same bundle and branding package services.
 */
#[CoversClass(ConfigBundleCommand::class)]
class ConfigBundleCommandTest extends TestCase {

	/**
	 * A subclass hands the services it was built with back unchanged.
	 *
	 * @return void
	 */
	public function testTheCommandKeepsTheServicesItWasBuiltWith(): void {
		$service = $this->createMock(originalClassName: ConfigBundleServiceInterface::class);
		$packages = $this->createMock(originalClassName: BrandingPackageService::class);

		$command = new class ($service, $packages) extends ConfigBundleCommand {

			/**
			 * The bundle service the base holds.
			 *
			 * @return ConfigBundleServiceInterface
			 */
			public function heldService(): ConfigBundleServiceInterface {
				return $this->service;
			}

			/**
			 * The package service the base holds.
			 *
			 * @return BrandingPackageService
			 */
			public function heldPackages(): BrandingPackageService {
				return $this->packages;
			}
		};

		$this->assertSame(expected: $service, actual: $command->heldService());
		$this->assertSame(expected: $packages, actual: $command->heldPackages());
	}

	/**
	 * Export and import are both built on the shared base.
	 *
	 * @return void
	 */
	public function testExportAndImportShareTheBase(): void {
		$this->assertTrue(condition: is_subclass_of(ConfigExport::class, ConfigBundleCommand::class));
		$this->assertTrue(condition: is_subclass_of(ConfigImport::class, ConfigBundleCommand::class));
	}
}
