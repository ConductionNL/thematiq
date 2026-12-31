<?php

/**
 * Unit tests for SettingsController's dark-mode variants toggle endpoints.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/dark-mode/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\SettingsController;
use OCA\Thematiq\Service\ActiveTokenSetService;
use OCA\Thematiq\Service\AppThemingService;
use OCA\Thematiq\Service\ComplianceReportService;
use OCA\Thematiq\Service\EmailThemingSettings;
use OCA\Thematiq\Service\GroupThemingService;
use OCA\Thematiq\Service\SettingsConfigServices;
use OCA\Thematiq\Service\SettingsReportServices;
use OCA\Thematiq\Service\SettingsTokenSetServices;
use OCA\Thematiq\Service\ThemingAuditService;
use OCA\Thematiq\Service\ThemingService;
use OCA\Thematiq\Service\TokenSetPreviewService;
use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Service\UpstreamFreshnessService;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\IConfig;
use OCP\IRequest;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

/**
 * Covers openspec/specs/dark-mode/spec.md "Admin Dark Variants Toggle":
 * default enabled, POST persists, and both routed methods carry the
 * admin-only posture (non-admin rejection is enforced by that attribute,
 * verified here the same way SettingsControllerUpstreamFreshnessTest does).
 */
class SettingsControllerDarkVariantsTest extends TestCase {

	/**
	 * In-memory app config store backing the IConfig mock.
	 *
	 * @var array<string, string>
	 */
	private array $configStore = [];

	/**
	 * Build a SettingsController wired to the in-memory config store, with
	 * stubbed sibling dependencies not exercised by the dark-variants endpoints.
	 *
	 * @return SettingsController The controller under test.
	 */
	private function makeController(): SettingsController {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			function (string $app, string $key, $default = '') {
				return ($this->configStore[$key] ?? $default);
			}
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, $value) {
				$this->configStore[$key] = $value;
			}
		);

		return new SettingsController(
			appName: 'nldesign',
			request: $this->createMock(type: IRequest::class),
			settings: new SettingsConfigServices(
				config: $config,
				auditService: $this->createMock(type: ThemingAuditService::class),
				appThemingService: $this->createMock(type: AppThemingService::class),
				groupThemingService: $this->createMock(type: GroupThemingService::class)
			),
			tokenSets: new SettingsTokenSetServices(
				tokenSetService: $this->createMock(type: TokenSetService::class),
				previewService: $this->createMock(type: TokenSetPreviewService::class),
				activeTokenSet: $this->createMock(type: ActiveTokenSetService::class),
				themingService: $this->createMock(type: ThemingService::class)
			),
			reports: new SettingsReportServices(
				complianceService: $this->createMock(type: ComplianceReportService::class),
				emailTheming: $this->createMock(type: EmailThemingSettings::class),
				freshnessService: $this->createMock(type: UpstreamFreshnessService::class)
			)
		);
	}//end makeController()

	/**
	 * Both dark-variants routes carry #[AuthorizedAdminSetting] — non-admin
	 * requests are rejected by that posture before the method body runs.
	 *
	 * @return void
	 * @spec openspec/specs/dark-mode/spec.md#scenario-non-admin-access-denied
	 */
	public function testBothEndpointsCarryAuthorizedAdminSetting(): void {
		foreach (['getDarkVariants', 'setDarkVariants'] as $method) {
			$reflection = new ReflectionMethod(SettingsController::class, $method);
			$attributes = $reflection->getAttributes(AuthorizedAdminSetting::class);
			$this->assertNotEmpty(actual: $attributes, message: "$method must carry #[AuthorizedAdminSetting]");
		}
	}//end testBothEndpointsCarryAuthorizedAdminSetting()

	/**
	 * A fresh install (no `dark_variants` config value) defaults to enabled.
	 *
	 * @return void
	 */
	public function testDefaultIsEnabled(): void {
		$controller = $this->makeController();

		$data = $controller->getDarkVariants()->getData();

		$this->assertTrue(condition: $data['enabled']);
	}//end testDefaultIsEnabled()

	/**
	 * A POST persists the disabled state, reflected by the subsequent GET.
	 *
	 * @return void
	 */
	public function testTogglePersists(): void {
		$controller = $this->makeController();

		$setResponse = $controller->setDarkVariants(false);
		$this->assertSame(expected: ['status' => 'ok', 'enabled' => false], actual: $setResponse->getData());

		$after = $controller->getDarkVariants()->getData();
		$this->assertFalse(condition: $after['enabled']);

		$this->assertSame(expected: '0', actual: $this->configStore['dark_variants']);
	}//end testTogglePersists()

	/**
	 * Re-enabling after a disable persists '1'.
	 *
	 * @return void
	 */
	public function testReEnablePersists(): void {
		$controller = $this->makeController();

		$controller->setDarkVariants(false);
		$controller->setDarkVariants(true);

		$this->assertSame(expected: '1', actual: $this->configStore['dark_variants']);
		$this->assertTrue(condition: $controller->getDarkVariants()->getData()['enabled']);
	}//end testReEnablePersists()
}//end class
